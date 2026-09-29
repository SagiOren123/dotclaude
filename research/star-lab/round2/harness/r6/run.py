import subprocess, json, time, os

R6 = '/tmp/lab2/r6'
SK = '/tmp/lab/e4/sk/bin'
GL = os.path.expanduser('~/go/bin/gitleaks')


def sh(cmd, cwd):
    t = time.time()
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, shell=isinstance(cmd, str))
    return r.stdout + r.stderr, round(time.time() - t, 1)


TS_PLANTS = {  # plant id -> substrings that indicate detection in tool output
    'dead_file': ['p-deadfile'],
    'unused_export_1': ['plantedUnusedExport'],
    'unused_export_2': ['plantedUnusedExport2'],
    'private_dead_fn': ['plantedPrivateDead'],
    'secret_token': ['GH_TOKEN_PLANT', 'ghp_Zx9Q', 'github-pat', 'colorize.ts:'],
    'duplicate_block': ['measure-text.ts', 'get-max-width.ts'],
    'dup_a_unused': ['plantedDupA'],
    'dup_b_unused': ['plantedDupB'],
    'unused_import': ['PlantedUnusedImport', 'node:events'],
    'unused_const': ['GH_TOKEN_PLANT'],
}
PY_PLANTS = {
    'unused_import_json': ['p_planted.py:5', "'json'", 'json'],
    'aws_key': ['AKIA', 'AWS_KEY_PLANT', 'aws-access'],
    'aws_secret': ['AWS_SECRET_PLANT', 'wJalr'],
    'unused_function': ['plant_unused_function'],
    'unused_class': ['PlantUnusedClass'],
    'shell_injection': ['shell=True', 'B602', 'plant_shell', 'command injection'],
    'pickle': ['pickle', 'B301'],
    'md5': ['md5', 'B324', 'B303'],
    'eval': ['eval', 'B307'],
    'unused_var': ['tmp_unused'],
}


def detect(out, plants, only_file=None):
    lines = out.split('\n')
    if only_file:
        lines = [l for l in lines if any(f in l for f in only_file)]
    text = '\n'.join(lines)
    hit = {}
    for k, keys in plants.items():
        if k == 'duplicate_block':
            hit[k] = all(x in out for x in keys) and ('clone' in out.lower() or 'duplicat' in out.lower())
        else:
            hit[k] = any(x in text for x in keys)
    return hit


res = {}
ink = f'{R6}/ink'; scr = f'{R6}/scrap'
o, t = sh('fallow --format json', ink); res['fallow'] = (detect(o, TS_PLANTS), t)
o, t = sh('knip --reporter json 2>&1 || true', ink); res['knip'] = (detect(o, TS_PLANTS), t)
o, t = sh('jscpd src --min-lines 5 --reporters console --silent 2>&1 || jscpd src --min-lines 5 2>&1', ink); res['jscpd'] = (detect(o, TS_PLANTS), t)
o, t = sh(f'{SK}/skylos src --secrets --danger --json', ink); res['skylos_ts'] = (detect(o, TS_PLANTS), t)
o, t = sh(f'{GL} dir src --no-banner -v --redact=0 2>&1 || true', ink); res['gitleaks_ts'] = (detect(o, TS_PLANTS), t)
o, t = sh(f'{SK}/skylos scrapling --secrets --danger --json', scr); res['skylos_py'] = (detect(o, PY_PLANTS, ['p_planted', 'PLANT', 'plant_']) if False else detect(o, PY_PLANTS), t)
o, t = sh(f'{SK}/vulture scrapling/p_planted.py scrapling --min-confidence 60', scr); res['vulture'] = (detect(o, PY_PLANTS, ['p_planted']), t)
o, t = sh(f'{SK}/bandit -q -r scrapling/p_planted.py', scr); res['bandit'] = (detect(o, PY_PLANTS), t)
o, t = sh(f'{GL} dir scrapling --no-banner -v --redact=0 2>&1 || true', scr); res['gitleaks_py'] = (detect(o, PY_PLANTS), t)

out = {}
for tool, (hit, t) in res.items():
    out[tool] = dict(caught=sum(hit.values()), of=len(hit), seconds=t, hits=[k for k, v in hit.items() if v], misses=[k for k, v in hit.items() if not v])
    print(f"{tool:12} {out[tool]['caught']}/{out[tool]['of']}  {t}s  misses={out[tool]['misses']}")
json.dump(out, open('/tmp/lab2/results/r6_static.json', 'w'), indent=1)
