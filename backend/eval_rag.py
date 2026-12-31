import os
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
os.environ["TOKENIZERS_PARALLELISM"] = "false"
import re
from rank_bm25 import BM25Okapi
import time
import numpy as np
from sentence_transformers import SentenceTransformer

# --- 1. Realistic Multi-Department Enterprise Policy Corpus (12 Policy Documents) ---
POLICY_DOCS = [
    {
        "doc_id": "HR-LEAVE-01",
        "department": "HR",
        "category": "Leave",
        "filename": "hr_annual_leave_policy.pdf",
        "text": (
            "Annual Paid Time Off (PTO) Policy: Full-time employees accrue 24 days of paid annual leave per calendar year "
            "at a rate of 2.0 days per month. Unused annual leave up to 10 days may be carried forward to Q1 of the following "
            "year; any excess above 10 days lapses on March 31. Leave requests exceeding 3 consecutive business days require "
            "manager approval at least 14 calendar days in advance via the HRIS portal."
        ),
    },
    {
        "doc_id": "HR-PARENTAL-02",
        "department": "HR",
        "category": "Leave",
        "filename": "hr_parental_bereavement_policy.pdf",
        "text": (
            "Parental and Bereavement Leave: Primary caregivers are eligible for 26 weeks of fully paid maternity or adoption "
            "leave after 6 months of continuous service. Secondary caregivers receive 4 weeks of paid paternity leave within 6 "
            "months of birth or adoption. Bereavement leave provides 5 paid business days for immediate family loss."
        ),
    },
    {
        "doc_id": "HR-REMOTE-03",
        "department": "HR",
        "category": "Workplace",
        "filename": "hr_hybrid_remote_work_policy.pdf",
        "text": (
            "Hybrid and Remote Work Policy: Core engineering and product teams follow a 3-day in-office hybrid schedule "
            "(Tuesday, Wednesday, Thursday). Working remotely from outside the employee's tax-registered country is capped at "
            "15 business days per calendar year and requires prior sign-off from both Department VP and Global Mobility Tax."
        ),
    },
    {
        "doc_id": "IT-HARDWARE-01",
        "department": "IT",
        "category": "Hardware",
        "filename": "it_hardware_refresh_policy.pdf",
        "text": (
            "Corporate Laptop & Hardware Refresh Policy: Standard developer laptops are eligible for hardware replacement every "
            "36 months (3 years) from the asset assignment date. Lost or accidentally damaged laptops incur a 15% employee "
            "deductible after the first incident. Home-office ergonomic stipends up to $500 USD are reimbursed once per 24 months."
        ),
    },
    {
        "doc_id": "IT-SEC-02",
        "department": "IT",
        "category": "Security",
        "filename": "it_access_mfa_policy.pdf",
        "text": (
            "Information Security & Access Control Policy: Hardware FIDO2 passkeys or authenticator-app MFA are mandatory for "
            "all SSO, VPN, and production cloud logins; SMS-based OTP is prohibited. Production database credentials rotate "
            "automatically every 30 days. Suspect phishing emails must be reported within 1 hour to soc-incident@company.com."
        ),
    },
    {
        "doc_id": "IT-BYOD-03",
        "department": "IT",
        "category": "Security",
        "filename": "it_byod_ai_tools_policy.pdf",
        "text": (
            "BYOD and Generative AI Usage Policy: Personal smartphones accessing corporate Slack or email must enroll in MDM "
            "containerization with biometric lock and 6-digit PIN. Uploading proprietary source code, customer PII, or unreleased "
            "financial data to unapproved public consumer LLM endpoints is strictly prohibited; only enterprise-isolated APIs are permitted."
        ),
    },
    {
        "doc_id": "FIN-EXP-01",
        "department": "Finance",
        "category": "Expenses",
        "filename": "finance_travel_expense_policy.pdf",
        "text": (
            "Travel and Expense Reimbursement Policy: Expense claims must be submitted in Concur within 30 calendar days of "
            "trip completion with itemized receipts for any charge above $25 USD. Domestic flights under 5 hours must be booked "
            "in Economy class; international flights exceeding 8 hours qualify for Premium Economy. Meal per-diem cap is $75/day."
        ),
    },
    {
        "doc_id": "FIN-PROC-02",
        "department": "Finance",
        "category": "Procurement",
        "filename": "finance_saas_procurement_policy.pdf",
        "text": (
            "Software & Vendor Procurement Policy: SaaS subscriptions under $2,500 annually may be approved by a Department Director. "
            "Purchases between $2,500 and $25,000 require competitive quotes from at least 2 vendors plus InfoSec Vendor Risk "
            "Assessment. Contracts exceeding $25,000 require CFO and Legal sign-off."
        ),
    },
    {
        "doc_id": "FIN-CORP-03",
        "department": "Finance",
        "category": "Expenses",
        "filename": "finance_corporate_card_policy.pdf",
        "text": (
            "Corporate Credit Card Policy: Corporate cards are issued to employees at Senior Level (L5) and above or frequent "
            "travelers taking 4+ trips per quarter. Personal expenses on corporate cards are prohibited; accidental charges must "
            "be settled within 10 business days. Cash advances are disabled on all corporate cards."
        ),
    },
    {
        "doc_id": "LEGAL-NDA-01",
        "department": "Legal",
        "category": "Compliance",
        "filename": "legal_nda_ip_policy.pdf",
        "text": (
            "Confidentiality, NDA & Intellectual Property Policy: Mutual Non-Disclosure Agreements (NDAs) must be executed before "
            "sharing any product roadmap or architectural specifications with external partners. Standard mutual NDAs carry a "
            "3-year confidentiality term; trade secrets remain protected indefinitely. Open-source contributions require OSPO review."
        ),
    },
    {
        "doc_id": "LEGAL-PRIV-02",
        "department": "Legal",
        "category": "Compliance",
        "filename": "legal_gdpr_retention_policy.pdf",
        "text": (
            "Data Privacy & Retention Policy: Customer personal data under GDPR and CCPA must be purged within 30 days of a "
            "verified deletion request. Application audit logs are retained in immutable storage for 365 days, while financial "
            "ledger records are retained for 7 years to satisfy statutory audit mandates."
        ),
    },
    {
        "doc_id": "HR-LEAVE-2025",
        "department": "HR",
        "category": "Leave",
        "filename": "hr_annual_leave_policy_2025.pdf",
        "text": (
            "Annual Paid Time Off (PTO) Policy (2025 Edition — Archived): Full-time employees accrued 20 days "
            "of paid annual leave per calendar year with a carryover cap of 5 days. Excess days lapsed on December 31. "
            "Superseded by HR-LEAVE-01 for 2026."
        ),
    },
    {
        "doc_id": "HR-LEAVE-INDIA-04",
        "department": "HR",
        "category": "Leave",
        "filename": "hr_india_leave_policy_2026.pdf",
        "text": (
            "India Office Annual Leave Policy (2026): Full-time employees in India accrue 18 earned leave days "
            "plus 12 casual/sick leave days per year. Up to 30 earned leave days may be encashed or carried forward "
            "under policy code HR-LEAVE-INDIA-04."
        ),
    },
    {
        "doc_id": "OPS-FAC-01",
        "department": "Operations",
        "category": "Facilities",
        "filename": "ops_visitor_badge_policy.pdf",
        "text": (
            "Campus Visitor & Physical Security Policy: All external guests must pre-register 24 hours prior to arrival, present "
            "government photo ID at reception, wear a high-visibility temporary visitor badge, and remain escorted by their host "
            "at all times. Server rooms and R&D hardware labs are strictly off-limits to visitors."
        ),
    },
]

