# bgq.sh pid scene...: wait for pid, then render all four views of each scene
while kill -0 $1 2>/dev/null; do sleep 3; done; shift
for w in "$@"; do for g in 1 0 2; do v/bin/python $w.py 1600 1200 16 bg/$w-$g.png $g > bg/l-$w-$g.log 2>&1; done; v/bin/python $w.py 960 1280 16 bg/$w-p.png 1 > bg/l-$w-p.log 2>&1; done
