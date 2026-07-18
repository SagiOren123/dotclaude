# Pod failures

## `Pending` — the scheduler cannot place it

The pod exists; no node will take it. The Events say why, in plain English:

```bash
kubectl describe pod <pod> | tail -20
```

| Event says | Cause |
|---|---|
| `Insufficient cpu` / `Insufficient memory` | No node has room for the **requests**. Lower them, or add capacity. Note it is about requests, not actual usage — a mostly-idle cluster can still be unschedulable. |
| `node(s) had untolerated taint` | The nodes are tainted (control plane, GPU, spot) and the pod has no matching toleration. |
| `pod has unbound immediate PersistentVolumeClaims` | The PVC has no volume. Check the StorageClass exists and the provisioner is running. |
| `node(s) didn't match pod topology spread constraints` | A `DoNotSchedule` spread constraint cannot be satisfied. |
| `node(s) didn't match node affinity/selector` | The `nodeSelector` matches no node — often a typo in a label. |
| *(no events at all)* | No scheduler is running, or the pod is gated. Rare, and alarming.

```bash
kubectl get nodes -o custom-columns=\
NAME:.metadata.name,\
CPU:.status.allocatable.cpu,\
MEM:.status.allocatable.memory
```

**Allocatable, not capacity.** The kubelet and the OS reserve a slice; a "16GB" node might allocate 14.5GB.
A pod requesting 16Gi never schedules anywhere, and the message just says insufficient memory.

## `ImagePullBackOff` / `ErrImagePull`

```bash
kubectl describe pod <pod> | grep -A5 Events
```

In order of likelihood: a typo in the image name; a tag that does not exist; a private registry with no
`imagePullSecrets`; a rate limit (Docker Hub, anonymously); the registry is unreachable from the node
(egress NetworkPolicy, firewall).

```yaml
spec:
  imagePullSecrets:
    - name: registry-credentials
```

If the image pulls fine from your laptop but not from the cluster, it is credentials or egress — the two
things your laptop has and the node does not.

## `CrashLoopBackOff` — it starts, it dies, repeat

The status is not the cause; it is a description of a loop. The cause is in the *dead* container:

```bash
kubectl logs <pod> --previous              # THE command. Without --previous you get the new container.
kubectl logs <pod> --previous -c <name>    # for a multi-container pod
```

"BackOff" is Kubernetes' exponential delay between restarts (10s, 20s, 40s... capped at 5 minutes), which
is why a crash-looping pod seems to stop trying. It has not.

The usual causes:

- **The application exits on startup** — bad config, a missing environment variable, an unreachable
  dependency it refuses to start without.
- **A failing liveness probe with no startup probe.** The app is slow to boot, liveness fails before it is
  ready, the container is killed, and it never gets far enough. **A CrashLoopBackOff on a perfectly
  healthy application** — see `../~/gitClones/dotclaude/customRepos/k8s-engineering/skills/k8s-workloads/references/probes.md`.
- **The entrypoint exits immediately.** Exit code 0 plus restarts means the command ran and finished — a
  container is not a VM, and if the process exits, the container is over.
- **OOMKill on startup** — check the exit code.

## `OOMKilled` — exit code 137

```bash
kubectl describe pod <pod> | grep -A4 "Last State"
#   Last State:     Terminated
#     Reason:       OOMKilled
#     Exit Code:    137
```

The container exceeded **its own memory limit**. Not the node's memory — a pod can OOMKill on a node with
100GB free.

There are only two explanations, and you must decide which:

1. **The limit is too low.** The app legitimately needs more. Measure (`kubectl top pod`, a VPA
   recommendation) and raise it.
2. **The app leaks.** Raising the limit buys time and the OOMKill returns, later, in the middle of the
   night. Look at a memory profile.

The distinction matters: raising the limit on a leak is not a fix, it is a delay.

**For a JVM or any runtime with its own heap**, the limit must cover the heap *plus* metaspace, thread
stacks, direct buffers, and the GC's own overhead. A 512Mi limit with `-Xmx512m` OOMKills reliably. Let the
runtime read the cgroup: `-XX:MaxRAMPercentage=75`.

## `Evicted` — the kubelet reclaimed the node

```bash
kubectl get pods -A --field-selector status.phase=Failed
kubectl describe node <node> | grep -A5 Conditions   # MemoryPressure? DiskPressure?
```

The node ran out of memory or disk, and the kubelet started killing pods to save itself. It kills in QoS
order: **BestEffort first**, then Burstable, then Guaranteed.

So an evicted pod is often telling you two things: the node is under pressure, *and* your pod had no
resource requests (see `../~/gitClones/dotclaude/customRepos/k8s-engineering/skills/k8s-workloads/references/resources.md`).

`DiskPressure` is usually image sprawl or a pod writing to an `emptyDir` or a log file without bound.

## Stuck `Terminating`

A pod that will not go away. Two causes:

**A finalizer.** Something registered a cleanup hook and it has not completed — often a controller that has
been uninstalled, so nothing will ever run it.

```bash
kubectl get pod <pod> -o jsonpath='{.metadata.finalizers}'
```

Removing a finalizer by hand (`kubectl patch ... -p '{"metadata":{"finalizers":null}}'`) forces the
deletion — and **skips whatever cleanup it was protecting**. It is the right move for an orphaned
finalizer and a data-loss risk otherwise. Understand what it was for first.

**The process ignores SIGTERM.** It will be SIGKILLed when `terminationGracePeriodSeconds` expires, so
"stuck" for 30 seconds is just the grace period doing its job. Stuck for minutes is a finalizer, or a very
long grace period.

## `Running` but not `Ready`

The container is up; the **readiness probe is failing**; the Service will not send it traffic.

```bash
kubectl describe pod <pod> | grep -A3 Readiness
kubectl get pod <pod> -o jsonpath='{.status.conditions}'
```

This is a common cause of "the deploy is stuck": a rolling update waits for each pod to become Ready before
proceeding, so a broken readiness probe stalls the rollout — which is exactly what it is supposed to do.

## `Init:*`

An init container has not finished. They run **in order**, to completion, before any app container starts.

```bash
kubectl logs <pod> -c <init-container-name>
```

`Init:0/2` means the first of two is still running (or crash-looping). An init container that waits for a
dependency will sit there forever if that dependency never arrives.
