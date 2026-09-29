import json,re,glob,os,sys
sys.path.insert(0,'/tmp/lab2/r5'); from run import facts
from headroom import compress
out={}
for f in sorted(glob.glob('raw_*.txt')):
    n=f[4:-4]; t=open(f).read()
    msgs=[{"role":"user","content":"Look at this output."},{"role":"assistant","content":None,"tool_calls":[{"id":"c1","type":"function","function":{"name":"bash","arguments":"{}"}}]},{"role":"tool","tool_call_id":"c1","content":t},{"role":"user","content":"Summarize."}]
    r=compress(msgs,model="claude-sonnet-4-5"); o=[m for m in r.messages if m.get('role')=='tool'][0]['content']
    if not isinstance(o,str): o=json.dumps(o)
    F=facts(t); kept=sum(1 for x in F if x in o or (re.fullmatch(r'[0-9a-f]{7,40}',x) and x[:7] in o) or ('/' in x and x.rsplit('/',1)[-1] in o))
    failing=set(re.findall(r'FAILED \S*::(test_\w+)',t))|set(re.findall(r'(test_\w+) FAILED',t))
    out[n]=dict(raw=len(t),hr=len(o),saved=round(1-len(o)/max(len(t),1),3),facts=f"{kept}/{len(F)}",failing=f"{sum(1 for x in failing if x in o)}/{len(failing)}")
    print(f"{n:20} saved {out[n]['saved']:>6} facts {out[n]['facts']} failing {out[n]['failing']}")
json.dump(out,open('/tmp/lab2/results/r5_headroom.json','w'),indent=1)
