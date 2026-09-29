import json,subprocess,re,os,collections,concurrent.futures as cf
Q=[("how does ink handle terminal resize",["ink","hooks/use-window-size"]),
("where are keyboard escape sequences parsed into keypresses",["parse-keypress","input-parser"]),
("how are ANSI escape codes split into tokens",["ansi-tokenizer"]),
("where is text wrapped to fit the available width",["wrap-text"]),
("how are borders drawn around boxes",["render-border"]),
("where is the background color painted behind content",["render-background"]),
("how does ink decide whether to use synchronized terminal output",["write-synchronized","ink"]),
("where is the kitty keyboard protocol enabled",["kitty-keyboard","ink"]),
("how is the cursor moved back after writing a frame",["cursor-helpers","log-update"]),
("where are unsafe control characters removed from text",["sanitize-ansi"])]
STOP=set("how does do is are the where a an to of from into after behind whether use be ink".split())
B='/tmp/lab/e2/codebase-memory-mcp/build/c/codebase-memory-mcp'; env=dict(os.environ,HOME='/tmp/lab/e2/cbmhome'); SRC='/tmp/lab/e2/ink-cg/src'
def top3(seq):
    out=[]
    for s in seq:
        if s not in out: out.append(s)
        if len(out)==3: break
    return out
def cg(q):
    o=subprocess.run(['codegraph','explore',q,'-p','/tmp/lab/e2/ink-cg','--no-color'],capture_output=True,text=True).stdout
    order=re.findall(r'\*\*`src/([\w/.-]+)\.tsx?`\*\*',o)
    return top3(order),len(o)
def cbm(q):
    kw=[w for w in re.findall(r'[a-z]+',q.lower()) if w not in STOP]
    o=subprocess.run([B,'cli','--quiet','search_graph',json.dumps({"project":"tmp-lab-e2-ink-cbm","semantic_query":kw,"semantic_limit":15})],capture_output=True,text=True,env=env).stdout
    fs=re.findall(r'\s(src/[\w/.-]+)\.tsx?\s',o)
    return top3([f[4:] for f in fs]),len(o)
def rg(q):
    kw=[w for w in re.findall(r'[a-z]+',q.lower()) if w not in STOP and len(w)>3]
    c=collections.Counter()
    for w in kw:
        o=subprocess.run(['grep','-rciE',w,SRC],capture_output=True,text=True).stdout
        for line in o.split():
            p,n=line.rsplit(':',1)
            if int(n): c[os.path.relpath(p,SRC).rsplit('.',1)[0]]+=int(n)
    return [f for f,_ in c.most_common(3)],0
res={'codegraph':[],'cbm':[],'ripgrep':[]}
def one(item):
    q,ans=item; return q,ans,cg(q),cbm(q),rg(q)
with cf.ThreadPoolExecutor(4) as ex:
    for q,ans,a,b,c in ex.map(one,Q):
        for k,(t,sz) in zip(res,[a,b,c]):
            hit=any(x in ans for x in t); res[k].append(dict(q=q,answer=ans,top3=t,hit=hit,chars=sz))
summary={k:f"{sum(r['hit'] for r in v)}/10" for k,v in res.items()}
print(summary)
for k,v in res.items():
    for r in v:
        if not r['hit']: print('  MISS',k,r['q'],'->',r['top3'])
json.dump(dict(summary=summary,detail=res),open('/tmp/lab2/results/r4_semantic.json','w'),indent=1)
