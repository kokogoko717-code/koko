#!/bin/sh
# Шортс из <проект>/content.json:  sh shorts/engine/build.sh shorts/<slug>
set -e
ENG=$(cd "$(dirname "$0")" && pwd)
PROJ=$(cd "$1" && pwd); export PROJ
LIB=${LIB:-/root/lemo-opuscar}; export LIB
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=$(basename "$PROJ")
mkdir -p "$PROJ/out"
cd "$PROJ"
"$PY" "$ENG/tts_eleven.py"
"$PY" "$ENG/timeline.py" --srt "$PROJ/subtitles_ru.srt"
"$PY" "$ENG/mix.py"
DUR=$("$PY" -c "import json;print(json.load(open('timeline.json'))['DUR'])")
WORKERS=${WORKERS:-4} "$PY" "$ENG/film.py" render 0 "$DUR" "$PROJ/out/video.mp4"
cd "$LIB" && sh core/render/mux.sh "$PROJ/out/video.mp4" "$PROJ/out/mix.wav" "$PROJ/$NAME.mp4" 30 0
ffmpeg -v error -y -ss 24 -i "$PROJ/$NAME.mp4" -frames:v 1 -q:v 3 "$PROJ/poster.jpg"
echo "done: $PROJ/$NAME.mp4"
