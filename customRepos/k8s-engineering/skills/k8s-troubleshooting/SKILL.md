---
name: k8s-troubleshooting
description: Diagnose a broken Kubernetes workload to a consistent standard — read the pod status and events before the logs, decode CrashLoopBackOff / OOMKilled / ImagePullBackOff / Pending / Evicted, debug a distroless container with ephemeral containers, and check endpoints before blaming the network. Use when a pod will not start, is restarting, is stuck Pending or Terminating, was OOMKilled or evicted, when a Service returns connection refused, when a deploy is stuck, or when asked to debug or investigate anything in a cluster.
---

# Kubernetes Troubleshooting

Produces a diagnosis rather than a guess: the pod's status names the failure class, the events say why,
and the logs are the *last* place you look, not the first.

The rules are in `~/gitClones/dotclaude/customRepos/k8s-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Read the status, not the logs.** `kubectl get pod` gives you the failure class in one word —
   `CrashLoopBackOff`, `Pending`, `ImagePullBackOff`, `OOMKilled`. Each one means something specific and
   sends you somewhere different. `references/pod-failures.md`.
2. **Then read the events.** `kubectl describe pod` ends with an Events list that usually states the
   cause outright: *insufficient memory*, *failed to pull image*, *readiness probe failed*. Most
   Kubernetes problems are solved here. `references/pod-failures.md`.
3. **`--previous` for a crash loop.** The current container just started; its logs say nothing. The logs
   you need belong to the container that *died*. `references/pod-failures.md`.
4. **Check endpoints before blaming the network.** An empty endpoints list means a label typo or a failing
   readiness probe — not a networking problem. `references/networking-issues.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## The first four commands

In this order. It resolves most incidents before you reach for anything clever.

```bash
kubectl get pods -o wide                     # 1. the failure class, and which node
kubectl describe pod <pod>                   # 2. the Events at the bottom — read them
kubectl logs <pod> --previous                # 3. the logs of the container that DIED
kubectl get events --sort-by=.lastTimestamp  # 4. what else happened, cluster-wide, around then
```

## The status-to-cause map

| Status | Means | Look at |
|---|---|---|
| `Pending` | The scheduler cannot place it | `describe pod` → Events. Insufficient CPU/memory, a taint, an unbound PVC, a spread constraint. |
| `ImagePullBackOff` / `ErrImagePull` | Cannot fetch the image | Typo in the name, wrong tag, missing `imagePullSecrets`, private registry. |
| `CrashLoopBackOff` | The container starts and exits, repeatedly | `logs --previous`. Bad config, a failed dependency check, exit at startup. |
| `OOMKilled` (exit **137**) | Exceeded its **memory limit** | The limit is too low, or the app leaks. Not the node's memory — the container's limit. |
| `Error` (exit **1**) | The process exited non-zero | `logs --previous`. An application error. |
| `Evicted` | The kubelet killed it under node pressure | Node memory/disk pressure. **BestEffort pods go first.** |
| `Terminating` (stuck) | It will not die | A finalizer, or a process ignoring SIGTERM. |
| `Running` but not `Ready` | The readiness probe is failing | `describe pod` → the probe's error. It is getting no traffic. |
| `Init:*` | An init container has not completed | `logs <pod> -c <init-container>`. |

Exit codes worth memorizing: **137** = SIGKILL (OOMKill, or a grace-period timeout). **143** = SIGTERM
(a normal shutdown). **1** = the application failed. **0** with a restart = the process exited cleanly and
Kubernetes restarted it, which usually means the entrypoint is wrong.

## References

| File | Covers |
|---|---|
| `references/pod-failures.md` | Each status in depth: Pending, CrashLoop, OOMKilled, Evicted, stuck Terminating |
| `references/debugging-live.md` | Ephemeral containers, distroless debugging, `exec`, port-forward, node inspection |
| `references/networking-issues.md` | Endpoints, DNS, NetworkPolicy, "connection refused", "no route to host" |

## The three most often broken

**Reading `kubectl logs` on a CrashLoopBackOff.** You get the logs of the container that just started and
has not failed yet — or nothing at all. The evidence is in the container that *died*: `kubectl logs
<pod> --previous`. Without `--previous`, you are looking at the wrong process.
`references/pod-failures.md`.

**Debugging a Service by tcpdumping the network.** Nine times in ten, `kubectl get endpoints <svc>` is
empty — a label selector typo, or every pod failing readiness. It is not a network problem, and it is one
command away. `references/networking-issues.md`.

**Giving up on a distroless container because there is no shell.** `kubectl exec` fails, so someone
rebuilds the image with a shell "temporarily" and it stays forever. `kubectl debug` attaches an
**ephemeral container** — with any tools you like — to the *running* pod, sharing its process namespace and
network. The image stays minimal. `references/debugging-live.md`.

## Verify

```bash
# The whole picture, for one pod:
kubectl describe pod <pod>
kubectl logs <pod> --previous --all-containers
kubectl get events --field-selector involvedObject.name=<pod> --sort-by=.lastTimestamp

# Debug a distroless container without changing the image:
kubectl debug -it <pod> --image=nicolaka/netshoot --target=<container> -- bash

# Is the node the problem?
kubectl describe node <node> | grep -A5 Conditions     # MemoryPressure, DiskPressure
kubectl top node && kubectl top pod -A --sort-by=memory
```

You are done when you can state the cause in a sentence — *the memory limit was 256Mi and the JVM heap
was 512Mi* — rather than describing what you changed until it went away.
