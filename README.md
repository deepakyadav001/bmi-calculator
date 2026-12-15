# BMI Calculator

A Node.js/Express REST API and web page that calculates Body Mass Index (BMI) and stores recent results.
It can be deployed two ways:

1. **Local Kubernetes** (Docker + kind + Terraform), described below
2. **AWS** (Elastic Beanstalk + EC2, DynamoDB, S3), see [AWS deployment](#aws-deployment-elastic-beanstalk)

## Project structure

| Path | Purpose |
|---|---|
| `server.js` | Express API: `/api/bmi`, `/api/history`, `/health`, serves the web page from `public/` |
| `bmi.js` | BMI calculation and category logic (no dependencies, unit tested) |
| `store.js` | Storage adapter: Azure Table Storage / Azurite, DynamoDB, or none, chosen by environment variables |
| `test.js` | Unit tests (`npm test`) |
| `public/index.html` | Web page served by the API (used in Docker / Kubernetes) |
| `client/index.html` | Web page for S3 hosting (AWS deployment) |
| `Dockerfile`, `.dockerignore` | Container image; unit tests run during the build |
| `k8s/` | Kubernetes manifests (namespace, app, database, services) |
| `terraform/` | Creates the kind cluster, builds and loads the image, applies `k8s/` |
| `diagrams/` | UML and architecture figures for the report |

## Prerequisites (Windows)

| Tool | Check it is installed |
|---|---|
| Docker Desktop (WSL 2 backend), **must be running** | `docker info` |
| Terraform 1.5 or newer | `terraform version` |
| kind | `kind version` |
| kubectl | `kubectl version --client` |
| Node.js 18 or newer (only for running locally without Docker) | `node --version` |

If Docker Desktop shows a WSL error, install WSL once from an admin PowerShell with `wsl --install`, restart the PC, then start Docker Desktop.

## Run everything (one command)

Open PowerShell (or the VS Code terminal with ``Ctrl + ` ``) in the repo folder and run:

```powershell
cd terraform; terraform init; terraform apply -auto-approve
```

This takes about 2 to 3 minutes the first time. Terraform will:

1. Create a local Kubernetes cluster called `bmi-cluster` (kind runs Kubernetes inside Docker)
2. Build the `bmi-api:1.0.0` Docker image from this repo (the build fails if the unit tests fail)
3. Load the image into the cluster
4. Apply everything in `k8s/` and wait until all pods are ready

When it finishes it prints:

```
app_url = "http://localhost:8080"
kubectl_context = "kind-bmi-cluster"
```

Open **http://localhost:8080** in the browser.

## Check that it works

### Terraform

Run these from the `terraform` folder:

```powershell
terraform validate        # configuration is valid
terraform state list      # resources Terraform manages
terraform output          # app_url and kubectl_context
terraform plan            # "No changes" means the deployment matches the code
```

`terraform state list` should show:

```
kind_cluster.this
null_resource.deploy
null_resource.image
```

### Kubernetes

These work from any folder:

```powershell
kubectl config use-context kind-bmi-cluster   # point kubectl at this cluster
kubectl get nodes                              # bmi-cluster-control-plane   Ready
kubectl get all -n bmi                         # pods, services, deployments
kubectl get pods -n bmi                        # 2 x bmi-api + 1 x azurite, all Running
kubectl logs -n bmi deployment/bmi-api -f      # live server logs (Ctrl + C to stop)
kubectl describe deployment bmi-api -n bmi     # replicas, probes, image, events
```

Expected pods:

```
NAME                       READY   STATUS    RESTARTS
azurite-xxxxxxxxxx-xxxxx   1/1     Running   0
bmi-api-xxxxxxxxxx-xxxxx   1/1     Running   0
bmi-api-xxxxxxxxxx-xxxxx   1/1     Running   0
```

Self-healing demo: delete the app pods and watch Kubernetes replace them.

```powershell
kubectl delete pod -n bmi -l app=bmi-api
kubectl get pods -n bmi -w
```

You can also see the cluster in Docker Desktop under **Containers** as `bmi-cluster-control-plane`.

### The API

In the browser:

- http://localhost:8080 shows the BMI calculator page
- http://localhost:8080/health shows `{"service":"BMI Calculator API","status":"ok","storage":"azure-table-storage"}`
- http://localhost:8080/api/bmi?weight=80&height=1.8 shows `{"weight":80,"height":1.8,"bmi":24.7,"category":"Normal weight"}`
- http://localhost:8080/api/history shows the last 10 saved calculations

Or from PowerShell:

```powershell
curl.exe http://localhost:8080/health
curl.exe "http://localhost:8080/api/bmi?weight=80&height=1.8"
curl.exe http://localhost:8080/api/history
```

A height given in centimetres (for example `height=175`) returns a `400` error telling you to use metres.

## Stop, start and remove

| Action | Command |
|---|---|
| Stop (keeps the cluster) | `docker stop bmi-cluster-control-plane` |
| Start again (app is back after about 30 seconds) | `docker start bmi-cluster-control-plane` |
| Redeploy after changing code or `k8s/` | `cd terraform; terraform apply -auto-approve` |
| Remove everything | `cd terraform; terraform destroy -auto-approve` |

Saved history is lost when the cluster stops or the database pod restarts, because Azurite keeps its data in an `emptyDir` volume.

## Troubleshooting

| Problem | Fix |
|---|---|
| `failed to connect to the docker API` | Start Docker Desktop and wait until it says it is running |
| `port is already allocated` on 8080 | Free port 8080, or run `terraform apply -auto-approve -var="host_port=8081"` |
| Pods stuck in `ImagePullBackOff` | Run `terraform apply -auto-approve` again to reload the image into the cluster |
| `kubectl` says context not found | The cluster was removed; run `terraform apply -auto-approve` |

## Run locally without Docker

```powershell
npm install
npm test     # unit tests
npm start    # http://localhost:8080 (no database: history is empty)
```

## AWS deployment (Elastic Beanstalk)

- Deploy the API (`server.js`, `bmi.js`, `store.js`, `package.json`) to Elastic Beanstalk
- Environment properties on Beanstalk: `TABLE_NAME=BMIRecords`, `AWS_REGION=us-east-1`
- Host `client/index.html` on an S3 static website and set `API_URL` in it to the Beanstalk URL
- Set the Beanstalk health check path to `/health`

## How storage is chosen

`store.js` reads environment variables:

| Variable set | Database |
|---|---|
| `AZURE_STORAGE_CONNECTION_STRING` | Azure Table Storage (Azurite in Kubernetes) |
| `TABLE_NAME` | Amazon DynamoDB |
| neither | none (history is empty) |
