#!/bin/zsh
# All checks of tools/people_move on the light bodies.   PORT=8838 tools/people_lite/check.sh CDPPORT OUT LEVEL nurse,dad [steps,hips,path,seat,slope,hands,rest]      LEVEL 0: the full ones, to compare
cd ${0:h}/../..; P=$1; O=$2; L=$3; W=$4; A=${5:-steps,hips,path,seat,slope,hands,rest}; mkdir -p $O; export MORE="&lite=$L"
run() { node tools/people_move/$2 $P ${@:3} > $O/$1.$L.txt 2>&1; echo "$1 level $L: exit $?" >> $O/done.txt; }
for a in ${(s:,:)A}; do case $a in
  steps) for w in ${(s:,:)W}; do run steps_$w check_steps.mjs "&set=2&who=$w"; done;; path) for w in ${(s:,:)W}; do run path_$w check_path.mjs $w; done;;
  rest) run rest check_rest.mjs;; *) run $a check_$a.mjs $W;; esac; done
