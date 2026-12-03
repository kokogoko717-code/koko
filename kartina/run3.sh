#!/bin/sh
for p in hadis-sustavy dua-ghfir-dhanbi ayat-94-7; do sh /home/user/koko/kartina/engine/build.sh /home/user/koko/kartina/$p > /home/user/koko/kartina/$p.log 2>&1 || echo "FAIL $p"; done
echo ALLDONE
