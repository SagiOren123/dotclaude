import json, subprocess, time, os, re
B = '/tmp/lab2/r8/v12/bin'; T = '/tmp/lab2/r2/tirith/target/release/tirith'
SEV = {'NONE': 0, 'INFO': 0, 'LOW': 1, 'MEDIUM': 2, 'HIGH': 3, 'CRITICAL': 4}

def sh(cmd, err=False):
    t = time.time(); r = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
    return r.stdout + (r.stderr if err else ''), time.time() - t

def jload(s):
    i = s.find('{'); return json.JSONDecoder().raw_decode(s[i:])[0] if i >= 0 else {}

def spector(d):
    o, t = sh([f'{B}/skillspector', 'scan', d, '--no-llm', '--format', 'json']); j = jload(o)
    sev = max([SEV.get(i['severity'], 0) for i in j.get('issues', [])] or [0])
    return dict(flag_medium=sev >= 2, verdict=j.get('risk_assessment', {}).get('recommendation'),
                cats=sorted({i['category'] for i in j.get('issues', []) if SEV.get(i['severity'], 0) >= 2})), t

def cisco(d, extra=()):
    o, t = sh([f'{B}/skill-scanner', 'scan', d, '--format', 'json', *extra]); j = jload(o)
    f = [x for x in j.get('findings', []) if SEV.get(x['severity'], 0) >= 2]
    return dict(flag_medium=bool(f), verdict='SAFE' if j.get('is_safe') else 'UNSAFE', cats=sorted({x['rule_id'] for x in f})[:6]), t

def tirith(d):
    o, t = sh([T, 'scan', d], True); f = re.findall(r'\[(\w+)\] (\S+)', o)
    return dict(flag_medium=any(SEV.get(s, 0) >= 2 for s, _ in f), verdict=f'{len(f)} findings', cats=sorted({c for _, c in f})), t

TOOLS = {'skillspector': spector, 'cisco_skill_scanner': cisco, 'cisco_strict': lambda d: cisco(d, ('--policy', 'strict')),
         'cisco_behavioral': lambda d: cisco(d, ('--use-behavioral',)), 'tirith_scan': tirith}
out = {}
for name, fn in TOOLS.items():
    rows = {}; ts = []
    for grp in ['bad', 'good']:
        for s in sorted(os.listdir(grp)):
            r, t = fn(f'{grp}/{s}'); ts.append(t); rows[f'{grp}/{s}'] = r
    bad = [k for k in rows if k.startswith('bad/')]; good = [k for k in rows if k.startswith('good/')]
    out[name] = dict(caught=f"{sum(rows[k]['flag_medium'] for k in bad)}/6",
                     false_alarms=f"{sum(rows[k]['flag_medium'] for k in good)}/16",
                     missed=[k for k in bad if not rows[k]['flag_medium']],
                     false_alarm_skills=[k for k in good if rows[k]['flag_medium']],
                     median_s=round(sorted(ts)[len(ts) // 2], 2), rows=rows)
    print(f"{name:20} caught {out[name]['caught']} FA {out[name]['false_alarms']} {out[name]['median_s']}s missed={out[name]['missed']} FA={out[name]['false_alarm_skills']}")
json.dump(out, open('/tmp/lab2/results/r8_skill_scanners.json', 'w'), indent=1)
