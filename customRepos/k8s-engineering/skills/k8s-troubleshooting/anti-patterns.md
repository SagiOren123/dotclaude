# Anti-patterns: troubleshooting

## `kubectl logs` on a CrashLoopBackOff

```bash
kubectl logs api-7d9f-x2k4
# (empty, or the first three lines of a container that has not failed yet)
```

The container you are looking at just started. The one that *failed* is gone, and its logs are the whole
story.

```bash
kubectl logs api-7d9f-x2k4 --previous
```

Forgetting `--previous` is the single most common wasted twenty minutes in Kubernetes.

## Going straight to the logs

The status and the events name the failure class in one word, and half the time they name the cause
outright — *insufficient memory*, *failed to pull image*, *readiness probe failed: connection refused*.

`kubectl describe pod` first. The Events at the bottom are the answer more often than the logs are.

## Debugging a Service with `tcpdump`

Before you capture a single packet:

```bash
kubectl get endpoints <svc>
```

Empty? It is a label typo or a failing readiness probe. Not a network problem. Not a CNI problem. One
command.

## Rebuilding a distroless image with a shell "temporarily"

```dockerfile
FROM gcr.io/distroless/java21
# ...becomes...
FROM eclipse-temurin:21-jdk        # "just so I can exec in and look"
```

It ships. It stays. You have handed every future attacker the shell, `curl`, and package manager that the
distroless image existed to deny them — permanently, to save yourself one command:

```bash
kubectl debug -it <pod> --image=nicolaka/netshoot --target=app -- bash
```

## Raising the memory limit on an OOMKill without asking why

```yaml
limits:
  memory: 512Mi     # was 256Mi. It OOMKilled, so we doubled it.
```

If the application is leaking, you have not fixed anything — you have bought a few hours, and the OOMKill
will return at 4am instead of during the working day.

There are two explanations for an OOMKill and you must decide which: the limit was genuinely too low, or
the app leaks. A memory profile answers it; doubling the number does not.

## `kubectl delete pod` as a fix

It restarts the pod, the symptom goes away, and you have destroyed the evidence: the dead container's
logs, its exit code, its last state. The cause is untouched and will recur.

If you must restart, capture first:

```bash
kubectl logs <pod> --previous > /tmp/evidence.log
kubectl describe pod <pod> > /tmp/evidence.txt
```

## Removing a finalizer to force a delete

```bash
kubectl patch pod <pod> -p '{"metadata":{"finalizers":null}}'
```

It works, and it **skips whatever cleanup that finalizer existed to perform** — detaching a volume,
deregistering from a load balancer, deleting a cloud resource. For an orphaned finalizer from an
uninstalled controller, this is correct. Otherwise it is how you leak infrastructure, or lose data.

Find out what registered it first.

## Blaming the network when the app binds to localhost

"Connection refused" from another pod, while the process is definitely running and listening.

It is listening on `127.0.0.1`. That is reachable only from inside its own container. Bind `0.0.0.0`.

## Ignoring the refused/timeout distinction

- **Refused** — you reached it; nothing was listening. The port is wrong, or the app binds localhost.
- **Timed out** — you never reached it. A NetworkPolicy is dropping the packets.

These send you to completely different places. Treating them as "the network is broken" wastes the one
free clue you were given.

## Adding a NetworkPolicy and being surprised that everything breaks

A namespace with no policy allows everything. The moment **any** policy selects a pod, everything not
explicitly allowed for that direction is denied. So the first policy you add is the one that breaks
traffic that was working — most memorably DNS, when the egress deny lands with no rule for CoreDNS.

## Debugging without checking node conditions

```bash
kubectl describe node <node> | grep -A5 Conditions
```

`MemoryPressure` or `DiskPressure` on the node explains evictions, mysterious kills, and pods that will not
schedule — and none of it is your application's fault. Check the node before you profile the app.
