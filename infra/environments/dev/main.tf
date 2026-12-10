terraform {
  required_version = ">= 1.10, < 2.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
  backend "s3" {}
}
provider "aws" {
  region              = var.region
  allowed_account_ids = [var.allowed_account_id]
  default_tags { tags = { Project = "devops-quest", Environment = "dev", ManagedBy = "Terraform" } }
}
variable "region" {
  type    = string
  default = "us-east-2"
}
variable "allowed_account_id" {
  description = "Explicit account guard for the target AWS account."
  type        = string
  validation {
    condition     = can(regex("^[0-9]{12}$", var.allowed_account_id))
    error_message = "Provide the intended 12-digit account ID."
  }
}
variable "bucket_name" {
  description = "Optional globally unique override; defaults to project/account/region."
  type        = string
  default     = null
}
variable "github_oidc_provider_arn" {
  description = "Existing account-level GitHub OIDC provider ARN. Null disables the deployment role."
  type        = string
  default     = null
}
variable "github_oidc_subject" {
  description = "Exact expected sub claim for this repository/environment; verify the repository subject format."
  type        = string
  default     = null
  validation {
    condition     = var.github_oidc_subject == null ? true : can(regex("^repo:[^*?]+$", var.github_oidc_subject))
    error_message = "Supply an exact repo subject without wildcard characters."
  }
  validation {
    condition     = (var.github_oidc_subject == null) == (var.github_oidc_provider_arn == null)
    error_message = "Configure both the provider ARN and exact subject, or leave both null."
  }
}
module "site" {
  source      = "../../modules/static-site"
  bucket_name = coalesce(var.bucket_name, "devops-quest-dev-${var.allowed_account_id}-${var.region}")
  environment = "dev"
}
locals { create_deploy_role = var.github_oidc_provider_arn != null && var.github_oidc_subject != null }
resource "aws_iam_role" "deploy" {
  count = local.create_deploy_role ? 1 : 0
  name  = "devops-quest-dev-deploy"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Federated = var.github_oidc_provider_arn }
      Action    = "sts:AssumeRoleWithWebIdentity"
      Condition = { StringEquals = { "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com", "token.actions.githubusercontent.com:sub" = var.github_oidc_subject } }
    }]
  })
}
resource "aws_iam_role_policy" "deploy" {
  count = local.create_deploy_role ? 1 : 0
  name  = "publish-only-this-site"
  role  = aws_iam_role.deploy[0].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["s3:ListBucket"], Resource = module.site.bucket_arn },
      { Effect = "Allow", Action = ["s3:GetObject", "s3:PutObject"], Resource = "${module.site.bucket_arn}/*" },
      { Effect = "Allow", Action = ["cloudfront:GetDistribution", "cloudfront:CreateInvalidation"], Resource = module.site.distribution_arn }
    ]
  })
}
output "bucket_name" { value = module.site.bucket_name }
output "distribution_id" { value = module.site.distribution_id }
output "url" { value = module.site.url }
output "deploy_role_arn" { value = try(aws_iam_role.deploy[0].arn, null) }
