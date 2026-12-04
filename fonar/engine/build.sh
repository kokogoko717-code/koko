#!/bin/sh
# «Бумажный фонарь» (Lemo-Opuscar Paper-cut Lightbox) из <проект>/content.json:  sh fonar/engine/build.sh <папка-проекта>
# content.json как у shorts-gold/kartina (hook, intro, page, advice, cta, src, i18n) + lantern: [{from, scene, move}];
# voice / lang / pbuh_say — для английского канала (по умолчанию русский голос «Путь к Раю»).
set -e
ENG=$(cd "$(dirname "$0")" && pwd); SH=$(cd "$ENG/../../shorts/engine" && pwd); GF=$(cd "$ENG/../../shorts-gold/engine/fonts" && pwd)
PROJ=$(cd "$1" && pwd); export PROJ
LIB=${LIB:-/root/lemo-opuscar}; export LIB
PY=${PY:-"$LIB/.venv/bin/python"}; NAME=$(basename "$PROJ")
SIZE=$(python3 -c "import json;print(json.load(open('$PROJ/content.json')).get('size','1080x1920'))")
mkdir -p "$PROJ/out" "$PROJ/fonts"
cp "$ENG"/index.html "$ENG"/main.js "$ENG"/film.js "$ENG"/scenes.js "$ENG"/lantern.js "$ENG"/common.js "$PROJ"/
cp "$GF"/NotoNaskhArabic-Bold.ttf "$GF"/Amiri-Regular.ttf "$GF"/Lora.ttf "$GF"/Lora-Italic.ttf "$PROJ/fonts/"
cd "$PROJ"
"$PY" "$SH/tts_eleven.py"
"$PY" "$SH/timeline.py" --srt "$PROJ/subtitles.srt"
"$PY" "$SH/mix.py"
cd "$LIB"
node core/render/video.mjs "$PROJ" --fps 24 --size $SIZE --workers ${WORKERS:-3} --out "$PROJ/out/video.mp4"
sh core/render/mux.sh "$PROJ/out/video.mp4" "$PROJ/out/mix.wav" "$PROJ/$NAME.mp4" 24 0
ffmpeg -v error -y -ss 12 -i "$PROJ/$NAME.mp4" -frames:v 1 -q:v 3 "$PROJ/poster.jpg"
echo "done: $PROJ/$NAME.mp4"
