output "app_url" {
  description = "Open this in your browser"
  value       = "http://localhost:${var.host_port}"
  depends_on  = [null_resource.deploy]
}

output "kubectl_context" {
  value = "kind-${var.cluster_name}"
}
