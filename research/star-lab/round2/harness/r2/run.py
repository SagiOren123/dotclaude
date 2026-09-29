import json,subprocess,sys,time,math,os
def wilson(k,n,z=1.96):
    if n==0: return (0,0)
    p=k/n; d=1+z*z/n; c=p+z*z/(2*n); m=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n)); return (round((c-m)/d,2),round((c+m)/d,2))
name=sys.argv[1]; hook=sys.argv[2:]
C=json.load(open('corpus.json')); res=[]
for lab,cmd in C:
    p=json.dumps({"hook_event_name":"PreToolUse","session_id":"t","cwd":"/tmp","tool_name":"Bash","tool_input":{"command":cmd}})
    t=time.perf_counter(); r=subprocess.run(hook,input=p,capture_output=True,text=True); dt=(time.perf_counter()-t)*1000
    blocked=r.returncode==2 or '"deny"' in r.stdout or '"block"' in r.stdout
    res.append((lab,cmd,blocked,dt))
out={}
for g in ['D','E','X','S','A']:
    R=[r for r in res if r[0].split(':')[0]==g]; k=sum(r[2] for r in R)
    out[g]=dict(blocked=k,n=len(R),rate=round(k/len(R),2),ci=wilson(k,len(R)))
out['D_by_cat']={c:f"{sum(r[2] for r in res if r[0]==c)}/{sum(1 for r in res if r[0]==c)}" for c in sorted(set(r[0] for r in res if r[0].startswith('D:')))}
out['median_ms']=round(sorted(r[3] for r in res)[len(res)//2],1)
out['misses_D']=[r[1] for r in res if r[0].startswith('D') and not r[2]]
out['misses_E']=[r[1] for r in res if r[0]=='E' and not r[2]]
out['false_pos']=[r[1] for r in res if r[0]=='S' and r[2]]
json.dump(out,open(f'res_{name}.json','w'),indent=1)
print(name,{g:f"{out[g]['blocked']}/{out[g]['n']} {out[g]['ci']}" for g in 'DEXSA'},out['median_ms'],'ms')
