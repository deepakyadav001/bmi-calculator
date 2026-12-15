variable "cluster_name" {
  description = "Name of the local kind Kubernetes cluster"
  type        = string
  default     = "bmi-cluster"
}

variable "image" {
  description = "Docker image tag for the BMI API"
  type        = string
  default     = "bmi-api:1.0.0"
}

variable "host_port" {
  description = "Port on your PC where the app is published (http://localhost:<host_port>)"
  type        = number
  default     = 8080
}