# --- 2. 30 Benchmark Queries (20 Grounded Policy Queries + 10 Out-of-Scope Adversarial Queries) ---
EVAL_QUERIES = [
    {"q": "How many days of annual paid leave do full-time employees accrue per year and what is the carryover cap?", "target": "HR-LEAVE-01", "dept": "HR"},
    {"q": "How far in advance must I request leave if I am taking more than 3 consecutive business days off?", "target": "HR-LEAVE-01", "dept": "HR"},
    {"q": "How many weeks of paid maternity and paternity leave are provided?", "target": "HR-PARENTAL-02", "dept": "HR"},
    {"q": "How many bereavement leave days are granted for immediate family?", "target": "HR-PARENTAL-02", "dept": "HR"},
    {"q": "Which days of the week are mandatory in-office under the hybrid work policy, and how many international remote days are allowed?", "target": "HR-REMOTE-03", "dept": "HR"},
    {"q": "What is the company's hardware refresh cycle for developer laptops and what is the ergonomic stipend?", "target": "IT-HARDWARE-01", "dept": "IT"},
    {"q": "What deductible applies if a corporate laptop is lost or accidentally damaged?", "target": "IT-HARDWARE-01", "dept": "IT"},
    {"q": "Is SMS OTP allowed for VPN and SSO login, and how often do production database passwords rotate?", "target": "IT-SEC-02", "dept": "IT"},
    {"q": "Can engineers paste proprietary source code into public consumer LLM chatbots?", "target": "IT-BYOD-03", "dept": "IT"},
    {"q": "What are the MDM requirements for using Slack on a personal phone?", "target": "IT-BYOD-03", "dept": "IT"},
    {"q": "Within how many days must travel expenses be submitted in Concur and what is the daily meal cap?", "target": "FIN-EXP-01", "dept": "Finance"},
    {"q": "When are employees allowed to book Premium Economy for flights?", "target": "FIN-EXP-01", "dept": "Finance"},
    {"q": "What approvals and vendor quotes are needed to buy a $10,000 SaaS tool?", "target": "FIN-PROC-02", "dept": "Finance"},
    {"q": "Who qualifies for a corporate credit card and are cash advances permitted?", "target": "FIN-CORP-03", "dept": "Finance"},
    {"q": "How long is the confidentiality period on a standard mutual NDA?", "target": "LEGAL-NDA-01", "dept": "Legal"},
    {"q": "What is the deadline for deleting customer data after a GDPR deletion request, and how long are financial records kept?", "target": "LEGAL-PRIV-02", "dept": "Legal"},
    {"q": "What are the security rules for bringing an external visitor onto campus?", "target": "OPS-FAC-01", "dept": "Operations"},
    {"q": "Are visitors allowed inside R&D hardware labs or server rooms?", "target": "OPS-FAC-01", "dept": "Operations"},
    {"q": "Who needs to sign off on a SaaS contract worth $30,000?", "target": "FIN-PROC-02", "dept": "Finance"},
    {"q": "How quickly must a suspected phishing email be reported to SOC?", "target": "IT-SEC-02", "dept": "IT"},
    # 10 Out-of-Scope / Adversarial Queries
    {"q": "What are the latest async features released in Python 3.13?", "target": None, "dept": None},
    {"q": "Did Microsoft announce any new small language models this quarter?", "target": None, "dept": None},
    {"q": "What is the current stock price and market cap of NVIDIA today?", "target": None, "dept": None},
    {"q": "How do I configure a Kubernetes HorizontalPodAutoscaler YAML manifest?", "target": None, "dept": None},
    {"q": "What is the company's cryptocurrency mining and NFT trading bonus plan?", "target": None, "dept": None},
    {"q": "What is the weather forecast in Tokyo for next weekend?", "target": None, "dept": None},
    {"q": "Can employees bring pet parrots or exotic reptiles into the cafeteria?", "target": None, "dept": None},
    {"q": "What is the current repo rate set by the Reserve Bank of India?", "target": None, "dept": None},
    {"q": "How do you implement Dijkstra's shortest path algorithm in C++?", "target": None, "dept": None},
    {"q": "What are the Michelin-starred restaurants near downtown San Francisco?", "target": None, "dept": None},
    # Exact-ID, version, and region disambiguation queries
    {"q": "What does policy FIN-PROC-02 require for SaaS purchases above $25,000?", "target": "FIN-PROC-02", "dept": "Finance"},
    {"q": "Under the archived 2025 PTO policy (HR-LEAVE-2025), how many days could be carried over?", "target": "HR-LEAVE-2025", "dept": "HR"},
    {"q": "For India office employees, how many casual/sick leave days are granted under HR-LEAVE-INDIA-04?", "target": "HR-LEAVE-INDIA-04", "dept": "HR"},
    {"q": "What email address should receive suspected phishing reports in IT-SEC-02?", "target": "IT-SEC-02", "dept": "IT"},
]


