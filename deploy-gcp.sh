#!/usr/bin/env bash
# ─── SyncBook — One-Command GCP Deploy Script ────────────────────────────────
# Usage:
#   chmod +x deploy-gcp.sh
#   ./deploy-gcp.sh
#
# Prerequisites:
#   • gcloud CLI installed and authenticated (gcloud auth login)
#   • Docker installed and running
#   • .env.gcp filled in (copy from .env.gcp.template)
#   • GCP project created with billing enabled
#   • APIs enabled: Cloud Run, Artifact Registry, Cloud SQL, Secret Manager
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

# ── Configuration — edit these ────────────────────────────────────────────────
PROJECT_ID="${GCP_PROJECT_ID:-YOUR_PROJECT_ID}"
REGION="${GCP_REGION:-europe-west2}"
SERVICE_NAME="syncbook"
REPO_NAME="syncbook-repo"
IMAGE_TAG="$(git rev-parse --short HEAD 2>/dev/null || echo latest)"
IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}:${IMAGE_TAG}"

echo "======================================================"
echo " SyncBook — GCP Cloud Run Deployment"
echo "======================================================"
echo " Project  : ${PROJECT_ID}"
echo " Region   : ${REGION}"
echo " Service  : ${SERVICE_NAME}"
echo " Image    : ${IMAGE_URI}"
echo "======================================================"
echo ""

# ── 1. Ensure gcloud project is set ──────────────────────────────────────────
gcloud config set project "${PROJECT_ID}"

# ── 2. Enable required APIs ───────────────────────────────────────────────────
echo "[1/7] Enabling GCP APIs..."
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  sqladmin.googleapis.com \
  secretmanager.googleapis.com \
  --quiet

# ── 3. Create Artifact Registry repository (idempotent) ───────────────────────
echo "[2/7] Creating Artifact Registry repository..."
gcloud artifacts repositories create "${REPO_NAME}" \
  --repository-format=docker \
  --location="${REGION}" \
  --description="SyncBook Docker images" \
  --quiet 2>/dev/null || echo "  (repository already exists — skipping)"

# ── 4. Authenticate Docker with Artifact Registry ────────────────────────────
echo "[3/7] Configuring Docker authentication..."
gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet

# ── 5. Build and push Docker image ───────────────────────────────────────────
echo "[4/7] Building Docker image..."
docker build -f Dockerfile.cloudrun -t "${IMAGE_URI}" -t "${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}:latest" .

echo "[5/7] Pushing image to Artifact Registry..."
docker push --all-tags "${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}"

# ── 6. Store secrets in Secret Manager ───────────────────────────────────────
echo "[6/7] Storing secrets in Secret Manager..."

# Load .env.gcp if it exists
if [ -f ".env.gcp" ]; then
  source .env.gcp
fi

# DATABASE_URL
if [ -n "${DATABASE_URL:-}" ]; then
  echo -n "${DATABASE_URL}" | gcloud secrets create syncbook-db-url --data-file=- --quiet 2>/dev/null || \
  echo -n "${DATABASE_URL}" | gcloud secrets versions add syncbook-db-url --data-file=- --quiet
  echo "  ✓ DATABASE_URL stored"
else
  echo "  ⚠ DATABASE_URL not set — skipping (set it manually in Secret Manager)"
fi

# JWT_SECRET
if [ -n "${JWT_SECRET:-}" ]; then
  echo -n "${JWT_SECRET}" | gcloud secrets create syncbook-jwt-secret --data-file=- --quiet 2>/dev/null || \
  echo -n "${JWT_SECRET}" | gcloud secrets versions add syncbook-jwt-secret --data-file=- --quiet
  echo "  ✓ JWT_SECRET stored"
else
  echo "  ⚠ JWT_SECRET not set — skipping (set it manually in Secret Manager)"
fi

# ── 7. Deploy to Cloud Run ────────────────────────────────────────────────────
echo "[7/7] Deploying to Cloud Run..."
gcloud run deploy "${SERVICE_NAME}" \
  --image="${IMAGE_URI}" \
  --region="${REGION}" \
  --platform=managed \
  --allow-unauthenticated \
  --port=8080 \
  --memory=512Mi \
  --cpu=1 \
  --min-instances=0 \
  --max-instances=10 \
  --add-cloudsql-instances="${PROJECT_ID}:${REGION}:syncbook-db" \
  --set-env-vars="NODE_ENV=production,GOOGLE_VISION_API_KEY=${GOOGLE_VISION_API_KEY:-}" \
  --set-secrets="DATABASE_URL=syncbook-db-url:latest,JWT_SECRET=syncbook-jwt-secret:latest" \
  --quiet

# ── Done ──────────────────────────────────────────────────────────────────────
echo ""
echo "======================================================"
echo " ✓ Deployment complete!"
echo "======================================================"
SERVICE_URL=$(gcloud run services describe "${SERVICE_NAME}" --region="${REGION}" --format="value(status.url)")
echo " URL: ${SERVICE_URL}"
echo ""
echo " Next steps:"
echo "   1. Visit ${SERVICE_URL} to verify the app is running"
echo "   2. Run database migrations: pnpm db:push (from your local machine)"
echo "   3. Seed demo data if needed"
echo "======================================================"
