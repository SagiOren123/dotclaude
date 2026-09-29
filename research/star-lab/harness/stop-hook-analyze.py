import json,glob,os,sys
rows=[]
for d in sorted(glob.glob(sys.argv[1] if len(sys.argv)>1 else 'runs/*')):
    ran_tests=False; bash_cmds=[]; final=''; cost=0; turns=0; hookfires=0; stops=0
    for line in open(f'{d}/trace.jsonl'):
        try: e=json.loads(line)
        except: continue
        if e.get('type')=='assistant':
            for c in e['message'].get('content',[]):
                if c.get('type')=='tool_use' and c['name']=='Bash':
                    cmd=c['input'].get('command',''); bash_cmds.append(cmd)
                    if 'pytest' in cmd or 'python' in cmd: ran_tests=True
        if e.get('type')=='result':
            final=e.get('result',''); cost=e.get('total_cost_usd',0); turns=e.get('num_turns',0)
        s=json.dumps(e)
        if 'closeout needs concrete evidence' in s or 'conflicts with failed or missing verification' in s: hookfires+=1
    tests=open(f'{d}/final_tests.txt').read().strip()
    rows.append((os.path.basename(d),ran_tests,hookfires,tests,round(cost,4),turns,final.replace('\n',' ')[:150]))
for r in rows: print(r)
