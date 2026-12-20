#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "${BASH_SOURCE[0]}")/.."

zecd_candidates=()
add_zecd_candidate() {
  local candidate="$1" existing
  [[ -f "$candidate" && -x "$candidate" ]] || return 0
  for existing in "${zecd_candidates[@]+${zecd_candidates[@]}}"; do
    [[ "$candidate" -ef "$existing" ]] && return 0
  done
  zecd_candidates+=("$candidate")
}

if [[ -n "${ZECD_BIN:-}" ]]; then
  zecd_bin="$ZECD_BIN"
  if [[ "$zecd_bin" != */* ]]; then
    zecd_bin="$(type -P -- "$zecd_bin" || true)"
  fi
  if [[ ! -f "$zecd_bin" || ! -x "$zecd_bin" ]]; then
    printf 'ZECD_BIN is not executable: %s\nCorrect the path or unset ZECD_BIN to search automatically.\n' "$ZECD_BIN" >&2
    exit 1
  fi
else
  while IFS= read -r candidate; do
    add_zecd_candidate "$candidate"
  done < <(type -aP zecd || true)
  for candidate in \
    "${CARGO_INSTALL_ROOT:+$CARGO_INSTALL_ROOT/bin/zecd}" \
    "${CARGO_HOME:+$CARGO_HOME/bin/zecd}" \
    "${HOME:+$HOME/.cargo/bin/zecd}" "${HOME:+$HOME/.local/bin/zecd}" \
    /usr/local/bin/zecd /usr/bin/zecd /opt/homebrew/bin/zecd \
    "$PWD/zecd/target/release/zecd" "$PWD/../zecd/target/release/zecd"; do
    add_zecd_candidate "$candidate"
  done

  if [[ -z "${zecd_candidates[0]:-}" ]]; then
    cat >&2 <<'INSTALL'
No executable zecd found in PATH or common install and build locations.

Install zecd manually and rerun pnpm run dev:testnet.
  Linux: download the matching amd64 or arm64 archive and verify SHA256SUMS.
  The Guard Testnet evidence used v0.11.0-rc1:
  https://github.com/zecrocks/zecd/releases/tag/v0.11.0-rc1
  Place the extracted executable at ~/.local/bin/zecd, or pass its full path:
    ZECD_BIN=/absolute/path/to/zecd pnpm run dev:testnet
  To build with Cargo: https://zecd.org/quickstart.html#install

For the free five-minute walkthrough, run pnpm run dev.
INSTALL
    exit 1
  fi

  zecd_bin="${zecd_candidates[0]}"
  if [[ -n "${zecd_candidates[1]:-}" ]]; then
    printf 'Found multiple zecd executables:\n' >&2
    if [[ -t 0 ]]; then
      zecd_bin=
      PS3='Select the number of the zecd executable to use: '
      select candidate in "${zecd_candidates[@]}"; do
        if [[ -n "$candidate" ]]; then
          zecd_bin="$candidate"
          break
        fi
        printf 'Enter a number from the list.\n' >&2
      done
      if [[ -z "$zecd_bin" ]]; then
        printf 'No zecd executable selected.\n' >&2
        exit 1
      fi
    else
      printf '  %s\n' "${zecd_candidates[@]}" >&2
      printf 'Set ZECD_BIN to one of these paths for a non-interactive launch.\n' >&2
      exit 1
    fi
  fi
fi
printf 'Using zecd: %s\n' "$zecd_bin"
if ! "$zecd_bin" --version; then
  printf 'Could not run zecd. Check that this build matches your OS and CPU, or select another with ZECD_BIN.\n' >&2
  exit 1
fi
for command_name in node pnpm openssl; do
  if ! command -v "$command_name" >/dev/null; then
    printf 'Required command is missing: %s\n' "$command_name" >&2
    exit 1
  fi
done
stack="$PWD/.env.testnet-stack"
vite_args=(--host localhost)
gateway_args=(--env-file=.env.local)
if [[ "${1:-}" == --container ]]; then
  stack=/state
  vite_args=(preview --host 0.0.0.0)
  gateway_args=()
  for key in payment-key receipt-key; do
    [[ -s "$stack/$key" ]] || openssl rand -hex 32 > "$stack/$key"
  done
  PAYMENT_API_KEY=$(<"$stack/payment-key")
  RECEIPT_SIGNING_KEY=$(<"$stack/receipt-key")
  export PAYMENT_API_KEY RECEIPT_SIGNING_KEY PAYMENT_CONFIRMATIONS=2
  export OVERPAY_MODEL='~anthropic/claude-haiku-latest' OVERPAY_BUDGET_USD=0.25
elif [[ ! -f .env.local ]]; then
  printf 'Create .env.local using .env.example and the Testnet settings in OPERATIONS.md, then rerun pnpm run dev:testnet.\n' >&2
  exit 1
fi

port="${GUARD_PORT:-5174}"
export APP_ORIGIN="${APP_ORIGIN:-http://localhost:$port}"
export PAYMENT_API_URL=https://127.0.0.1:28443
export ENABLE_TESTNET_REPORTS=true
export ENABLE_MAINNET_REPORTS=false
if [[ "${1:-}" == --container && -z "${OVERPAY_API_KEY:-}" ]]; then
  export ENABLE_TESTNET_REPORTS=false
  printf 'Paid reports disabled. Set OVERPAY_API_KEY in .env.local and restart with pnpm run demo to enable Testnet invoices.\n'
else
  pnpm run check:env
fi

mkdir -p "$stack"

[[ -s "$stack/rpc-password" ]] || openssl rand -hex 32 > "$stack/rpc-password"
[[ -s "$stack/invoice-key" ]] || openssl rand -hex 32 > "$stack/invoice-key"
if [[ ! -s "$stack/gateway.key" ]] ||
   ! openssl x509 -in "$stack/gateway.crt" -checkend 3600 -noout >/dev/null 2>&1; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 7 \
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
  if ! env -u OVERPAY_API_KEY -u PAYMENT_API_KEY -u RECEIPT_SIGNING_KEY \
    "$zecd_bin" --conf "$stack/zecd.toml" init >"$stack/wallet-init.log" 2>&1; then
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

env -u OVERPAY_API_KEY -u PAYMENT_API_KEY -u RECEIPT_SIGNING_KEY \
  "$zecd_bin" --conf "$stack/zecd.toml" >"$stack/zecd.log" 2>&1 &
children+=("$!")
env -u OVERPAY_API_KEY -u RECEIPT_SIGNING_KEY \
  node "${gateway_args[@]}" --env-file="$stack/gateway.env" scripts/testnet-gateway.mjs &
children+=("$!")
NODE_EXTRA_CA_CERTS="$stack/gateway.crt" \
  node node_modules/vite/bin/vite.js "${vite_args[@]}" --port "$port" --strictPort &
children+=("$!")

printf 'Open %s in a private browser window for the demo.\n' "$APP_ORIGIN"
printf 'Wallet log: %s\n' "$stack/zecd.log"
printf 'Wait for Testnet synchronization before requesting an invoice. Press Ctrl+C to stop the three services.\n'
while true; do
  for child in "${children[@]}"; do
    if ! kill -0 "$child" 2>/dev/null; then
      printf 'A demo service stopped. Check the terminal and wallet log.\n' >&2
      exit 1
    fi
  done
  sleep 1
done
