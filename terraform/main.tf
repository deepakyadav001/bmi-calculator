locals {
  app_dir = abspath("${path.module}/..")
  k8s_dir = abspath("${path.module}/../k8s")

  # Rebuild / redeploy whenever app code or manifests change
  app_hash = sha1(join("", [for f in sort(setunion(fileset(local.app_dir, "*.js"), fileset(local.app_dir, "package*.json"), fileset(local.app_dir, "Dockerfile"), fileset(local.app_dir, "public/*"))) : filesha1("${local.app_dir}/${f}")]))
  k8s_hash = sha1(join("", [for f in sort(fileset(local.k8s_dir, "*.yaml")) : filesha1("${local.k8s_dir}/${f}")]))
}

# 1) Local Kubernetes cluster (kind = Kubernetes in Docker)
resource "kind_cluster" "this" {
  name           = var.cluster_name
  wait_for_ready = true

  kind_config {
    kind        = "Cluster"
    api_version = "kind.x-k8s.io/v1alpha4"

    node {
      role = "control-plane"

      # NodePort 30080 of the bmi-api Service -> localhost:<host_port>
      extra_port_mappings {
        container_port = 30080
        host_port      = var.host_port
        listen_address = "127.0.0.1"
      }
    }
  }
}

# 2) Build the app image and load it into the cluster nodes
resource "null_resource" "image" {
  triggers = {
    app_hash = local.app_hash
    cluster  = kind_cluster.this.id
  }

  provisioner "local-exec" {
    command = "docker build -t ${var.image} ${local.app_dir} && kind load docker-image ${var.image} --name ${var.cluster_name}"
  }
}

# 3) Apply the Kubernetes manifests and wait until the pods are ready
resource "null_resource" "deploy" {
  triggers = {
    k8s_hash = local.k8s_hash
    image    = null_resource.image.id
  }

  provisioner "local-exec" {
    command = join(" && ", [
      "kubectl --kubeconfig ${kind_cluster.this.kubeconfig_path} apply -k ${local.k8s_dir}",
      "kubectl --kubeconfig ${kind_cluster.this.kubeconfig_path} -n bmi rollout restart deployment/bmi-api",
      "kubectl --kubeconfig ${kind_cluster.this.kubeconfig_path} -n bmi rollout status deployment/azurite --timeout=300s",
      "kubectl --kubeconfig ${kind_cluster.this.kubeconfig_path} -n bmi rollout status deployment/bmi-api --timeout=300s",
    ])
  }
}
