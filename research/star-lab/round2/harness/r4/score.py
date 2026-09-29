import json,subprocess,re,os,concurrent.futures as cf
GT=json.load(open('gt.json')); B='/tmp/lab/e2/codebase-memory-mcp/build/c/codebase-memory-mcp'
env=dict(os.environ,HOME='/tmp/lab/e2/cbmhome'); SRC='/tmp/lab/e2/ink-cg/src'
allfiles={os.path.relpath(os.path.join(d,f),SRC).rsplit('.',1)[0] for d,_,fs in os.walk(SRC) for f in fs if re.search(r'\.tsx?$',f)}
def norm(p): return p.rsplit('.',1)[0]
def cg(sym):
    o=subprocess.run(['codegraph','callers',sym,'-p','/tmp/lab/e2/ink-cg','--no-color','-l','100'],capture_output=True,text=True).stdout
    return {norm(m) for m in re.findall(r'src/([\w/.-]+\.tsx?)',o)}
def cbm(sym):
    o=subprocess.run([B,'cli','--quiet','trace_path',json.dumps({"project":"tmp-lab-e2-ink-cbm","function_name":sym,"direction":"inbound","depth":1})],capture_output=True,text=True,env=env).stdout
    fs=set()
    for m in re.findall(r'tmp-lab-e2-ink-cbm\.src\.([\w.-]+)',o):
        parts=m.split('.')
        for i in range(len(parts),0,-1):
            p='/'.join(parts[:i])
            if p in allfiles: fs.add(p); break
    return fs
def rg(sym):
    o=subprocess.run(['grep','-rlE',rf'\b{sym}\s*\(|<{sym}\b',SRC],capture_output=True,text=True).stdout
    return {norm(os.path.relpath(p,SRC)) for p in o.split()}
def run(g):
    return g['sym'],cg(g['sym']),cbm(g['sym']),rg(g['sym'])
res={}
with cf.ThreadPoolExecutor(6) as ex:
    for sym,a,b,c in ex.map(run,GT): res[sym]=(a,b,c)
tot={k:dict(tp=0,fp=0,fn=0,exact=0) for k in ['codegraph','cbm','ripgrep']}
rows=[]
for g in GT:
    truth=set(g['callers']); deff=norm(g['file'])
    for k,got in zip(tot,res[g['sym']]):
        # ripgrep also matches the definition file; drop def file unless it truly calls
        if k=='ripgrep' and deff not in truth: got=got-{deff}
        tp=len(got&truth); fp=len(got-truth); fn=len(truth-got)
        tot[k]['tp']+=tp; tot[k]['fp']+=fp; tot[k]['fn']+=fn; tot[k]['exact']+=(got==truth)
    rows.append(dict(sym=g['sym'],truth=sorted(truth),codegraph=sorted(res[g['sym']][0]),cbm=sorted(res[g['sym']][1]),rg=sorted(res[g['sym']][2])))
for k,v in tot.items():
    P=v['tp']/max(v['tp']+v['fp'],1); R=v['tp']/max(v['tp']+v['fn'],1)
    v.update(precision=round(P,3),recall=round(R,3),exact=f"{v['exact']}/{len(GT)}"); print(k,v)
json.dump(dict(totals=tot,rows=rows),open('/tmp/lab2/results/r4_callers.json','w'),indent=1)
