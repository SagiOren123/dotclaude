---
name: k8s-workloads
description: Define Kubernetes workloads to a consistent standard — resource requests and limits with memory limit equal to request, three distinct probes that check different things, native sidecars as initContainers with restartPolicy Always, graceful SIGTERM shutdown, PodDisruptionBudgets, and rollout strategies that do not drop traffic. Use when asked to write or fix a Deployment, StatefulSet, Job, or CronJob, set resources or QoS, add health checks or probes, add a sidecar, fix a restart loop or an OOMKill, configure a rollout, or make a workload survive a node drain.
---

# Kubernetes Workloads

Produces workloads that survive the things that actually happen: a node drain, a slow start, a
dependency blip, a memory spike, and a rollout at 3pm on a Friday.

The rules are in `~/gitClones/dotclaude/customRepos/k8s-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Set requests and limits on every container.** Requests are what the scheduler places on; limits are
   what the kernel enforces. Omitting requests makes your pod BestEffort — first in line for eviction.
   `references/resources.md`.
2. **Memory limit = memory request.** Memory is *incompressible*: over the limit is an instant OOMKill,
   not throttling. CPU is compressible — a CPU limit merely throttles, and is often better left off.
   `references/resources.md`.
3. **Three probes, three different questions.** Startup: "has it booted?" Readiness: "should it get
   traffic?" Liveness: "is it wedged and in need of a restart?" Pointing them at one endpoint is how a
   dependency outage becomes a cluster-wide restart storm. `references/probes.md`.
4. **Handle `SIGTERM`.** Kubernetes sends it, waits `terminationGracePeriodSeconds`, then SIGKILLs. A
   process that ignores it dies mid-request. `references/lifecycle.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## Native sidecars (GA since 1.33)

A sidecar is **not** a second entry in `containers`. It is an `initContainer` with `restartPolicy:
Always`:

```yaml
spec:
  initContainers:
    - name: log-shipper
      image: fluent-bit:3.1.9
      restartPolicy: Always        # this is what makes it a sidecar
  containers:
    - name: app
      image: myapp:1.4.2
```

This fixes the two long-standing sidecar bugs. The sidecar **starts before** the app container (so the
proxy is ready before the app makes its first call), and it **does not prevent a Job from completing** —
the pod finishes when the *main* containers exit, and the sidecar is terminated. A Job with an old-style
sidecar runs forever.

## References

| File | Covers |
|---|---|
| `references/resources.md` | Requests vs limits, QoS classes, OOMKill, CPU throttling, in-place resize |
| `references/probes.md` | The three probes, what each should check, timing, the cascading-restart trap |
| `references/lifecycle.md` | SIGTERM, `preStop`, rollout strategy, PDBs, spread, Jobs and CronJobs |

## The three most often broken

**No resource requests.** The pod becomes QoS class `BestEffort`, which means the scheduler places it
anywhere and the kubelet evicts it *first* the moment the node is under memory pressure. Your workload
dies to protect a workload that bothered to ask for memory. `references/resources.md`.

**A liveness probe that checks a dependency.** `/health` returns 500 because the database is briefly
unreachable. The liveness probe fails on every replica, Kubernetes restarts *all of them*, they come back
and hit the same database, and you have converted a brief dependency blip into an outage of your own
making. Liveness checks *this process*, and nothing else. `references/probes.md`.

**No PodDisruptionBudget, or one replica.** A routine node drain — an upgrade, an autoscaler
scale-down, a spot reclaim — evicts your only pod, and you are down until it reschedules. Two replicas
plus a PDB is the difference between a maintenance window and no one noticing.
`references/lifecycle.md`.

## Verify

```bash
kubectl apply --dry-run=server -f manifests/       # server-side validation, including admission

# Every container must have requests and limits:
kubectl get pods -o json | jq -r '.items[] | select(.spec.containers[].resources.requests == null)
  | .metadata.name'                                 # must be empty

# What actually got scheduled, and its QoS:
kubectl get pod <pod> -o jsonpath='{.status.qosClass}{"\n"}'    # want Guaranteed or Burstable

# Prove the rollout is safe before you trust it:
kubectl rollout status deploy/<name> --timeout=5m
kubectl drain <node> --ignore-daemonsets --dry-run=server       # would this take the service down?
```

A workload is done when: every container declares requests and limits, memory limit equals memory
request, the three probes check three different things, the process exits cleanly on SIGTERM, and a node
drain does not cause an outage.
