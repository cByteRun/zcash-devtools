#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "${BASH_SOURCE[0]}")/.."

zecd_bin="${ZECD_BIN:-zecd}"
if ! command -v "$zecd_bin" >/dev/null; then
  printf 'Install zecd or set ZECD_BIN to the executable path. See the README.\n' >&2
  exit 1
fi
for command_name in node pnpm openssl; do
  if ! command -v "$command_name" >/dev/null; then
    printf 'Required command is missing: %s\n' "$command_name" >&2
    exit 1
  fi
done
if [[ ! -f .env.local ]]; then
  printf 'Configure .env.local with the Testnet payment and Overpay settings from the README.\n' >&2
  exit 1
fi

port="${GUARD_PORT:-5174}"
export APP_ORIGIN="http://localhost:$port"
export PAYMENT_API_URL=https://127.0.0.1:28443
export ENABLE_TESTNET_REPORTS=true
export ENABLE_MAINNET_REPORTS=false
pnpm run check:env

stack="$PWD/.env.testnet-stack"
mkdir -p "$stack"

[[ -s "$stack/rpc-password" ]] || openssl rand -hex 32 > "$stack/rpc-password"
[[ -s "$stack/invoice-key" ]] || openssl rand -hex 32 > "$stack/invoice-key"
if [[ ! -s "$stack/gateway.key" ]] ||
   ! openssl x509 -in "$stack/gateway.crt" -checkend 3600 -noout >/dev/null 2>&1; then
  openssl req -x509 -newkey rsa:2048 -noenc -days 7 \
    -subj '/CN=127.0.0.1' -addext 'subjectAltName=IP:127.0.0.1' \
    -keyout "$stack/gateway.key" -out "$stack/gateway.crt" 2>"$stack/tls-setup.log"
fi

cat > "$stack/zecd.toml" <<CONFIG
network = "test"
datadir = "$stack/wallet"

[backend]
server = "testnet.fastz.cash:443"

[rpc]
bind = "127.0.0.1"
port = 28442
user = "zec"
password_file = "$stack/rpc-password"

[pools]
transparent = true
CONFIG

cat > "$stack/gateway.env" <<CONFIG
GATEWAY_TLS_CERT="$stack/gateway.crt"
GATEWAY_TLS_KEY="$stack/gateway.key"
ZECD_INVOICE_SIGNING_KEY=$(<"$stack/invoice-key")
ZECD_RPC_URL=http://127.0.0.1:28442
ZECD_RPC_USER=zec
ZECD_RPC_PASSWORD=$(<"$stack/rpc-password")
CONFIG

if [[ ! -s "$stack/wallet/default/keys.toml" ]]; then
  if [[ -e "$stack/wallet/default" ]]; then
    printf 'Existing wallet directory has no keys.toml. Check it before issuing invoices.\n' >&2
    exit 1
  fi
  printf 'Initializing a dedicated Testnet receiver wallet…\n'
  if ! "$zecd_bin" --conf "$stack/zecd.toml" init >"$stack/wallet-init.log" 2>&1; then
    printf 'Wallet initialization failed. Inspect %s locally.\n' "$stack/wallet-init.log" >&2
    exit 1
  fi
fi

children=()
cleanup() {
  for child in "${children[@]}"; do
    kill "$child" 2>/dev/null || true
  done
  wait 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

"$zecd_bin" --conf "$stack/zecd.toml" >"$stack/zecd.log" 2>&1 &
children+=("$!")
node --env-file=.env.local --env-file="$stack/gateway.env" scripts/testnet-gateway.mjs &
children+=("$!")
NODE_EXTRA_CA_CERTS="$stack/gateway.crt" \
  node node_modules/vite/bin/vite.js --host localhost --port "$port" --strictPort &
children+=("$!")

printf 'Open %s in a private browser window for the demo.\n' "$APP_ORIGIN"
printf 'Wallet log: %s\n' "$stack/zecd.log"
printf 'Wait for Testnet synchronization before requesting an invoice. Press Ctrl+C to stop the three services.\n'
if wait -n; then
  printf 'A demo service stopped.\n' >&2
  exit 1
else
  printf 'A demo service failed. Check the terminal and wallet log.\n' >&2
  exit 1
fi
