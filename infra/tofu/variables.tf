variable "aws_region" {
  type        = string
  description = "Primary AWS region locked by account SCP."
  default     = "ap-southeast-2"
}

variable "project_name" {
  type        = string
  description = "Resource naming prefix."
  default     = "secure-stack"
}

variable "allowed_origins" {
  type        = string
  description = "Comma-separated CORS allowed origins for FastAPI."
  default     = "https://secure-stack-portal.vercel.app,https://secure-stack-aicte.vercel.app,https://aicte-sdms-portal.vercel.app,http://localhost:5173,http://127.0.0.1:4173"
}

variable "bedrock_model_id" {
  type        = string
  description = "Verified Amazon Bedrock inference profile in ap-southeast-2."
  default     = "apac.amazon.nova-lite-v1:0"
}

variable "ecr_image_tag" {
  type        = string
  description = "Immutable Docker image tag deployed to ECS Fargate."
  default     = "v2.4.0-1"
}
