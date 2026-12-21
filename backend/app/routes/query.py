# import logging
# import json
# import time
# from fastapi import APIRouter, Request, Depends
# from app.services.tools import agent_tools
# from app.services.web_search import perform_web_search
# from app.services.rag import search_internal_docs
# from app.routes.document import QueryRequest, groq_client
# from app.services.security import get_current_user
# from loguru import logger
# from openai import APIError, APITimeoutError
# from fastapi import HTTPException
# from prometheus_client import Counter
# from app.services.tools import agent_tools

# router = APIRouter()

# LLM_TOKEN_COUNTER = Counter(
#     "agent_llm_tokens_total",
#     "Total tokens consumed by the Groq LLM",
#     ["token_type"] # Label to split by prompt vs. completion
# )

# # logger = logging.getLogger(__name__)

# SYSTEM_PROMPT = """
# You are a strict, enterprise-grade policy assistant. You have access to two tools:
# 1. `search_policy_docs` for internal company policies.
# 2. `web_search` for public/external information.

# RULES:
# - ALWAYS try `search_policy_docs` first if the user is asking about company rules, HR, or internal systems.
# - If `search_policy_docs` returns "NO_RESULTS", you MUST fall back to `web_search`.
# - You MUST explicitly state your source in your final answer (e.g., "According to internal policies..." or "Based on a web search...").
# - If neither tool returns relevant information, say: "I don't have information on that." DO NOT guess or hallucinate.
# """

# @router.post("/query")
# async def query_agent(
#     request: Request, 
#     payload: QueryRequest,
#     current_user: dict = Depends(get_current_user)
# ):
#     messages = [{"role": "system", "content": SYSTEM_PROMPT}]
#     messages.append({"role": "user", "content": payload.question})
    
#     source_used = "none"
#     max_iterations = 3
#     current_iteration = 0
#     answer = ""
    
#     # Contextualize all logs in this function with the user's ID
#     with logger.contextualize(user_id=current_user.id):
#         logger.info(f"Starting agent execution for question: '{payload.question}'")

#         while current_iteration < max_iterations:
#             llm_start_time = time.time()
#             try:
#                 #  Call the LLM
#                 response = groq_client.chat.completions.create(
#                     model="openai/gpt-oss-20b",#llama-3.1-8b-instant", llama depreceated
#                     messages=messages,
#                     tools=agent_tools,
#                     tool_choice="auto"
#                 )
#                 if response.usage:
#                     logger.info(
#                             f"Iteration {current_iteration} Tokens | "
#                             f"Prompt: {response.usage.prompt_tokens} | "
#                             f"Completion: {response.usage.completion_tokens} | "
#                             f"Total: {response.usage.total_tokens}"
#                         )
                    
#                 LLM_TOKEN_COUNTER.labels(token_type="prompt").inc(response.usage.prompt_tokens)
#                 LLM_TOKEN_COUNTER.labels(token_type="completion").inc(response.usage.completion_tokens)
    

#                 llm_latency = time.time() - llm_start_time
#                 logger.debug(f"Groq LLM call succeeded in {llm_latency:.4f}s (Iteration {current_iteration})")

#             except APITimeoutError as e:
#                 logger.error(f"Groq API timed out after {time.time() - llm_start_time:.4f}s")
#                 raise HTTPException(status_code=504, detail="AI generation timed out.")
#             except APIError as e:
#                 logger.exception(f"Groq API Error: {e.message}")
#                 raise HTTPException(status_code=502, detail="Upstream AI provider error.")

#             message = response.choices[0].message
    
#             current_iteration += 1
#             answer = message.content or ""
#             break
            

#         logger.info(
#             f"Agent finished | Source: {source_used} | "
#             f"Iterations: {current_iteration}"
#         )

#         return {"answer": answer, "source": source_used}

import json
import time
from fastapi import APIRouter, Request, Depends, HTTPException
from loguru import logger
from openai import APIError, APITimeoutError
from prometheus_client import Counter

from app.services.tools import agent_tools
from app.services.web_search import perform_web_search
from app.services.rag import search_internal_docs
from app.routes.document import QueryRequest, groq_client
from app.services.security import get_current_user

router = APIRouter()

LLM_TOKEN_COUNTER = Counter(
    "agent_llm_tokens_total",
    "Total tokens consumed by the Groq LLM",
    ["token_type"],  # Label to split by prompt vs. completion
)

