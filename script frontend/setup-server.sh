#!/usr/bin/env bash
# TaskFlow server bootstrap  (Amazon Linux 2023)
# Installs: CodeDeploy agent, Node.js 22, MongoDB 7, Nginx and the backend systemd service.
# Usage:   sudo APP_ORIGIN="https://app.example.com" bash setup-server.sh
#          (APP_ORIGIN = URL jahan se users site kholenge; HTTPS zaroori hai, neeche note dekho)
set -euo pipefail

APP_ORIGIN="${APP_ORIGIN:-http://localhost}"
APP_USER="taskflow"
APP_DIR="/opt/taskflow"
API_PORT="5000"
DB_NAME="taskflow"

[[ $EUID -eq 0 ]] || { echo "Run as root: sudo bash $0"; exit 1; }
source /etc/os-release
[[ "${ID}" == "amzn" && "${VERSION_ID}" == "2023" ]] || { echo "Ye script sirf Amazon Linux 2023 ke liye hai (mila: ${PRETTY_NAME})"; exit 1; }

ARCH="$(uname -m)"   # x86_64 ya aarch64

echo "==> [1/7] System update + base packages"
dnf -y update
dnf -y install git unzip tar jq openssl nginx ruby

echo "==> Installing CodeDeploy agent"
IMDS_TOKEN="$(curl -fsS -X PUT http://169.254.169.254/latest/api/token \
  -H 'X-aws-ec2-metadata-token-ttl-seconds: 21600')"
AWS_REGION="$(curl -fsS http://169.254.169.254/latest/meta-data/placement/region \
  -H "X-aws-ec2-metadata-token: ${IMDS_TOKEN}")"
curl -fsSL "https://aws-codedeploy-${AWS_REGION}.s3.${AWS_REGION}.amazonaws.com/latest/install" \
  -o /tmp/codedeploy-install
chmod +x /tmp/codedeploy-install
/tmp/codedeploy-install auto
systemctl enable --now codedeploy-agent

echo "==> [2/7] Node.js 22 (backend ko 22.12+ chahiye)"
if ! command -v node >/dev/null || [[ "$(node -v | cut -d. -f1 | tr -d v)" -lt 22 ]]; then
  curl -fsSL https://rpm.nodesource.com/setup_22.x | bash -
  dnf -y install nodejs
fi
node -v && npm -v

