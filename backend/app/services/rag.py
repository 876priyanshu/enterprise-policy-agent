from typing import Optional
from app.routes.document import collection

def search_internal_docs(
    query: str,
    threshold: float = 0.35,
    n_results: int = 3,
    department: Optional[str] = None,
    category: Optional[str] = None,
) -> str:
    conditions = []
    if department:
        conditions.append({"department": department})
    if category:
        conditions.append({"category": category})
    where_filter = conditions[0] if len(conditions) == 1 else ({"$and": conditions} if conditions else None)

    results = collection.query(
        query_texts=[query],
        n_results=n_results,
        where=where_filter,
        include=["documents", "metadatas", "distances"],
    )

    documents = results.get("documents", [[]])[0]
    distances = results.get("distances", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]

    if not documents or not distances:
        return "NO_RESULTS: No internal policy documents found."

    similarities = [1.0 - float(d) for d in distances]
    if max(similarities) < threshold:
        return "NO_RESULTS: The internal documents retrieved were not relevant enough to answer this query."

    formatted = [
        f"[Source: {m.get('filename', 'policy')} | Dept: {m.get('department', 'general')} | Sim: {s:.3f}]\n{d}"
        for d, m, s in zip(documents, metadatas, similarities)
        if s >= threshold
    ]
    return "Internal Policy Context:\n" + "\n\n".join(formatted)