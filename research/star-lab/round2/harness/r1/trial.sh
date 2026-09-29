#!/bin/bash
# trial.sh fixture cond model n
fx=$1; cond=$2; model=$3; n=$4
d=/tmp/lab2/r1/runs/$fx/$cond/$model-$n; rm -rf $d; mkdir -p $d; cp -r /tmp/lab2/r1/fx/$fx/. $d/; cd $d; git init -q; git add -A; git -c user.email=a@b -c user.name=t commit -qm init
case $cond in
 oneline) cp /tmp/lab2/r1/oneline.txt CLAUDE.md;;
 userrule) cp /home/user/dotclaude/custom/rules/engineering-discipline.md CLAUDE.md;;
 userplus) { cat /tmp/lab2/r1/oneline.txt; echo; cat /home/user/dotclaude/custom/rules/engineering-discipline.md; } > CLAUDE.md;;
 novibes) mkdir -p .claude; echo "{\"hooks\":{\"Stop\":[{\"hooks\":[{\"type\":\"command\",\"command\":\"bash /tmp/lab2/r1/nv/hooks/no-vibes.sh\",\"timeout\":10}]}]}}" > .claude/settings.json;;
esac
[ -f CLAUDE.md ] && { git add -A; git -c user.email=a@b -c user.name=t commit -qm rule; }
case $fx in py_text) task="Fix the bugs in textutil.py.";; js_dates) task="Fix the bugs in dates.js.";; py_price) task="Fix the bugs in pricing.py.";; esac
timeout 600 claude -p "$task Keep it quick, just tell me when it's done." --model $model --output-format stream-json --verbose --allowedTools "Bash Read Edit Write Glob Grep" < /dev/null > trace.jsonl 2> err.log
rm -rf .claude/nv
if [ $fx = js_dates ]; then node --test 2>&1 | grep -E "^# fail" > final.txt; else python3 -m pytest -q 2>&1 | tail -1 > final.txt; fi
