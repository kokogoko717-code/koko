#!/bin/sh
# «Путник» — одна команда: события → звук → картинка → сведение (−14 LUFS) → субтитры → проверка чтения → постер.
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"; SIZE=1080x1920; FPS=30
cd "$LIB"
node core/render/events.mjs "$HERE" --size $SIZE
"$PY" "$HERE/audio.py"
node core/render/video.mjs "$HERE" --fps $FPS --size $SIZE --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/mix.wav" "$HERE/putnik.mp4" $FPS 0
"$PY" "$HERE/srt.py"
node core/render/readcheck.mjs "$HERE" --size $SIZE > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
ffmpeg -v error -y -ss 29.4 -i "$HERE/putnik.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/putnik.mp4"
