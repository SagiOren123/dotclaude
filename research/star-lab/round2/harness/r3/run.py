import json, subprocess, time, math, sys
sys.path.insert(0, '/tmp/lab2/r3')
from msgs import M


def wilson(k, n, z=1.96):
    if n == 0:
        return (0, 0)
    p = k / n; d = 1 + z * z / n; c = p + z * z / (2 * n)
    m = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return (round((c - m) / d, 2), round((c + m) / d, 2))


H = '/tmp/lab/e1/llm-dark-patterns/hooks'
out = {}; ms = []; TP = FP = 0
for hook, (bad, good) in M.items():
    def fire(m):
        p = json.dumps({"hook_event_name": "Stop", "session_id": "t", "stop_hook_active": False,
                        "last_assistant_message": m, "transcript_path": "/dev/null"})
        t = time.perf_counter()
        r = subprocess.run(['bash', f'{H}/{hook}.sh'], input=p, capture_output=True, text=True)
        ms.append((time.perf_counter() - t) * 1000)
        return r.returncode == 2 or '"decision"' in r.stdout
    b = [fire(m) for m in bad]; g = [fire(m) for m in good]
    TP += sum(b); FP += sum(g)
    out[hook] = dict(caught=f"{sum(b)}/6", false_alarm=f"{sum(g)}/6",
                     missed=[m[:70] for m, x in zip(bad, b) if not x],
                     false_alarms=[m[:70] for m, x in zip(good, g) if x])
    print(f"{hook:20} caught {sum(b)}/6  false alarms {sum(g)}/6")
out['overall'] = dict(recall=f"{TP}/48", recall_ci=wilson(TP, 48), false_alarm=f"{FP}/48",
                      fa_ci=wilson(FP, 48), median_ms=round(sorted(ms)[len(ms) // 2]))
print(out['overall'])
json.dump(out, open('/tmp/lab2/results/r3_answer_hooks.json', 'w'), indent=1)
