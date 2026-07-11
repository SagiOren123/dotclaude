# Workloads (Deployments, StatefulSets, Jobs, probes, rollouts)

Part of the Kubernetes & Helm deep dive. Baseline: Kubernetes 1.36.
Siblings: `networking.md`, `config-delivery.md`, `security.md`, `troubleshooting.md`.

**Requests vs limits.** Requests are what the scheduler places on; limits are what the kernel enforces.
No requests → `BestEffort` QoS → first pod evicted under node memory pressure, placed anywhere. Set
**memory limit = memory request** — memory is incompressible, so exceeding the limit is an instant
OOMKilled (exit 137), never throttling. Leave CPU limits off more often than not: CPU is compressible, a
limit only throttles, and throttling a bursty workload for no safety benefit is a common self-inflicted
latency bug. Target QoS class `Guaranteed` (requests == limits on both dimensions) for anything critical,
`Burstable` otherwise; never ship `BestEffort`.

**Three probes, three different questions** — pointing them all at one endpoint turns a dependency blip
into a cluster-wide restart storm:

| Probe | Question | Failure action |
|---|---|---|
| `startupProbe` | Has it finished booting? | Kills the container if it never passes — protects slow JVM/Python starts without weakening liveness |
| `readinessProbe` | Should it get traffic right now? | Pulled from Service endpoints only — the correct place to check a DB/cache dependency |
| `livenessProbe` | Is *this process* wedged? | Restarts the container — must **never** check a downstream dependency |

```yaml
startupProbe:  { httpGet: {path: /health, port: 8080}, failureThreshold: 30, periodSeconds: 5 }   # 150s budget
livenessProbe: { httpGet: {path: /health, port: 8080}, periodSeconds: 30, failureThreshold: 3 }    # process only
readinessProbe:{ httpGet: {path: /ready,  port: 8080}, periodSeconds: 10, failureThreshold: 2 }    # checks deps
```

A liveness probe hitting `/health` that itself checks the database: DB blips → every replica fails
liveness → all restart simultaneously → they boot, hit the same struggling DB, fail again. Liveness checks
the process; readiness checks the world.

**Graceful shutdown.** Kubernetes sends `SIGTERM`, waits `terminationGracePeriodSeconds`, then `SIGKILL`
(exit 137 again — same exit code as OOMKill, different cause). A process that ignores SIGTERM dies
mid-request. Use `preStop` to drain in-flight connections before the process exits, and set
`terminationGracePeriodSeconds` above your slowest expected drain.

**Native sidecars (GA since 1.33).** A sidecar is an `initContainer` with `restartPolicy: Always`, not a
second entry under `containers`:

```yaml
initContainers:
  - name: log-shipper
    image: fluent-bit:3.1.9
    restartPolicy: Always     # this line is what makes it a sidecar
containers:
  - name: app
```

This fixes both historical sidecar bugs: it starts *before* the main container (a proxy is ready before
the app's first call) and it does **not** block a Job from completing — the pod finishes when the main
containers exit and the sidecar is torn down with it. An old-style sidecar-as-container runs a Job forever.

**Rollouts and disruption.** `RollingUpdate` with `maxUnavailable: 0, maxSurge: 1` never drops capacity
during a deploy. A **PodDisruptionBudget** (`minAvailable` or `maxUnavailable`) is what stands between a
routine node drain/autoscaler scale-down/spot reclaim and an outage — one replica plus no PDB means a
drain takes you to zero. `minAvailable: 0` is a PDB that does nothing; don't ship it.

**HPA** requires `resources.requests` on every container — it scales on `current / request`, so no
request means no signal to scale on:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: my-app}
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource: {name: cpu, target: {type: Utilization, averageUtilization: 70}}
```

**Jobs/CronJobs:** `restartPolicy: OnFailure` or `Never` — never `Always` (infinite restart loop).
`backoffLimit` caps retries; `ttlSecondsAfterFinished` auto-cleans; CronJob needs `concurrencyPolicy:
Forbid` unless overlap is genuinely safe.

**Verify:** `kubectl apply --dry-run=server`, check every pod's `status.qosClass`, `kubectl rollout status
--timeout=5m`, and `kubectl drain <node> --dry-run=server` before trusting a drain won't take you down.
