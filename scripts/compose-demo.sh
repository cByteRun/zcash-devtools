#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# Pass only the Overpay key from the local development file to Compose.
if [[ ! -v OVERPAY_API_KEY && -f .env.local ]]; then
  key="$(node -p 'require("node:util").parseEnv(require("node:fs").readFileSync(".env.local", "utf8")).OVERPAY_API_KEY?.trim() ?? ""')"
  if [[ -n "$key" ]]; then
    export OVERPAY_API_KEY="$key"
  fi
fi

exec docker compose up --build "$@"
