mock_provider "aws" {}
variables { bucket_name = "devops-quest-test-123456789012" }
run "security_defaults" {
  command = plan
  assert {
    condition     = aws_s3_bucket_public_access_block.site.block_public_acls && aws_s3_bucket_public_access_block.site.block_public_policy && aws_s3_bucket_public_access_block.site.restrict_public_buckets && aws_s3_bucket_public_access_block.site.ignore_public_acls
    error_message = "The origin bucket must block public access."
  }
  assert {
    condition     = aws_cloudfront_origin_access_control.site.signing_behavior == "always"
    error_message = "CloudFront requests to S3 must be signed."
  }
  assert {
    condition     = aws_cloudfront_distribution.site.default_cache_behavior[0].viewer_protocol_policy == "redirect-to-https"
    error_message = "Viewers must use HTTPS."
  }
  assert {
    condition     = aws_s3_bucket.site.force_destroy == false
    error_message = "A non-empty bucket must not be destroyed implicitly."
  }
}

run "durability_and_headers" {
  command = plan
  assert {
    condition     = one(aws_s3_bucket_versioning.site.versioning_configuration).status == "Enabled"
    error_message = "Published objects need version history."
  }
  assert {
    condition     = one(aws_s3_bucket_ownership_controls.site.rule).object_ownership == "BucketOwnerEnforced"
    error_message = "ACL ownership must be disabled."
  }
  assert {
    condition     = aws_cloudfront_cache_policy.site.min_ttl == 0
    error_message = "The cache policy must honor no-cache metadata."
  }
  assert {
    condition     = one(one(aws_cloudfront_response_headers_policy.site.security_headers_config).frame_options).frame_option == "DENY"
    error_message = "The frontend should refuse framing."
  }
  assert {
    condition     = aws_cloudfront_origin_access_control.site.signing_protocol == "sigv4"
    error_message = "The private S3 origin requires SigV4 signing."
  }
}
run "reject_unrelated_bucket" {
  command = plan
  variables { bucket_name = "unrelated-shared-bucket" }
  expect_failures = [var.bucket_name]
}