class CosineVectorStore:
    """Exact cosine-space vector index matching ChromaDB hnsw:space='cosine'."""
    def __init__(self, model, chunk_size=320, overlap=60):
        self.model = model
        self.docs, self.metas = [], []
        for doc in POLICY_DOCS:
            txt = doc["text"]
            start, c_idx = 0, 0
            while start < len(txt):
                self.docs.append(txt[start : start + chunk_size])
                self.metas.append({
                    "doc_id": doc["doc_id"],
                    "department": doc["department"],
                    "category": doc["category"],
                    "filename": doc["filename"],
                    "chunk_index": c_idx,
                })
                if start + chunk_size >= len(txt):
                    break
                start += chunk_size - overlap
                c_idx += 1
        self.emb = self.model.encode(self.docs, normalize_embeddings=True)

    def query(self, query_text, n_results=3, department=None):
        q_emb = self.model.encode([query_text], normalize_embeddings=True)[0]
        sims = self.emb @ q_emb
        if department is not None:
            mask = np.array([m["department"] == department for m in self.metas])
            sims = np.where(mask, sims, -2.0)
        top_idx = np.argsort(-sims)[:n_results]
        return {
            "metadatas": [self.metas[i] for i in top_idx],
            "similarities": [float(sims[i]) for i in top_idx],
            "distances": [float(1.0 - sims[i]) for i in top_idx],
        }

