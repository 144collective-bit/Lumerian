#!/usr/bin/env bash
# Render the bottles, stones and metals of the Alchemy page and the Work. Needs Blender's Python module, Pillow and numpy
# (pip install bpy pillow numpy) and about an hour on four cores.
#   render.sh <work folder>, then: python pack.py <work folder> ../../public
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); out=$1; mkdir -p "$out/fin" "$out/live"; export TH=1
{
  for k in fire water earth air spirit sulphur mercury salt empty; do echo "$out/fin/$k.png $k 570 750 40"; done
  for k in black white yellow red raw; do echo "$out/fin/$k.png $k 565 912 40"; done
  for k in lead tin iron copper quicksilver silver gold; do echo "$out/fin/$k.png $k 660 660 40"; done
  for k in black white yellow red raw; do echo "$out/fin/stone-$k.png stone-$k 420 420 40"; done
  for f in $(seq 0 23); do
    for k in fire water earth air spirit sulphur mercury salt; do echo "$out/live/$k-$f.png $k 304 400 30 $f 24"; done
    for k in black white yellow red; do echo "$out/live/$k-$f.png $k 273 440 30 $f 24"; done
  done
} | xargs -P4 -L1 python "$here/bottles.py"
