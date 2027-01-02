#!/usr/bin/env bash
# Render the bottles, stones and metals of the Hermetics page and its temple, and the wheel of the Work, and the cut-stone signs of the elements, metals and principles. Needs Blender's Python module, Pillow and numpy
# (pip install bpy pillow numpy scikit-image) and about three hours on four cores.
#   render.sh <work folder>, then: python pack.py <work folder> ../../public; python pack_wheel.py <work folder>/wheel ../../public; python pack_signs.py <work folder>/signs ../../public
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); out=$1; mkdir -p "$out/fin" "$out/live" "$out/wheel" "$out/signs/fin" "$out/signs/big" "$out/signs/live"; export TH=1 STONE_CACHE="$out/wheel"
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
{
  for k in lit bare metals; do echo "$out/wheel/$k.png $k 880 40"; done
  for f in $(seq 0 23); do echo "$out/wheel/f-$f.png lit 640 24 $f 24"; done
} | xargs -P4 -L1 python "$here/wheel.py"
{
  for k in fire water air earth aether sulphur mercury salt lead tin iron copper quicksilver silver gold; do echo "$out/signs/fin/sign-$k.png $k 720 36"; done
  for k in fire water air earth aether sulphur mercury salt lead tin iron copper quicksilver silver gold; do echo "$out/signs/big/sign-$k.png $k 1000 40"; done
  for f in $(seq 0 23); do for k in fire water air earth aether sulphur mercury salt; do echo "$out/signs/live/sign-$k-$f.png $k 360 16 $f 24"; done; done
} | xargs -P4 -L1 python "$here/signs.py"
