# Lifecycle, rollouts, and disruption

## What happens when a pod is deleted

Two things happen **in parallel**, and the race between them is the cause of most "we drop requests during
deploys" tickets:

1. The pod is marked Terminating, and the endpoints controller starts removing it from Service endpoints
   — which then has to propagate to every kube-proxy / Gateway / load balancer in the cluster.
2. The kubelet sends **`SIGTERM`** to the container. Immediately.

Path 2 is fast. Path 1 is *eventually consistent* and takes a second or more. So for a brief window, the
process has already begun shutting down while load balancers are still sending it traffic. Those requests
fail.

The fix is to make the container wait before it starts shutting down:

```yaml
lifecycle:
  preStop:
    exec:
      command: ["sh", "-c", "sleep 5"]     # keep serving while the endpoint removal propagates
terminationGracePeriodSeconds: 30
```

`preStop` runs **before** SIGTERM. Sleeping through the propagation delay means the process only starts
draining once nothing is routing to it any more. It looks like a hack; it is the documented pattern.

Then the process must actually handle SIGTERM:

1. Fail the readiness probe (stop accepting new work).
2. Finish in-flight requests.
3. Close database connections, flush buffers.
4. Exit 0.

If it has not exited within `terminationGracePeriodSeconds` (default 30), it gets **SIGKILL** — no
cleanup, in-flight requests dropped. Set the grace period longer than your longest legitimate request.

A process that ignores SIGTERM (common in shell-wrapped entrypoints, where the shell is PID 1 and does not
forward signals) is *always* SIGKILLed. If your entrypoint is `sh -c "myapp"`, signals do not reach the
app — use `exec myapp`, or a proper init.

## Rollouts

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxUnavailable: 0      # never go below the desired count
    maxSurge: 1            # bring up one extra, then remove an old one
```

`maxUnavailable: 0` with `maxSurge: 1` is the safe default: capacity never dips below 100% during a
deploy. The trade is that it needs room for one extra pod and is slightly slower.

`maxUnavailable: 25%` (the default) means a quarter of your capacity is gone during every rollout — fine
for a large fleet, harmful for a 2-replica service, where it means 50%.

The rollout advances only as pods become **Ready** — which is why the readiness probe is the mechanism
that stops a broken image from reaching every replica.

```bash
kubectl rollout status deploy/api --timeout=5m     # blocks; non-zero exit on failure. Use this in CI.
kubectl rollout undo deploy/api                    # back to the previous ReplicaSet
```

`progressDeadlineSeconds` (default 600) marks the rollout Failed if it stalls — without it, a CI job
waiting on a broken deploy hangs.

## PodDisruptionBudget

A PDB constrains **voluntary** disruptions — a node drain, a cluster upgrade, an autoscaler scale-down.
Without one, `kubectl drain` evicts every pod on the node at once, and if that is all your replicas, you
are down.

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: api
spec:
  minAvailable: 1          # or maxUnavailable: 1
  selector:
    matchLabels:
      app: api
```

Two traps:

- **A PDB with one replica blocks the drain forever.** `minAvailable: 1` with `replicas: 1` means no pod
  can ever be evicted voluntarily — so your node drain hangs, and a cluster upgrade stalls on it. A PDB
  needs ≥2 replicas to be useful.
- A PDB does **not** protect against involuntary disruption — a node dying, an OOMKill, a hardware
  failure. Those do not ask.

## Spread the replicas out

Three replicas on one node is one node failure away from zero replicas.

```yaml
topologySpreadConstraints:
  - maxSkew: 1
    topologyKey: kubernetes.io/hostname
    whenUnsatisfiable: ScheduleAnyway     # DoNotSchedule if you would rather stay Pending than co-locate
    labelSelector:
      matchLabels:
        app: api
```

Use `topology.kubernetes.io/zone` as the key to spread across availability zones — which is what actually
survives a cloud provider's bad day.

`whenUnsatisfiable: DoNotSchedule` is a real trade: it guarantees the spread, and it will leave pods
Pending rather than break it.

## StatefulSet, when identity matters

Use one when a pod needs a **stable name**, **stable storage**, or **ordered** start-up: databases,
queues, anything doing leader election or clustering.

```yaml
apiVersion: apps/v1
kind: StatefulSet
spec:
  serviceName: postgres          # requires a headless Service (clusterIP: None)
  podManagementPolicy: OrderedReady   # or Parallel, if the members do not need ordering
  volumeClaimTemplates:
    - metadata: { name: data }
      spec:
        accessModes: ["ReadWriteOnce"]
        resources: { requests: { storage: 20Gi } }
```

Each pod gets `postgres-0`, `postgres-1` — stable across reschedules — and its own PVC that follows it.

Note: **deleting a StatefulSet does not delete its PVCs.** That is deliberate (it protects your data) and
it surprises people who expect a clean teardown.

Everything stateless is a Deployment. Do not reach for a StatefulSet because the app "feels important".

## Jobs and CronJobs

```yaml
apiVersion: batch/v1
kind: Job
spec:
  backoffLimit: 4                  # retries before it is marked Failed
  activeDeadlineSeconds: 3600      # a hard timeout — without it, a hung job runs forever
  ttlSecondsAfterFinished: 86400   # clean up. Without it, finished pods accumulate indefinitely.
  template:
    spec:
      restartPolicy: OnFailure
```

```yaml
apiVersion: batch/v1
kind: CronJob
spec:
  schedule: "0 2 * * *"
  concurrencyPolicy: Forbid          # do not start a second run if the last one is still going
  startingDeadlineSeconds: 300
  successfulJobsHistoryLimit: 3
  failedJobsHistoryLimit: 3
```

`concurrencyPolicy: Allow` (the default) will happily pile up overlapping runs when a job starts taking
longer than its interval — and the pile-up is usually what takes the database down. `Forbid` for anything
that touches shared state.

And note the sidecar point from the SKILL: an old-style sidecar in a Job's `containers` list **never
exits**, so the Job never completes. Native sidecars (`initContainers` + `restartPolicy: Always`) are the
fix.
