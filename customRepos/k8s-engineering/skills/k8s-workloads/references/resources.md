# Resources and QoS

## Requests and limits are two different things

- **`requests`** — what the **scheduler** reserves. It is the promise: this pod gets at least this much,
  and the scheduler will not place it on a node that cannot provide it.
- **`limits`** — what the **kernel** enforces at runtime. The ceiling.

The scheduler only ever looks at requests. The kernel only ever enforces limits. Conflating them is the
root of most resource bugs.

```yaml
resources:
  requests:
    cpu: 100m           # 0.1 of a core
    memory: 256Mi
  limits:
    cpu: 500m
    memory: 256Mi       # equal to the request — see below
```

## Memory and CPU behave completely differently

This is the fact that makes the rules make sense:

| | CPU | Memory |
|---|---|---|
| Nature | **Compressible** — can be taken away gradually | **Incompressible** — cannot be reclaimed from a running process |
| Over the limit | The process is **throttled** (it runs slower) | The process is **OOMKilled** (it dies, instantly, no warning) |
| Consequence | Latency | A restart, mid-request |

Therefore:

**Always set a memory limit, and set it equal to the memory request.** A memory limit above the request
gets you QoS class `Burstable`, meaning the pod may use more than it reserved — and then be OOMKilled
when the node runs short. Equal request and limit is predictable: the pod gets exactly what it asked for,
and dies only if *it* leaks, not because a neighbour did.

**Consider omitting the CPU limit.** This is the one that surprises people. A CPU limit throttles even
when the node has idle cores — so a service with a 500m limit is capped at 500m on an empty 64-core node,
adding latency for no benefit. The *request* already guarantees the floor and the scheduler already
prevents overcommit. Setting a request and no limit lets the workload use spare capacity and still be
guaranteed its share under contention.

The counter-argument is noisy neighbours and predictability, and it is legitimate — a CPU limit makes
performance reproducible across environments. Decide deliberately; do not copy a limit in because it
looked symmetrical.

## QoS classes

Kubernetes assigns one automatically, and it decides **who gets evicted first** when a node runs out of
memory:

| Class | When | Eviction order |
|---|---|---|
| **Guaranteed** | requests == limits, for **both** CPU and memory, on **every** container | Last. |
| **Burstable** | Some request is set, but it does not equal the limit | Middle. |
| **BestEffort** | **No requests or limits at all** | **First. Always.** |

A pod with no resources is not "flexible" — it is the first thing the kubelet kills. Under node memory
pressure, the kubelet evicts BestEffort pods before it touches anything else.

Aim for **Guaranteed** for anything that matters, **Burstable** for workloads that genuinely benefit from
bursting and can tolerate eviction.

## OOMKilled

```bash
kubectl describe pod <pod> | grep -A3 "Last State"
#   Last State:  Terminated
#     Reason:    OOMKilled
#     Exit Code: 137          # 128 + 9 (SIGKILL)
```

Exit code **137** is the signature. The container exceeded its memory limit and the kernel killed it —
there is no graceful shutdown, no log line, no stack trace.

Note that it is the *container*'s limit that matters, not the node's memory. A pod can OOMKill on a node
with 100GB free.

For a JVM or any runtime with its own heap, the limit must exceed the heap *plus* the non-heap overhead
(metaspace, thread stacks, direct buffers, the GC itself). A container limit of 512Mi with `-Xmx512m` is
guaranteed to OOMKill. Modern JVMs read the cgroup limit and size the heap themselves
(`-XX:MaxRAMPercentage=75`) — use that rather than a hardcoded `-Xmx`.

## CPU throttling

```bash
# The metric to look at:
container_cpu_cfs_throttled_periods_total / container_cpu_cfs_periods_total
```

If that ratio is meaningfully above zero, the container is hitting its CPU limit — and the symptom is
latency, not an error. It is invisible unless you look for it, and it is the cause of a great many "the
service is randomly slow" investigations.

## In-place pod resize

Since 1.35, CPU and memory requests and limits can be changed **without restarting the pod** — the
kubelet updates the cgroups live.

```yaml
spec:
  containers:
    - name: app
      resizePolicy:
        - resourceName: cpu
          restartPolicy: NotRequired
        - resourceName: memory
          restartPolicy: RestartContainer   # memory often needs a restart to shrink safely
```

This is what makes vertical autoscaling non-disruptive. Before it, a VPA change meant evicting and
recreating the pod.

## Where the numbers come from

Do not guess, and do not copy them from another service:

```bash
kubectl top pods                      # current usage
```

Set requests near the **p50–p90 of real usage**, and the memory limit at the observed peak plus headroom.
Then watch: a request far above actual usage wastes cluster capacity (and money) on a reservation nobody
uses; a request far below it means the scheduler overcommits the node and something gets evicted.

Use a VPA in recommendation mode to get real numbers before you commit.

## LimitRange and ResourceQuota

Defence in depth at the namespace, so a pod with no resources cannot be admitted in the first place:

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: defaults
spec:
  limits:
    - type: Container
      default:                 # applied as the LIMIT if the pod omits it
        cpu: 500m
        memory: 512Mi
      defaultRequest:          # applied as the REQUEST if the pod omits it
        cpu: 100m
        memory: 128Mi
```

A `ResourceQuota` on the namespace then caps the total, which is what stops one team's runaway
deployment from consuming the cluster.
