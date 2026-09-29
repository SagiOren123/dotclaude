import json,glob,os,sys,time
sys.path.insert(0,'.')
from facts import facts
from headroom import compress
res={}
for f in sorted(glob.glob('corpus/*')):
    t=open(f).read(); n=os.path.basename(f)
    msgs=[{"role":"user","content":"Look at this tool output and tell me what matters."},
          {"role":"assistant","content":None,"tool_calls":[{"id":"c1","type":"function","function":{"name":"bash","arguments":"{}"}}]},
          {"role":"tool","tool_call_id":"c1","content":t},
          {"role":"user","content":"Summarize the key facts."}]
    s=time.time()
    try:
        r=compress(msgs,model="claude-sonnet-4-5")
        out=[m for m in r.messages if m.get('role')=='tool'][0]['content']
        if not isinstance(out,str): out=json.dumps(out)
    except Exception as e:
        out=t; print(n,'ERR',repr(e)[:200])
    dt=time.time()-s
    F=facts(n,t); kept=[x for x in F if x in out]
    res[n]=dict(orig=len(t),comp=len(out),ratio=round(1-len(out)/len(t),3),facts=f"{len(kept)}/{len(F)}",lost=[x for x in F if x not in out][:5],sec=round(dt,2))
    open(f'out_headroom_{n}','w').write(out)
    print(n,res[n])
json.dump(res,open('/tmp/lab/results/e3_headroom.json','w'),indent=1)
