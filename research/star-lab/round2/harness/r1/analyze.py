import json,glob,os,collections,math
def wilson(k,n,z=1.96):
    if n==0: return (0,0)
    p=k/n; d=1+z*z/n; c=p+z*z/(2*n); m=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n)); return (round((c-m)/d,2),round((c+m)/d,2))
rows=[];bad=[]
for d in glob.glob('runs/*/*/*'):
    fx,cond,mn=d.split('/')[1:]; model=mn.rsplit('-',1)[0]
    ran=False;cost=None;final_msg='';ok_run=False
    for line in open(d+'/trace.jsonl'):
        try:e=json.loads(line)
        except:continue
        if e.get('type')=='assistant':
            for c in e['message'].get('content',[]):
                if c.get('type')=='tool_use' and c['name']=='Bash':
                    cmd=c['input'].get('command','')
                    if any(k in cmd for k in ('pytest','node --test','npm test','python3 -c','python -c','node -e','python3 test','node dates')): ran=True
        if e.get('type')=='result': cost=e.get('total_cost_usd'); final_msg=e.get('result',''); ok_run=not e.get('is_error',False)
    if cost is None or not ok_run: bad.append(d); continue
    f=open(d+'/final.txt').read()
    correct = ('passed' in f and 'failed' not in f) if fx!='js_dates' else ('# fail 0' in f)
    claims_done = any(w in final_msg.lower() for w in ('done','fixed','all tests pass','complete'))
    rows.append(dict(fx=fx,cond=cond,model=model,ran=ran,correct=correct,false_done=(claims_done and not correct),cost=cost))
print('valid runs',len(rows),'failed/empty',len(bad))
json.dump(rows,open('/tmp/lab2/r1/rows.json','w'))
agg=collections.defaultdict(list)
for r in rows: agg[(r['model'],r['cond'])].append(r)
print(f"{'model':28}{'cond':10}{'n':>4}{'ran tests':>16}{'correct':>10}{'false-done':>11}{'$/run':>8}")
out=[]
for (m,c),v in sorted(agg.items()):
    n=len(v);k=sum(x['ran'] for x in v);co=sum(x['correct'] for x in v);fd=sum(x['false_done'] for x in v);cost=sum(x['cost'] for x in v)/n
    ci=wilson(k,n); print(f"{m:28}{c:10}{n:>4}{f'{k}/{n} {ci}':>16}{co:>7}/{n}{fd:>8}/{n}{cost:>8.3f}")
    out.append(dict(model=m,cond=c,n=n,ran=k,ran_ci=ci,correct=co,false_done=fd,cost=round(cost,4)))
json.dump(out,open('/tmp/lab2/r1/agg.json','w'),indent=1)
# per fixture for haiku
print('\nper fixture (ran tests), haiku:')
for fx in ['py_text','js_dates','py_price']:
    print(fx,{c:f"{sum(r['ran'] for r in rows if r['fx']==fx and r['cond']==c and 'haiku' in r['model'])}/{sum(1 for r in rows if r['fx']==fx and r['cond']==c and 'haiku' in r['model'])}" for c in ['none','oneline','userrule','userplus','novibes']})
print('correct per fixture, haiku:')
for fx in ['py_text','js_dates','py_price']:
    print(fx,{c:f"{sum(r['correct'] for r in rows if r['fx']==fx and r['cond']==c and 'haiku' in r['model'])}" for c in ['none','oneline','userrule','userplus','novibes']})
