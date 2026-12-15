# BMI Calculator (AWS: Elastic Beanstalk + EC2, DynamoDB, S3)

- `server.js`, `bmi.js`: Node.js/Express REST API (deploy to Elastic Beanstalk)
- `client/index.html`: web interface (host on S3 static website)
- `diagrams/`: UML and architecture figures for the report
- `npm test` runs unit tests; `npm start` runs the API locally on port 8080

Environment properties on Beanstalk: `TABLE_NAME=BMIRecords`, `AWS_REGION=us-east-1`.

## Run on Kubernetes (Docker + kind + Terraform)

- `Dockerfile`: builds the API + web UI (`public/index.html`), runs unit tests during the build
- `k8s/`: namespace, `bmi-api` Deployment (2 replicas, health probes) + NodePort Service, Azurite (Azure Table Storage emulator) as the database
- `terraform/`: creates a local kind cluster, builds and loads the image, applies `k8s/`

Requires Docker Desktop (WSL 2), Terraform, kind and kubectl.

```powershell
cd terraform; terraform init; terraform apply -auto-approve
```

Open http://localhost:8080. Check pods with `kubectl --context kind-bmi-cluster -n bmi get pods`.
Remove everything with `terraform destroy -auto-approve`.

`store.js` picks the database from environment variables: `AZURE_STORAGE_CONNECTION_STRING` (Azure / Azurite), `TABLE_NAME` (DynamoDB), or none.
