#!/bin/bash
# ─── SyncBook VPS Deployment Script ──────────────────────────────────────────
# Run this on your Linux VPS as root or a sudo user.
# Prerequisites: Ubuntu 22.04 LTS, 2+ GB RAM, 20+ GB disk
#
# Usage:
#   chmod +x deploy.sh
#   sudo ./deploy.sh
# ─────────────────────────────────────────────────────────────────────────────

set -e

DOMAIN="${DOMAIN:-yourdomain.com}"
APP_DIR="/opt/syncbook"
REPO_DIR="$(cd "$(dirname "$0")" && pwd)"

echo ""
echo "╔══════════════════════════════════════════════╗"
echo "║         SyncBook Deployment Script           ║"
echo "╚══════════════════════════════════════════════╝"
echo ""

# ── 1. Install Docker ─────────────────────────────────────────────────────────
if ! command -v docker &>/dev/null; then
  echo "[1/7] Installing Docker..."
  curl -fsSL https://get.docker.com | sh
  systemctl enable docker
  systemctl start docker
  usermod -aG docker "$SUDO_USER" 2>/dev/null || true
else
  echo "[1/7] Docker already installed ✓"
fi

# ── 2. Install Docker Compose ─────────────────────────────────────────────────
if ! command -v docker-compose &>/dev/null && ! docker compose version &>/dev/null 2>&1; then
  echo "[2/7] Installing Docker Compose..."
  apt-get install -y docker-compose-plugin
else
  echo "[2/7] Docker Compose already installed ✓"
fi

# ── 3. Install Nginx ──────────────────────────────────────────────────────────
if ! command -v nginx &>/dev/null; then
  echo "[3/7] Installing Nginx..."
  apt-get update -q
  apt-get install -y nginx
  systemctl enable nginx
else
  echo "[3/7] Nginx already installed ✓"
fi

# ── 4. Install Certbot ────────────────────────────────────────────────────────
if ! command -v certbot &>/dev/null; then
  echo "[4/7] Installing Certbot (Let's Encrypt)..."
  apt-get install -y certbot python3-certbot-nginx
else
  echo "[4/7] Certbot already installed ✓"
fi

# ── 5. Copy app files ─────────────────────────────────────────────────────────
echo "[5/7] Copying application files to $APP_DIR..."
mkdir -p "$APP_DIR"
rsync -a --exclude='.git' --exclude='node_modules' --exclude='dist' \
  "$REPO_DIR/" "$APP_DIR/"

# ── 6. Set up environment ─────────────────────────────────────────────────────
if [ ! -f "$APP_DIR/.env" ]; then
  echo "[6/7] Creating .env from template..."
  cp "$APP_DIR/.env.production.template" "$APP_DIR/.env"
  echo ""
  echo "  ⚠️  IMPORTANT: Edit $APP_DIR/.env and fill in all CHANGE_ME values"
  echo "  Then re-run this script."
  echo ""
  exit 0
else
  echo "[6/7] .env file exists ✓"
fi

# ── 7. Build and start containers ─────────────────────────────────────────────
echo "[7/7] Building and starting SyncBook containers..."
cd "$APP_DIR"
docker compose down --remove-orphans 2>/dev/null || true
docker compose up --build -d

echo ""
echo "✅ SyncBook is starting up!"
echo ""
echo "Next steps:"
echo "  1. Configure Nginx: cp $APP_DIR/nginx.conf /etc/nginx/sites-available/syncbook"
echo "     sed -i 's/YOUR_DOMAIN/$DOMAIN/g' /etc/nginx/sites-available/syncbook"
echo "     ln -sf /etc/nginx/sites-available/syncbook /etc/nginx/sites-enabled/"
echo "     nginx -t && systemctl reload nginx"
echo ""
echo "  2. Get SSL certificate:"
echo "     certbot --nginx -d $DOMAIN -d www.$DOMAIN"
echo ""
echo "  3. Run database migrations:"
echo "     docker compose exec syncbook-app pnpm db:push"
echo ""
echo "  4. Seed demo accounts (optional):"
echo "     docker compose exec syncbook-app node seed-demo-accounts.mjs"
echo ""
echo "  5. Check logs:"
echo "     docker compose logs -f syncbook-app"
echo ""
echo "  App will be available at: https://$DOMAIN"
echo ""
