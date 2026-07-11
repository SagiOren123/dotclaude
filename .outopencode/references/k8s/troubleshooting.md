# Troubleshooting (status before logs)

Part of the Kubernetes & Helm deep dive. Siblings: `workloads.md`, `networking.md`, `config-delivery.md`, `security.md`.

**Order of operations, every time** — resolves most incidents before anything clever is needed:

```bash
kubectl get pods -o wide                      # 1. failure class + node
kubectl describe pod <pod>                    # 2. Events at the bottom — read them, they usually state the cause
kubectl logs <pod> --previous                 # 3. logs of the container that DIED, not the one that just restarted
kubectl get events --sort-by=.lastTimestamp   # 4. cluster-wide context around the same time
```

**Status → cause map:**

| Status | Means | Look at |
|---|---|---|
| `Pending` | Scheduler can't place it | Events: insufficient CPU/memory, a taint, an unbound PVC, a spread constraint |
| `ImagePullBackOff`/`ErrImagePull` | Can't fetch the image | Typo'd name/tag, missing `imagePullSecrets`, private registry auth |
| `CrashLoopBackOff` | Starts and exits, repeatedly | `logs --previous` — bad config, failed dependency check, startup crash |
| `OOMKilled` (exit **137**) | Exceeded its memory **limit** | The container's limit, not the node's memory; raise the limit or fix a leak |
| `Error` (exit **1**) | Non-zero exit | `logs --previous` — an application error |
| `Evicted` | Kubelet killed it under node pressure | Node MemoryPressure/DiskPressure; `BestEffort` pods go first |
| `Terminating` (stuck) | Won't die | A finalizer, or the process ignoring SIGTERM |
| `Running` but not `Ready` | Readiness probe failing | `describe pod` for the probe's error — it's getting zero traffic |
| `Init:*` | An init container hasn't completed | `kubectl logs <pod> -c <init-container>` |

Exit codes worth memorizing: **137** = SIGKILL (OOMKill *or* a grace-period timeout — check which via
`describe pod` reason). **143** = SIGTERM, a normal shutdown. **1** = application error. **Exit 0 with a
restart** usually means the entrypoint itself is wrong (process exits cleanly and Kubernetes restarts it
anyway per `restartPolicy`).

**Reading `kubectl logs` without `--previous` on a CrashLoopBackOff** gets you the logs of the container
that just started and hasn't failed yet — or nothing. The evidence lives in the container that died.

**A Service returning connection refused is not automatically a network problem.** Check endpoints first:

```bash
kubectl get endpoints <svc>   # empty? → label-selector typo, or every backing pod is failing readiness
```

Nine times in ten this is the answer, one command away — before reaching for `tcpdump`.

**Debugging a distroless container with no shell:** don't rebuild the image with a shell "temporarily" (it
stays forever). Attach an **ephemeral container** to the live pod instead:

```bash
kubectl debug -it <pod> --image=nicolaka/netshoot --target=<container> -- bash
```

It shares the target's process and network namespace, brings any tool you want, and the shipped image
stays minimal.

**Verify:** `kubectl describe pod`, `kubectl logs --previous --all-containers`, filtered
`kubectl get events --field-selector involvedObject.name=<pod>`, and `kubectl describe node | grep -A5
Conditions` plus `kubectl top node/pod` when the pod itself looks fine and the node is suspect. Done means
you can state the cause in one sentence — "the memory limit was 256Mi and the JVM heap was 512Mi" — not a
list of things you changed until the symptom went away.
