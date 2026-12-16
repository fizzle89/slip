#!/bin/bash
# usage: capture.sh <path> <out.png> [width] [height]
set -u
PATH_TO_HIT=${1:-/preview}; OUT=${2:-/tmp/shot.png}; W=${3:-820}; H=${4:-1200}
cd /tmp/btc/slip
if ! curl -s -o /dev/null http://localhost:3000/ ; then
  npx next dev -p 3000 > /tmp/dev.log 2>&1 &
  DEVPID=$!
  for i in $(seq 1 40); do sleep 1; curl -s -o /dev/null http://localhost:3000/ && break; done
fi
node scripts/shot.mjs "http://localhost:3000${PATH_TO_HIT}" "$OUT" "$W" "$H"
