#!/bin/sh
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB; HERE=$(cd "$(dirname "$0")" && pwd); PY="$LIB/.venv/bin/python"; mkdir -p "$HERE/out"
"$PY" "$HERE/tts.py"; "$PY" "$HERE/timing.py"; "$PY" "$HERE/mix.py"
cd "$LIB"; node core/render/video.mjs "$HERE" --fps 30 --size 1080x1920 --workers 4 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/salavat-bakcha.mp4" 30 0
ffmpeg -v error -y -ss 34 -i "$HERE/salavat-bakcha.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"; echo finished
