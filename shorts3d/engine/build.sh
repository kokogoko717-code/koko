#!/bin/sh
# 3D-шортс из <проект>/content.json (scene3d: oasis|island|garden|snow|dawn):  sh shorts3d/engine/build.sh shorts3d/<slug>
set -e
ENG=$(cd "$(dirname "$0")" && pwd); SH=$(cd "$ENG/../../shorts/engine" && pwd)
PROJ=$(cd "$1" && pwd); export PROJ
LIB=${LIB:-/root/lemo-opuscar}; export LIB
PY=${PY:-"$LIB/.venv/bin/python"}; NAME=$(basename "$PROJ")
mkdir -p "$PROJ/out"
cp "$ENG"/index.html "$ENG"/main.js "$ENG"/world.js "$ENG"/post.js "$ENG"/sea.js "$PROJ"/; mkdir -p "$PROJ/fonts"; cp "$ENG"/fonts/* "$PROJ/fonts/"
cd "$PROJ"
"$PY" "$SH/tts_eleven.py"
"$PY" "$SH/timeline.py" --srt "$PROJ/subtitles_ru.srt"
"$PY" "$SH/mix.py"
cd "$LIB"
node core/render/video.mjs "$PROJ" --fps 24 --size 1080x1920 --workers ${WORKERS:-3} --out "$PROJ/out/video.mp4"
sh core/render/mux.sh "$PROJ/out/video.mp4" "$PROJ/out/mix.wav" "$PROJ/$NAME.mp4" 24 0
ffmpeg -v error -y -ss 12 -i "$PROJ/$NAME.mp4" -frames:v 1 -q:v 3 "$PROJ/poster.jpg"
echo "done: $PROJ/$NAME.mp4"
