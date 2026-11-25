# Secure Stack — AICTE Security Deposit & FDR Governance Portal

[![Smart India Hackathon 2026](https://img.shields.io/badge/SIH-2026-orange.svg?style=flat-square)](https://www.sih.gov.in/)
[![Problem Statement 26265](https://img.shields.io/badge/Problem%20Statement-26265-red.svg?style=flat-square)](https://www.sih.gov.in/)
[![Vercel Production](https://img.shields.io/badge/Vercel-secure--stack--portal.vercel.app-047857.svg?style=flat-square)](https://secure-stack-portal.vercel.app)
[![Kaggle Benchmark](https://img.shields.io/badge/Kaggle-FDR%20Forensics%20Benchmark-20BEFF.svg?style=flat-square)](https://www.kaggle.com/code/tanishkraj07/secure-stack-fdr-forensics-benchmark)

> **Smart India Hackathon 2026 Submission — Problem ID 26265**  
> **All India Council for Technical Education (AICTE)** • Ministry of Education, Government of India  
> **Frontend (Vercel):** <https://secure-stack-portal.vercel.app>  
> **AWS API HTTPS Endpoint (`ap-southeast-2`):** <https://d2k9838do3f5lk.cloudfront.net>

---

## Architecture Overview

```mermaid
flowchart TD
    UI["React 19 + TypeScript + Vite SPA<br/>(Vercel Edge / Mint-Green on White UX4G)"]
    CF["Amazon CloudFront TLS 1.2+<br/>+ ALB (Prefix-List Restricted)"]
    API["Unified FastAPI Container<br/>(ECS Fargate ap-southeast-2)"]
    RDS[("Amazon RDS PostgreSQL 16<br/>Encrypted + Secrets Manager")]
    S3[("Private Amazon S3 Vault<br/>Block Public Access + AES-256")]
    BEDROCK["Amazon Bedrock (apac.amazon.nova-lite-v1:0)<br/>Non-Binding Draft Assistant Only"]

    UI -->|"HTTPS REST + X-Portal-Role"| CF
    CF --> API
    API -->|"asyncpg + SSL"| RDS
    API -->|"AES-256 PDF Vault"| S3
    API -.->|"Isolated Advisory Draft"| BEDROCK
```

### Statutory Integrity Guarantee
- **Deterministic Rules Engine (`api/app/services/aph_rules.py`)**: All APH 2024–27 Table 1.4 deposit slabs, Clause 1.9 leased-land multipliers (`1.25x`/`1.5x`), RBI IFSC bank-merger normalization, Clause 2.22(h)/(i) penalties (`0% / 10% / 50%`), pyHanko PAdES `/ByteRange` verification, WeasyPrint Format-2 Bank NOC / Form DEF-1 PDFs, and SHA-256 audit chain integrity run 100% deterministically.
- **Isolated Generative Drafts (`api/app/services/advisory_bedrock.py`)**: Amazon Bedrock (`apac.amazon.nova-lite-v1:0` in `ap-southeast-2`) only drafts optional, explicitly watermarked non-binding Regional Officer memo notes—it never mutates statutory case status.
- **Honest External Boundaries**: Bank CBS reconciliation and ReBIT Account Aggregator telemetry display deterministic `SANDBOX_MOCK` banners unless bank/AA production credentials are provisioned; pixel Error Level Analysis (ELA) is strictly flagged `HEURISTIC`.

---

## Portal Roles & Routes

| Role (`X-Portal-Role`) | Primary Route | Capabilities |
|---|---|---|
| `INSTITUTION` | `/institution/dashboard`, `/institution/submit` | FDR portfolio surveillance, APH Table 1.4 / Clause 1.9 verifier, S3 PDF forensics intake, ReBIT AA consent sync |
| `SCRUTINY` | `/scrutiny/queue`, `/scrutiny/cases/:id` | SLA exception queue, Dual-Source Comparator, Form DEF-1 WeasyPrint PDF export, officer ruling persistence |
| `CLEARANCE` | `/clearance` | Sequential 5-gate encumbrance clearance lock, Clause 2.22(h)/(i) forfeiture calculator, Format-2 Bank NOC PDF |
| `EXECUTIVE` | `/executive` | Pan-India surveillance dashboard, live PostgreSQL counts, regional exposure matrix, DDO sanction approval |
| `AUDIT_ADMIN` | `/audit` | Append-only SHA-256 ledger verification from genesis sequence #1, block proof modal, CSV export |

---

## Kaggle Synthetic Calibration Benchmark

- **Dataset**: <https://www.kaggle.com/datasets/tanishkraj07/secure-stack-fdr-forensics>
- **Notebook**: <https://www.kaggle.com/code/tanishkraj07/secure-stack-fdr-forensics-benchmark>
- Source files live cleanly under [benchmarks/kaggle-fdr-forensics](benchmarks/kaggle-fdr-forensics/README.md) (1,800 synthetic FDR records comparing deterministic rule precision `100.00%` against auxiliary heuristic risk triage `0.9087 ROC-AUC`).

---

## Local Verification & 5-Gate Quality Pipeline

```bash
# Backend static checks, unit/integration suite & OpenAPI fuzzing
cd api
uv run ruff check app tests
uv run mypy app
uv run pytest -v

# Frontend lint, unit tests, typecheck, production build & Playwright + axe-core E2E
cd frontend
npx biome check src
npm test
npm run build
npx playwright test

# OpenTofu validation & Trivy security gate
cd infra/tofu
tofu validate
trivy config --ignorefile .trivyignore --severity HIGH,CRITICAL --exit-code 1 .
```
