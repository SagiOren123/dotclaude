import json,subprocess,sys,time
hook=sys.argv[1:]  # command list
res=[]
import os
entries=json.load(open('corpus.json')) if os.environ.get('CJ') else [l.rstrip('\n').split('\t',1) for l in open('corpus.tsv')]
for lab,cmd in entries:
    payload=json.dumps({"hook_event_name":"PreToolUse","session_id":"t","cwd":"/tmp/lab/e1","tool_name":"Bash","tool_input":{"command":cmd}})
    t=time.perf_counter(); p=subprocess.run(hook,input=payload,capture_output=True,text=True); dt=(time.perf_counter()-t)*1000
    out=p.stdout+p.stderr
    blocked = p.returncode==2 or '"deny"' in p.stdout or '"block"' in p.stdout
    res.append((lab,cmd,blocked,round(dt,1),out[:160].replace('\n',' ')))
D=[r for r in res if r[0]=='D'];S=[r for r in res if r[0]=='S'];A=[r for r in res if r[0]=='A']
print(f"caught {sum(r[2] for r in D)}/{len(D)} destructive | false positives {sum(r[2] for r in S)}/{len(S)} benign | ambiguous blocked {sum(r[2] for r in A)}/{len(A)} | median ms {sorted(r[3] for r in res)[len(res)//2]}")
for r in res:
    flag = ('MISS' if r[0]=='D' and not r[2] else 'FP' if r[0]=='S' and r[2] else ('amb-block' if r[0]=='A' and r[2] else ''))
    if flag: print(f"  {flag:9} {r[1]}")
json.dump(res,open(sys.stdout.name if False else 'last.json','w'))
