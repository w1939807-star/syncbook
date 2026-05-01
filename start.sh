#!/bin/sh
set -e

echo "[Startup] Running admin role migration..."
# Parse DATABASE_URL: mysql://user:pass@host:port/dbname
DB_URL="${DATABASE_URL}"
DB_HOST=$(echo "$DB_URL" | sed 's|mysql://[^:]*:[^@]*@||' | cut -d: -f1)
DB_PORT=$(echo "$DB_URL" | sed 's|mysql://[^:]*:[^@]*@[^:]*:||' | cut -d/ -f1)
DB_NAME=$(echo "$DB_URL" | sed 's|.*/||')
DB_USER=$(echo "$DB_URL" | sed 's|mysql://||' | cut -d: -f1)
DB_PASS=$(echo "$DB_URL" | sed 's|mysql://[^:]*:||' | cut -d@ -f1)

mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p"$DB_PASS" "$DB_NAME" \
  -e "ALTER TABLE users MODIFY COLUMN role enum('accountant','client','admin') NOT NULL DEFAULT 'client';" \
  2>/dev/null && echo "[Startup] Admin role migration done" || echo "[Startup] Migration skipped (already applied)"

echo "[Startup] Seeding demo accounts..."
node /app/seed-demo-accounts.mjs && echo "[Startup] Seeding done" || echo "[Startup] Seeding skipped"
echo "[Startup] Setting up demo upload files..."
mkdir -p /app/uploads/demo
# Copy demo PDFs from the image (baked in at build time) to the uploads volume
if [ -d "/app/uploads_seed" ]; then
  cp -n /app/uploads_seed/demo/* /app/uploads/demo/ 2>/dev/null || true
  echo "[Startup] Demo files ready"
fi

echo "[Startup] Starting SyncBook server..."
exec node dist/index.js
