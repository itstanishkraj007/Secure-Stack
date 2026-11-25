output "aws_region" {
  value = var.aws_region
}

output "s3_vault_bucket" {
  value = aws_s3_bucket.vault.bucket
}

output "ecr_repository_url" {
  value = aws_ecr_repository.api.repository_url
}

output "codebuild_project_name" {
  value = aws_codebuild_project.api.name
}

output "ecs_cluster_name" {
  value = aws_ecs_cluster.main.name
}

output "ecs_service_name" {
  value = aws_ecs_service.api.name
}

output "rds_endpoint" {
  value = aws_db_instance.postgres.endpoint
}

output "alb_dns_name" {
  value = aws_lb.api.dns_name
}

output "api_https_url" {
  description = "HTTPS endpoint URL to set as VITE_API_BASE_URL in Vercel."
  value       = "https://${aws_cloudfront_distribution.api.domain_name}"
}
