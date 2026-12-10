variable "bucket_name" {
  description = "Globally unique bucket for published static assets."
  type        = string
  validation {
    condition     = can(regex("^devops-quest-[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$", var.bucket_name))
    error_message = "Use a dedicated 16–63 character devops-quest-* bucket name with lowercase letters, digits and internal hyphens."
  }
}
variable "environment" {
  type    = string
  default = "dev"
}
