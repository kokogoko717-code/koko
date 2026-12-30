#!/bin/sh
# «Как научиться? Двойная награда» — одна команда: голос (кэш) → события → звук → кадры → сведение (−14 LUFS)
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB
HERE=$(cd "$(dirname "$0")" && pwd); PY="$LIB/.venv/bin/python"; SIZE=1080x1920; FPS=24
"$PY" "$HERE/voice.py"
cd "$LIB"
node core/render/events.mjs "$HERE" --size $SIZE
"$PY" "$HERE/audio.py"
node core/render/video.mjs "$HERE" --fps $FPS --size $SIZE --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/mix.wav" "$HERE/salavat.mp4" $FPS 3
ffmpeg -v error -y -ss 29.2 -i "$HERE/salavat.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/salavat.mp4"