SYSTEM_PROMPT = """
You are a strict, enterprise-grade policy assistant. You have access to two tools:
1. `search_policy_docs` for internal company policies.
2. `web_search` for public/external information.

RULES:
- ALWAYS try `search_policy_docs` first if the user is asking about company rules, HR, or internal systems.
- If `search_policy_docs` returns "NO_RESULTS", you MUST fall back to `web_search`.
- You MUST explicitly state your source in your final answer (e.g., "According to internal policies..." or "Based on a web search...").
- If neither tool returns relevant information, say: "I don't have information on that." DO NOT guess or hallucinate.
"""


def execute_tool(fn_name: str, fn_args: dict) -> str:
    query = fn_args.get("query", "")
    if fn_name == "search_policy_docs":
        result = search_internal_docs(query)
        return str(result) if result else "NO_RESULTS"
    if fn_name == "web_search":
        result = perform_web_search(query)
        return str(result) if result else "NO_RESULTS"
    return f"Unknown tool: {fn_name}"


@router.post("/query")
async def query_agent(
    request: Request,
    payload: QueryRequest,
    current_user: dict = Depends(get_current_user),
):
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": payload.question},
    ]

    source_used = "none"
    max_iterations = 3
    current_iteration = 0
    answer = ""

    with logger.contextualize(user_id=current_user.id):
        logger.info(f"Starting agent execution for question: '{payload.question}'")

        while current_iteration < max_iterations:
            llm_start_time = time.time()
            try:
                response = groq_client.chat.completions.create(
                    model="openai/gpt-oss-20b",#llama-3.1-8b-instant", llama depreceated
                    messages=messages,
                    tools=agent_tools,
                    tool_choice="auto",
                )
                if response.usage:
                    logger.info(
                        f"Iteration {current_iteration} Tokens | "
                        f"Prompt: {response.usage.prompt_tokens} | "
                        f"Completion: {response.usage.completion_tokens} | "
                        f"Total: {response.usage.total_tokens}"
                    )
                    LLM_TOKEN_COUNTER.labels(token_type="prompt").inc(response.usage.prompt_tokens)
                    LLM_TOKEN_COUNTER.labels(token_type="completion").inc(response.usage.completion_tokens)

                llm_latency = time.time() - llm_start_time
                logger.debug(f"Groq LLM call succeeded in {llm_latency:.4f}s (Iteration {current_iteration})")

            except APITimeoutError:
                logger.error(f"Groq API timed out after {time.time() - llm_start_time:.4f}s")
                raise HTTPException(status_code=504, detail="AI generation timed out.")
            except APIError as e:
                logger.exception(f"Groq API Error: {e.message}")
                raise HTTPException(status_code=502, detail="Upstream AI provider error.")

            message = response.choices[0].message
            current_iteration += 1

            # Case 1: Model requested tool call(s)
            if message.tool_calls:
                messages.append(message)

                for tool_call in message.tool_calls:
                    fn_name = tool_call.function.name
                    fn_args = json.loads(tool_call.function.arguments or "{}")
                    logger.info(f"Executing tool: {fn_name} | args={fn_args}")

                    tool_result = execute_tool(fn_name, fn_args)
                    source_used = fn_name

                    messages.append({
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "name": fn_name,
                        "content": tool_result,
                    })
                continue

            # Case 2: Final text answer returned directly
            answer = message.content or ""
            break

        # # Fallback if max_iterations ran out before a final text answer
        # if not answer:
        #     final_resp = groq_client.chat.completions.create(
        #         model="openai/gpt-oss-20b",
        #         messages=messages,
        #         tool_choice="auto",#from none to auto
        #     )
        #     answer = final_resp.choices[0].message.content or "I don't have information on that."

        # Fallback if max_iterations ran out before a final text answer
        if not answer:
            # Strip tool-call objects to plain text if needed, then force a text-only reply
            messages.append({
                "role": "user",
                "content": (
                    "Provide your final answer now in plain text using only the "
                    "information already retrieved above. Do NOT call any tools."
                ),
            })
            final_resp = groq_client.chat.completions.create(
                model="openai/gpt-oss-20b",
                messages=messages,
                # Do NOT pass `tools` or `tool_choice` here
            )
            answer = (
                final_resp.choices[0].message.content
                or "I couldn't find a definitive answer in the policy documents."
            )

        logger.info(f"Agent finished | Source: {source_used} | Iterations: {current_iteration}")
        return {"answer": answer, "source": source_used}


@router.get("")
async def list_documents(current_user: dict = Depends(get_current_user)):
    try:
        data = collection.get(include=["metadatas"])
        metadatas = data.get("metadatas") or []
        names = sorted({
            meta.get("source") or meta.get("filename")
            for meta in metadatas
            if isinstance(meta, dict) and (meta.get("source") or meta.get("filename"))
        })
        return {"documents": names}
    except Exception as e:
        logger.exception(f"Failed to list indexed documents: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to list indexed documents.",
        )