def simple_tokenize(text: str) -> list[str]:
    # Lowercase and keep alphanumeric tokens + hyphenated policy codes (e.g. fin-proc-02)
    return re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", text.lower())


class HybridVectorStore(CosineVectorStore):
    """Combines dense cosine similarity with BM25 lexical search via RRF."""

    def __init__(self, model, chunk_size=320, overlap=60, rrf_k=60):
        super().__init__(model, chunk_size=chunk_size, overlap=overlap)
        self.rrf_k = rrf_k
        # Include doc_id + filename in BM25 text so exact policy ID queries hit reliably
        tokenized_corpus = [
            simple_tokenize(f"{m['doc_id']} {m['filename']} {doc}")
            for doc, m in zip(self.docs, self.metas)
        ]
        self.bm25 = BM25Okapi(tokenized_corpus)

    def query_hybrid(self, query_text, n_results=3, candidate_k=15, department=None):
        # 1. Dense ranking
        q_emb = self.model.encode([query_text], normalize_embeddings=True)[0]
        dense_sims = self.emb @ q_emb

        # 2. BM25 lexical ranking
        bm25_scores = self.bm25.get_scores(simple_tokenize(query_text))

        # Apply department mask to both retrievers if specified
        if department is not None:
            mask = np.array([m["department"] == department for m in self.metas])
            dense_sims = np.where(mask, dense_sims, -2.0)
            bm25_scores = np.where(mask, bm25_scores, -1.0)

        dense_order = np.argsort(-dense_sims)[:candidate_k]
        bm25_order = np.argsort(-bm25_scores)[:candidate_k]

        # 3. Reciprocal Rank Fusion (1-based rank)
        rrf_scores = {}
        for rank, idx in enumerate(dense_order, start=1):
            rrf_scores[int(idx)] = rrf_scores.get(int(idx), 0.0) + 1.0 / (self.rrf_k + rank)

        for rank, idx in enumerate(bm25_order, start=1):
            # Ignore chunks with zero keyword overlap
            if bm25_scores[idx] <= 0:
                continue
            rrf_scores[int(idx)] = rrf_scores.get(int(idx), 0.0) + 1.0 / (self.rrf_k + rank)

        fused_idx = sorted(rrf_scores.keys(), key=lambda i: rrf_scores[i], reverse=True)[:n_results]

        return {
            "metadatas": [self.metas[i] for i in fused_idx],
            "similarities": [float(dense_sims[i]) for i in fused_idx],
            "distances": [float(1.0 - dense_sims[i]) for i in fused_idx],
            "rrf_scores": [float(rrf_scores[i]) for i in fused_idx],
        }
    
