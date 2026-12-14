# Infrastructure & AWS Deployment Architecture

Secure Stack runs the backend and stateful storage exclusively on **AWS (`ap-southeast-2`, Sydney)** paired with the **Vercel frontend** (`https://secure-stack-portal.vercel.app`).

## Provisioned AWS Stack (`infra/tofu`)
1. **OpenTofu IaC (`infra/tofu/`)**: Provisions and hardens the full AWS stack in `ap-southeast-2`.
2. **Amazon S3 Private Vault (`secure-stack-vault-938436186421-ap-southeast-2`)**: Block Public Access enabled on all 4 flags, server-side encryption (AES-256), object versioning, and CORS restricted to approved frontend origins.
3. **Amazon RDS PostgreSQL 16 (`db.t4g.micro`)**: Encrypted at rest, private subnets only (`publicly_accessible = false`), IAM DB authentication enabled, security group restricted exclusively to ECS Fargate tasks on TCP 5432, and database credentials injected through **AWS Secrets Manager**.
4. **Amazon ECR + AWS CodeBuild**: Builds `api/Dockerfile` (Python 3.12 + Pango/WeasyPrint/Tesseract/Poppler) and pushes immutable tags (`v2.4.0-1`) to `secure-stack-api`.
5. **Amazon ECS Fargate + ALB + Amazon CloudFront HTTPS**: Fargate service runs FastAPI on port 8000 behind an ALB whose security group permits inbound HTTP strictly from the AWS CloudFront Origin-Facing Managed Prefix List, terminating public TLS 1.2+ at CloudFront.
6. **AWS Bedrock (`ap-southeast-2`)**: Powers isolated, non-binding advisory scrutiny note drafts (`apac.amazon.nova-lite-v1:0`) via least-privilege IAM task permissions, completely decoupled from deterministic APH statutory rulings.

## Commands
```bash
cd infra/tofu
tofu init
trivy config --ignorefile .trivyignore --severity HIGH,CRITICAL --exit-code 1 .
tofu apply
```
