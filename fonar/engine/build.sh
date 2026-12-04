#!/bin/sh
# «Бумажный фонарь» (Lemo-Opuscar Paper-cut Lightbox) из <проект>/content.json:  sh fonar/engine/build.sh <папка-проекта>
# Текст и голос — тот же формат, что у shorts-gold (content.json: hook, intro, page, advice, cta, src, i18n; lantern: [{from, scene, move}] (masjid|sad|pustynya), info).
set -e
ENG=$(cd "$(dirname "$0")" && pwd); SH=$(cd "$ENG/../../shorts/engine" && pwd)
PROJ=$(cd "$1" && pwd); export PROJ
LIB=${LIB:-/root/lemo-opuscar}; export LIB
PY=${PY:-"$LIB/.venv/bin/python"}; NAME=$(basename "$PROJ")
SIZE=$(python3 -c "import json;print(json.load(open('$PROJ/content.json')).get('size','1080x1920'))")
mkdir -p "$PROJ/out" "$PROJ/fonts"
cp "$ENG"/index.html "$ENG"/main.js "$ENG"/film.js "$ENG"/scenes.js "$ENG"/lantern.js "$ENG"/common.js "$ENG"/info.js "$PROJ"/; cp "$ENG"/fonts/* "$PROJ/fonts/"
cd "$PROJ"
"$PY" "$SH/tts_eleven.py"
"$PY" "$SH/timeline.py" --srt "$PROJ/subtitles_ru.srt"
"$PY" "$SH/mix.py"
cd "$LIB"
node core/render/video.mjs "$PROJ" --fps 30 --size $SIZE --workers ${WORKERS:-3} --out "$PROJ/out/video.mp4"
sh core/render/mux.sh "$PROJ/out/video.mp4" "$PROJ/out/mix.wav" "$PROJ/$NAME.mp4" 30 0
ffmpeg -v error -y -ss 14 -i "$PROJ/$NAME.mp4" -frames:v 1 -q:v 3 "$PROJ/poster.jpg"
python3 "$SH/srt_i18n.py" "$PROJ" || true
echo "done: $PROJ/$NAME.mp4"