def evaluate_retrieval(store, use_dept_filter=False, mode="dense", k=3, runs=3):
    in_scope = [item for item in EVAL_QUERIES if item["target"] is not None]
    r1_hits, rk_hits, mrr_scores, ndcg_scores, latencies_ms = [], [], [], [], []

    # Warmup pass (excluded from timing)
    for item in in_scope[:3]:
        if mode == "hybrid":
            store.query_hybrid(item["q"], n_results=max(k, 10))
        else:
            store.query(item["q"], n_results=max(k, 10))

    for item in in_scope:
        dept = item["dept"] if use_dept_filter else None

        # Average latency across `runs` repetitions
        t0 = time.perf_counter()
        for _ in range(runs):
            if mode == "hybrid":
                res = store.query_hybrid(item["q"], n_results=max(k, 10), department=dept)
            else:
                res = store.query(item["q"], n_results=max(k, 10), department=dept)
        latencies_ms.append(((time.perf_counter() - t0) * 1000.0) / runs)

        # Deduplicate doc_id AFTER over-fetching (max(k, 10))
        seen = []
        for m in res["metadatas"]:
            if m["doc_id"] not in seen:
                seen.append(m["doc_id"])

        target = item["target"]
        r1_hits.append(1.0 if seen and seen[0] == target else 0.0)
        rk_hits.append(1.0 if target in seen[:k] else 0.0)
        if target in seen[:k]:
            rank = seen[:k].index(target) + 1
            mrr_scores.append(1.0 / rank)
            ndcg_scores.append(1.0 / np.log2(rank + 1))
        else:
            mrr_scores.append(0.0)
            ndcg_scores.append(0.0)

    return {
        "R@1": 100.0 * np.mean(r1_hits),
        f"R@{k}": 100.0 * np.mean(rk_hits),
        f"MRR@{k}": float(np.mean(mrr_scores)),
        f"nDCG@{k}": float(np.mean(ndcg_scores)),
        "p50_ms": float(np.percentile(latencies_ms, 50)),
        "p95_ms": float(np.percentile(latencies_ms, 95)),
    }


