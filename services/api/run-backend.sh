#!/usr/bin/env bash
set -euo pipefail

if ! command -v pipenv >/dev/null 2>&1; then
  echo "Error: pipenv no esta instalado."
  echo "Instala pipenv y vuelve a intentarlo."
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

pipenv install
pipenv run seed
pipenv run dev
