import uuid
import PyPDF2
from fastapi import APIRouter, UploadFile, File, HTTPException, status, Request, Depends
import chromadb
from loguru import logger
from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction
import os
from app.services.security import get_current_user
from pydantic import BaseModel
from openai import OpenAI
from typing import List, Optional
from sqlalchemy.orm import Session
import re # add for new chunking method

# Assuming you have a dependency that yields a DB session:
from app.core.database import get_db 
from app.crud.chat import get_or_create_conversation, add_message, get_conversation_history
from app.limiter import limiter

# Initialize Groq via the OpenAI SDK
groq_client = OpenAI(
    api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1"
)

# 1. Fetch environment variables with local fallbacks
CHROMA_HOST = os.getenv("CHROMA_HOST", "localhost")
CHROMA_PORT = os.getenv("CHROMA_PORT", "8002")

class ChatMessage(BaseModel):
    role: str  # 'user' or 'assistant'
    content: str

class QueryRequest(BaseModel):
    question: str
    n_results: int = 3
    conversation_id: Optional[str] = None

# 2. Initialize the HTTP Client
try:
    chroma_client = chromadb.HttpClient(
        host=CHROMA_HOST,
        # port=CHROMA_PORT
        port=int(CHROMA_PORT)
    )
    logger.info(f"Successfully connected to ChromaDB at {CHROMA_HOST}:{CHROMA_PORT}")
except Exception as e:
    logger.error(f"Failed to connect to ChromaDB at {CHROMA_HOST}:{CHROMA_PORT}. Error: {e}")
    raise e

# 3. Setup the local embedding model (Downloads automatically on first run)
embedding_fn = SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")

# 4. Create or load the collection (UNCOMMENTED)
collection = chroma_client.get_or_create_collection(
    name="enterprise_policies",
    embedding_function=embedding_fn
)

router = APIRouter()

@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Only PDF files are supported."
        )
    
    try:
        # Extract text
        reader = PyPDF2.PdfReader(file.file)
        extracted_text = ""
        for page in reader.pages:
            text = page.extract_text()
            if text:
                extracted_text += text + "\n"
            
        # Chunk text
        chunks = chunk_text(extracted_text, chunk_size=1000, overlap=200)
        
        if not chunks:
            raise ValueError("No readable text found in PDF.")
            
        # Prepare vector DB inputs
        # We use a UUID to ensure unique IDs across multiple uploads of the same file
        doc_id = str(uuid.uuid4())[:8]
        ids = [f"{file.filename}-{doc_id}-chunk-{i}" for i in range(len(chunks))]
        metadatas = [{"filename": file.filename, "chunk_index": i} for i in range(len(chunks))]
        
        # Store in ChromaDB (Embeddings are generated automatically here)
        collection.add(
            documents=chunks,
            metadatas=metadatas,
            ids=ids
        )
        
        return {
            "filename": file.filename, 
            "status": "success",
            "chunks_stored": len(chunks)
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail=f"Failed to process document: {str(e)}"
        )

# def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> list[str]:
#     """Splits text into overlapping chunks for better retrieval context."""
#     chunks = []
#     start = 0
#     text_length = len(text)
    
#     while start < text_length:
#         end = start + chunk_size
#         chunks.append(text[start:end])
#         start += chunk_size - overlap
        
#     return chunks



def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> list[str]:
    """Splits text recursively on paragraphs, then sentences, preserving complete thoughts."""
    # Split into paragraphs or sentences first
    units = re.split(r'(\n\n+|\. )', text)
    # Re-attach punctuation/delimiters to the preceding unit
    sentences = []
    for i in range(0, len(units) - 1, 2):
        sentences.append(units[i] + units[i + 1])
    if len(units) % 2 == 1 and units[-1].strip():
        sentences.append(units[-1])

    chunks = []
    current_chunk = ""

    for sentence in sentences:
        if len(current_chunk) + len(sentence) <= chunk_size:
            current_chunk += sentence
        else:
            if current_chunk.strip():
                chunks.append(current_chunk.strip())
            # Keep trailing overlap from the previous chunk
            overlap_text = current_chunk[-overlap:] if overlap > 0 else ""
            current_chunk = overlap_text + sentence

    if current_chunk.strip():
        chunks.append(current_chunk.strip())

    return chunks

@router.post("/query")
@limiter.limit("5/minute")
async def query_documents(
    request: Request,
    payload: QueryRequest,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)  # <-- Require Auth
):
    # 1. Manage Conversation State
    conv_id = get_or_create_conversation(
        db=db, 
        conversation_id=payload.conversation_id, 
        user_id=current_user.id  # <-- Bind state to the user
    )
    
    # 2. Save the incoming user question immediately
    add_message(db, conv_id, role="user", content=payload.question)
    
    # 3. Retrieve context from ChromaDB
    results = collection.query(
        query_texts=[payload.question],
        n_results=payload.n_results
    )
    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    
    context_str = "\n\n".join(
        f"[Source: {meta['filename']} | Chunk: {meta['chunk_index']}]\n{doc}" 
        for doc, meta in zip(documents, metadatas)
    ) if documents else "No relevant policies found."
    
    system_prompt = (
        "You are a strict, enterprise-grade policy assistant. "
        "Answer the user's question ONLY using the provided context. "
        "If the answer cannot be determined from the context, explicitly state: "
        "'I cannot answer this based on the provided policies.' Do not guess or hallucinate.\n\n"
        f"CONTEXT:\n{context_str}"
    )
    
    # 4. Fetch historical messages from MySQL and build the array
    db_history = get_conversation_history(db, conv_id)
    
    messages = [{"role": "system", "content": system_prompt}]
    
    # The history from DB already includes the current user question (saved in step 2)
    for msg in db_history:
        messages.append({"role": msg["role"], "content": msg["content"]})
        
    # 5. Generate Response via Groq
    try:
        chat_completion = groq_client.chat.completions.create(
            messages=messages,
            model="openai/gpt-oss-20b", # model="llama-3.1-8b-instant",  llama depreceated
            temperature=0.1, 
        )
        
        answer = chat_completion.choices[0].message.content
        
        # 6. Save the LLM's response back to MySQL
        add_message(db, conv_id, role="assistant", content=answer)
        
        return {
            "conversation_id": conv_id,
            "question": payload.question,
            "answer": answer,
            "sources": metadatas
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"LLM Generation failed: {str(e)}"
        )

@router.get("/")
@router.get("")
async def list_documents(current_user: dict = Depends(get_current_user)):
    try:
        data = collection.get(include=["metadatas"])
        metadatas = data.get("metadatas") or []

        counts: dict[str, int] = {}
        for meta in metadatas:
            if not isinstance(meta, dict):
                continue
            name = meta.get("filename") or meta.get("source")
            if name:
                counts[name] = counts.get(name, 0) + 1

        documents = [
            {"filename": name, "chunks": count}
            for name, count in sorted(counts.items())
        ]
        return {
            "documents": sorted(counts.keys()),
            "items": documents,
        }
    except Exception as e:
        logger.exception(f"Failed to list indexed documents: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to list indexed documents.",
        )