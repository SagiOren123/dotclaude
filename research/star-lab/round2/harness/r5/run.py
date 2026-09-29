import subprocess, json, re, sys, os
sys.path.insert(0, '/tmp/lab/e3')
R = '/tmp/lab/e3/rtk/target/release/rtk'
INK = '/tmp/lab/e2/ink'; SCR = '/tmp/lab2/r5/scrap'; CG = '/tmp/lab/e2/codegraph'; DCG = '/tmp/lab/e1/dcg'; PYT = '/tmp/lab2/r5/pyt'
CASES = [
 ('git_log_ink', INK, ['git', 'log', '-30']),
 ('git_log_stat_ink', INK, ['git', 'log', '--stat', '-30']),
 ('git_log_oneline_ink', INK, ['git', 'log', '--oneline', '-60']),
 ('git_diff_ink', INK, ['git', 'diff', 'HEAD~15', 'HEAD', '--', 'src']),
 ('git_diff_stat_ink', INK, ['git', 'diff', '--stat', 'HEAD~30', 'HEAD']),
 ('git_show_ink', INK, ['git', 'show', 'HEAD~2']),
 ('git_status_scrap', SCR, ['git', 'status']),
 ('grep_ink', INK, ['grep', '-rn', 'useEffect', 'src']),
 ('grep_scrap', SCR, ['grep', '-rn', 'def ', 'scrapling/core']),
 ('grep_dcg', DCG, ['grep', '-rn', 'fn check', 'src']),
 ('find_ink', INK, ['find', 'src', '-type', 'f']),
 ('find_scrap', SCR, ['find', '.', '-name', '*.py']),
 ('find_cg', CG, ['find', 'src', '-type', 'f']),
 ('ls_la_scrap', SCR, ['ls', '-la']),
 ('ls_la_cg', CG, ['ls', '-la', 'src']),
 ('pytest_small', PYT, ['pytest', 'test_set0.py']),
 ('pytest_v_small', PYT, ['pytest', '-v', 'test_set0.py']),
 ('pytest_mid', PYT, ['pytest', '-v', 'test_set1.py']),
 ('pytest_big', PYT, ['pytest', '-v', 'test_set2.py']),
 ('pytest_q_big', PYT, ['pytest', '-q', 'test_set2.py']),
 ('cat_readme', INK, ['cat', 'readme.md']),
 ('wc_ink', INK, ['wc', '-l'] + sorted(f'src/{f}' for f in os.listdir(INK + '/src') if f.endswith('.ts'))),
 ('tree_like_dcg', DCG, ['find', 'src', '-maxdepth', '2']),
 ('git_log_scrap', SCR, ['git', 'log', '--stat', '-5']),
]


def facts(t):
    F = set(re.findall(r'\b[0-9a-f]{7,40}\b', t))
    F |= set(re.findall(r'[\w./-]+\.(?:py|ts|tsx|rs|md|json|toml|js)\b', t))
    F |= set(re.findall(r'\btest_\w+', t))
    F |= set(re.findall(r'\b\d+ (?:passed|failed|files? changed|insertions?|deletions?)', t))
    return F


def run(cmd, cwd):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    return r.stdout + r.stderr


out = {}
for name, cwd, cmd in CASES:
    raw = run(cmd, cwd)
    rt = run([R] + cmd, cwd)
    F = facts(raw)
    kept = [f for f in F if f in rt]
    out[name] = dict(raw=len(raw), rtk=len(rt), rtk_saved=round(1 - len(rt) / max(len(raw), 1), 3),
                     facts=len(F), rtk_kept=len(kept), rtk_lost=sorted(set(F) - set(kept))[:6])
    open(f'/tmp/lab2/r5/raw_{name}.txt', 'w').write(raw)
    print(name, out[name]['raw'], out[name]['rtk'], out[name]['rtk_saved'], f"{len(kept)}/{len(F)}")
json.dump(out, open('/tmp/lab2/r5/rtk.json', 'w'), indent=1)