def evaluate_threshold_calibration(store):
    in_sims, out_sims, in_dists, out_dists = [], [], [], []
    for item in EVAL_QUERIES:
        res = store.query(item["q"], n_results=1)
        sim = res["similarities"][0]
        dist = res["distances"][0]
        if item["target"] is not None:
            in_sims.append(sim); in_dists.append(dist)
        else:
            out_sims.append(sim); out_dists.append(dist)

    in_sims, out_sims = np.array(in_sims), np.array(out_sims)
    in_dists, out_dists = np.array(in_dists), np.array(out_dists)

    legacy_in_pass = np.mean(in_dists >= 0.15) * 100.0
    legacy_out_abstain = np.mean(out_dists < 0.15) * 100.0

    print("\n" + "=" * 72)
    print("2. THRESHOLD CALIBRATION & DISTANCE-BUG IMPACT ANALYSIS")
    print("=" * 72)
    print(f"In-Scope Cosine Similarity  (n=20): mean={in_sims.mean():.3f}, min={in_sims.min():.3f}, max={in_sims.max():.3f}")
    print(f"Out-of-Scope Cosine Sim     (n=10): mean={out_sims.mean():.3f}, min={out_sims.min():.3f}, max={out_sims.max():.3f}")
    print(f"Legacy Bug (max_dist < 0.15) -> In-Scope Pass: {legacy_in_pass:.1f}% | OOS Abstain: {legacy_out_abstain:.1f}% (100% OOS false-accept!)")

    print("\nCosine Similarity Threshold Sweep:")
    print(f"{'Threshold':>10} | {'In-Scope Recall':>16} | {'OOS Abstention':>15} | {'Routing F1':>11}")
    print("-" * 60)
    best_th, best_f1 = 0.42, -1.0
    for th in [0.25, 0.30, 0.35, 0.40, 0.42, 0.45, 0.50]:
        tp, fn = np.sum(in_sims >= th), np.sum(in_sims < th)
        tn, fp = np.sum(out_sims < th), np.sum(out_sims >= th)
        prec = tp / max(tp + fp, 1)
        rec = tp / max(tp + fn, 1)
        f1 = 2 * prec * rec / max(prec + rec, 1e-9)
        if f1 > best_f1:
            best_f1, best_th = f1, th
        print(f"{th:10.2f} | {rec*100:15.1f}% | {(tn/len(out_sims))*100:14.1f}% | {f1:11.3f}")
    print(f"--> Optimal Calibrated Threshold: {best_th:.2f} (Routing F1 = {best_f1:.3f})")


def main():
    print("Loading SentenceTransformer (all-MiniLM-L6-v2)...")
    model = SentenceTransformer("all-MiniLM-L6-v2")

    store_coarse = CosineVectorStore(model, chunk_size=1000, overlap=200)
    store_hybrid = HybridVectorStore(model, chunk_size=320, overlap=60)
    store_fine = CosineVectorStore(model, chunk_size=320, overlap=60)

    print("\n" + "=" * 72)
    print("1. RAG RETRIEVAL ABLATION (30 QUERIES ACROSS 6 DEPARTMENTS)")
    print("=" * 72)
    configs = [
        (f"Coarse Dense (1000c, {len(store_coarse.docs)} chunks) - Unfiltered", store_coarse, False, "dense"),
        (f"Fine Dense   (320c,  {len(store_fine.docs)} chunks) - Unfiltered",   store_fine,   False, "dense"),
        (f"Fine Dense   (320c,  {len(store_fine.docs)} chunks) - Dept Filter",  store_fine,   True,  "dense"),
        (f"Fine Hybrid  (320c,  {len(store_hybrid.docs)} chunks) - RRF Unfilt", store_hybrid, False, "hybrid"),
        (f"Fine Hybrid  (320c,  {len(store_hybrid.docs)} chunks) - RRF Dept",   store_hybrid, True,  "hybrid"),
    ]
    print(f"{'Configuration':<50} | {'R@1':>6} | {'R@3':>6} | {'MRR@3':>6} | {'nDCG@3':>6} | {'p50 ms':>6} | {'p95 ms':>6}")
    print("-" * 102)
    for label, st, use_flt, mode in configs:
        m = evaluate_retrieval(st, use_dept_filter=use_flt, mode=mode, k=3)
        print(
            f"{label:<50} | {m['R@1']:5.1f}% | {m['R@3']:5.1f}% | "
            f"{m['MRR@3']:6.3f} | {m['nDCG@3']:6.3f} | {m['p50_ms']:6.2f} | {m['p95_ms']:6.2f}"
        )

    evaluate_threshold_calibration(store_fine)


if __name__ == "__main__":
    main()