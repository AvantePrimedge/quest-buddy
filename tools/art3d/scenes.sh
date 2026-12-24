# bgq3.sh pid scene...: wait for pid, then render whatever views are missing
while kill -0 $1 2>/dev/null; do sleep 2; done; shift
for w in "$@"; do for g in 1 0 2; do [ -f bg/$w-$g.png ] || v/bin/python $w.py 1600 1200 14 bg/$w-$g.png $g > bg/l-$w-$g.log 2>&1; done; [ -f bg/$w-p.png ] || v/bin/python $w.py 960 1280 14 bg/$w-p.png 1 > bg/l-$w-p.log 2>&1; done
