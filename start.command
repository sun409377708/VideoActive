#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
if ! curl -fsS http://127.0.0.1:8741/api/projects >/dev/null 2>&1; then
  (sleep 1.5; open http://127.0.0.1:8741) &
  exec .venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 8741
else
  open http://127.0.0.1:8741
fi