echo "==> [3/7] MongoDB 7"
cat > /etc/yum.repos.d/mongodb-org-7.0.repo <<EOF
[mongodb-org-7.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/amazon/2023/mongodb-org/7.0/${ARCH}/
gpgcheck=1
enabled=1
gpgkey=https://pgp.mongodb.com/server-7.0.asc
EOF
dnf -y install mongodb-org
# Sirf localhost pe sun'ne do (public nahi)
sed -i 's/^\s*bindIp:.*/  bindIp: 127.0.0.1/' /etc/mongod.conf
systemctl enable --now mongod

echo "==> [4/7] App user + folders"
id "${APP_USER}" &>/dev/null || useradd --system --create-home --shell /sbin/nologin "${APP_USER}"
mkdir -p "${APP_DIR}/backend/data/uploads" "${APP_DIR}/frontend/dist"
chown -R "${APP_USER}:${APP_USER}" "${APP_DIR}"

echo "==> [5/7] backend/.env (sirf pehli baar banega, dobara chalane par overwrite nahi hoga)"
ENV_FILE="${APP_DIR}/backend/.env"
if [[ ! -f "${ENV_FILE}" ]]; then
  cat > "${ENV_FILE}" <<EOF
NODE_ENV=production
PORT=${API_PORT}
HOST=127.0.0.1
MONGODB_URI=mongodb://127.0.0.1:27017/${DB_NAME}
JWT_SECRET=$(openssl rand -hex 32)
ACCESS_TOKEN_TTL=15m
LOCAL_WEBHOOK_RECEIVER_KEY=$(openssl rand -hex 32)
CORS_ORIGIN=${APP_ORIGIN}
FRONTEND_ORIGIN=${APP_ORIGIN}
TRUST_PROXY=1
EOF
  chown "${APP_USER}:${APP_USER}" "${ENV_FILE}"
  chmod 600 "${ENV_FILE}"
fi

echo "==> [6/7] systemd service (backend)"
cat > /etc/systemd/system/taskflow-backend.service <<EOF
[Unit]
Description=TaskFlow Backend API
After=network.target mongod.service
Requires=mongod.service

[Service]
Type=simple
User=${APP_USER}
WorkingDirectory=${APP_DIR}/backend
EnvironmentFile=${ENV_FILE}
ExecStart=/usr/bin/node src/server.js
Restart=always
RestartSec=5
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable taskflow-backend   # start tab hoga jab code upload ho jaye

echo "==> [7/7] Nginx (frontend static + /api + /socket.io proxy)"
cat > /etc/nginx/conf.d/taskflow.conf <<EOF
server {
    listen 80 default_server;
    server_name _;
    client_max_body_size 10m;

    root ${APP_DIR}/frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:${API_PORT};
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$http_x_forwarded_proto;
    }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:${API_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_read_timeout 3600s;
    }

    location = /healthz { proxy_pass http://127.0.0.1:${API_PORT}/healthz; }

    location / { try_files \$uri /index.html; }
}
EOF
# Note: taskflow.conf mein default_server hai, isliye nginx ka default page iske aage nahi chalega
nginx -t
systemctl enable --now nginx

# Optional manual S3 deploy helpers; CodePipeline deployments use CodeDeploy.
cat > /usr/local/bin/taskflow-deploy-backend <<'EOF'
#!/usr/bin/env bash
# Usage: taskflow-deploy-backend s3://bucket/releases/backend/<commit>.tar.gz
set -euo pipefail
export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-ap-south-1}"
URI="${1:?S3 URI do}"
TMP="$(mktemp -d -p /opt/taskflow)"; trap 'rm -rf "$TMP"' EXIT
aws s3 cp "$URI" "$TMP/app.tar.gz"
tar -xzf "$TMP/app.tar.gz" -C /opt/taskflow/backend
chown -R taskflow:taskflow /opt/taskflow/backend
cd /opt/taskflow/backend
sudo -u taskflow npm ci --omit=dev
systemctl restart taskflow-backend
sleep 4
curl -fsS http://127.0.0.1:5000/healthz && echo
EOF

cat > /usr/local/bin/taskflow-deploy-frontend <<'EOF'
#!/usr/bin/env bash
# Usage: taskflow-deploy-frontend s3://bucket/releases/frontend/<commit>.tar.gz
set -euo pipefail
export AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-ap-south-1}"
URI="${1:?S3 URI do}"
BASE=/opt/taskflow/frontend
TMP="$(mktemp -d -p /opt/taskflow)"; trap 'rm -rf "$TMP"' EXIT
aws s3 cp "$URI" "$TMP/fe.tar.gz"
rm -rf "$BASE/dist.new" && mkdir -p "$BASE/dist.new"
tar -xzf "$TMP/fe.tar.gz" -C "$BASE/dist.new"
chmod -R a+rX "$BASE/dist.new"
rm -rf "$BASE/dist.old"
[[ -d "$BASE/dist" ]] && mv "$BASE/dist" "$BASE/dist.old"
mv "$BASE/dist.new" "$BASE/dist"
echo "frontend deployed"
EOF
chmod +x /usr/local/bin/taskflow-deploy-backend /usr/local/bin/taskflow-deploy-frontend

echo
echo "=============== DONE ==============="
echo "Node      : $(node -v)"
echo "MongoDB   : $(mongod --version | head -1)"
echo "Nginx     : $(nginx -v 2>&1)"
echo
echo "Ab ye karo:"
echo " 1. Backend code (node_modules ke bina) -> ${APP_DIR}/backend/   (.env mat overwrite karna)"
echo " 2. Frontend build (dist/) -> ${APP_DIR}/frontend/dist/"
echo "    Build karte waqt: VITE_API_URL=${APP_ORIGIN}/api/v1  VITE_SOCKET_URL=${APP_ORIGIN}"
echo " 3. Optional manual deploy: sudo taskflow-deploy-backend s3://<bucket>/releases/backend/latest.tar.gz"
echo " 4. (Pehli baar) seed:  cd ${APP_DIR}/backend && sudo -u ${APP_USER} npm run initialize:dev  (sirf dev data chahiye to)"
echo
echo "NOTE: refresh-token cookie 'secure' hai (NODE_ENV=production), isliye site HTTPS pe hi login chalega."
