#!/bin/sh
# Рендер длинного «Дуа от долгов» — «Картина Рая» 1920x1080 с инфографикой.
set -e
P=/home/user/koko/longs/dua-ot-dolgov; LIB=/root/lemo-opuscar
cd $LIB
node core/render/video.mjs $P --fps 24 --size 1920x1080 --workers 4 --out $P/out/video.mp4
sh core/render/mux.sh $P/out/video.mp4 $P/out/mix.wav $P/out/full.mp4 24 0
ffmpeg -v error -y -i $P/out/full.mp4 -c:v libx264 -preset medium -crf 22 -pix_fmt yuv420p -c:a copy -movflags +faststart $P/dua-ot-dolgov.mp4
ffmpeg -v error -y -ss 70 -i $P/dua-ot-dolgov.mp4 -frames:v 1 -q:v 2 $P/poster.jpg
echo RENDER_DONE
