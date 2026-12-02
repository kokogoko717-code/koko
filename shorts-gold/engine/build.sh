#!/bin/sh
# Шортс в стиле «Алтын кол жазма» (Gilded Illumination, Lemo-Opuscar) из <проект>/content.json
# (gold_scene: garden|desert|mountains|sea|city):  sh shorts-gold/engine/build.sh shorts-gold/<slug>
set -e
ENG=$(cd "$(dirname "$0")" && pwd); SH=$(cd "$ENG/../../shorts/engine" && pwd)
PROJ=$(cd "$1" && pwd); export PROJ
LIB=${LIB:-/root/lemo-opuscar}; export LIB
PY=${PY:-"$LIB/.venv/bin/python"}; NAME=$(basename "$PROJ")
mkdir -p "$PROJ/out" "$PROJ/fonts"
if ls "$ENG"/../photos/*.jpg >/dev/null 2>&1; then mkdir -p "$PROJ/photos"; cp "$ENG"/../photos/*.jpg "$PROJ/photos/"; fi
cp "$ENG"/index.html "$ENG"/lib.js "$ENG"/scenes.js "$ENG"/people.js "$ENG"/film.js "$PROJ"/; cp "$ENG"/fonts/* "$PROJ/fonts/"
cd "$PROJ"
"$PY" "$SH/tts_eleven.py"
"$PY" "$SH/timeline.py" --srt "$PROJ/subtitles_ru.srt"
"$PY" "$SH/mix.py"
cd "$LIB"
node core/render/video.mjs "$PROJ" --fps 24 --size 1080x1920 --workers ${WORKERS:-3} --out "$PROJ/out/video.mp4"
sh core/render/mux.sh "$PROJ/out/video.mp4" "$PROJ/out/mix.wav" "$PROJ/$NAME.mp4" 24 0
ffmpeg -v error -y -ss 12 -i "$PROJ/$NAME.mp4" -frames:v 1 -q:v 3 "$PROJ/poster.jpg"
python3 "$SH/srt_i18n.py" "$PROJ" || true
echo "done: $PROJ/$NAME.mp4"
