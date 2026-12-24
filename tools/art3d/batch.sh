#!/bin/bash
# one sprite: beauty, mask
IFS=- read who style outfit pose bl <<< "$1"; p=$pose; [ -n "$bl" ] && p=$pose-$bl
f=spr/$who-$style-$outfit-${bl:-$pose}
[ -s ${f}m.png ] && exit
v/bin/python girl.py $who $style $outfit $p $f.png 850 1075 10 > $f.log 2>&1
v/bin/python girl.py $who $style $outfit $p ${f}m.png 850 1075 1 mask >> $f.log 2>&1
