#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Install Node.js 22.12 or newer from https://nodejs.org/ and run this file again."
  read -r -p "Press Enter to close..."
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "Installing website packages (internet access required on first run)..."
  npm install --no-audit --no-fund || { echo "Package installation failed."; read -r -p "Press Enter to close..."; exit 1; }
fi
npm run dev -- --host 127.0.0.1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null' EXIT INT TERM
sleep 3
open http://localhost:5173
wait "$SERVER_PID"
