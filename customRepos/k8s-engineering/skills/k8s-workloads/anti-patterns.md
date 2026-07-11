# Anti-patterns: workloads

## No resource requests

```yaml
containers:
  - name: app
    image: myapp:1.4.2
    # no resources at all
```

The pod is QoS class **BestEffort**. The scheduler has no idea what it needs, so it places it anywhere;
and when that node comes under memory pressure, the kubelet evicts **BestEffort pods first** — before it
touches any workload that bothered to declare what it wanted.

Your service dies to protect one that filled in two fields.

## A memory limit above the memory request

```yaml
requests: { memory: 256Mi }
limits:   { memory: 1Gi }
```

This says "schedule me as if I need 256Mi, but let me use 1Gi". The scheduler packs the node on the basis
of the smaller number, the pod grows into the larger one, the node runs out, and something gets OOMKilled
— possibly not even this pod.

Memory is incompressible. Request what you need; set the limit to the same number.

## A liveness probe that checks the database

```yaml
livenessProbe:
  httpGet: { path: /health, port: 8080 }     # /health pings Postgres
```

The database blips for five seconds. Every replica fails liveness. Kubernetes restarts **all of them**.
They come back cold and stampede the recovering database.

You have turned a five-second dependency blip into a full outage, and the restarts make recovery slower.
**Restarting a pod cannot fix a database** — so liveness must have no opinion about one.

## No startup probe on a slow starter

```yaml
livenessProbe:
  httpGet: { path: /health, port: 8080 }
  initialDelaySeconds: 5      # the JVM takes 60s to boot
```

The probe fails, the pod restarts, and it never gets far enough to become healthy: **CrashLoopBackOff on
a perfectly good application.** A `startupProbe` with a generous `failureThreshold` gives it room to boot
and *then* hands over to a tight liveness probe.

## `:latest`

```yaml
image: myapp:latest
```

You cannot say what is running. Two pods of the same Deployment can be running different code (they pulled
at different times). `kubectl rollout undo` rolls back to... `:latest`. And the pod may not re-pull at all,
depending on `imagePullPolicy`.

Pin a version, or a digest.

## A single replica with no PDB

```yaml
replicas: 1
```

Every node drain — an upgrade, an autoscaler scale-down, a spot reclaim — is an outage. These are not rare
events; they are Tuesday.

## A PDB that blocks every drain

```yaml
replicas: 1
---
spec:
  minAvailable: 1        # with one replica: no pod may EVER be evicted
```

The opposite failure. `kubectl drain` now hangs forever, and your cluster upgrade stalls on this one
service. A PDB needs at least two replicas to mean anything.

## Ignoring SIGTERM

```dockerfile
ENTRYPOINT ["sh", "-c", "myapp"]      # the shell is PID 1 and does not forward signals
```

SIGTERM goes to `sh`, which ignores it. The app never hears it, the grace period expires, and it is
SIGKILLed with requests in flight. Every deploy drops connections.

`ENTRYPOINT ["myapp"]`, or `exec myapp` inside the shell.

## No `preStop` sleep

Endpoint removal is eventually consistent; SIGTERM is immediate. The process starts draining while load
balancers are still sending it traffic, and those requests fail. A `preStop` sleep of a few seconds
closes the race.

## Old-style sidecar in a Job

```yaml
spec:
  containers:
    - name: worker
    - name: log-shipper      # never exits
```

The Job waits for **all** containers to exit. The log shipper never does. The Job never completes, and the
CronJob's next run either piles up behind it or is skipped forever.

Native sidecars (`initContainers` with `restartPolicy: Always`) exit when the main containers do.

## `CronJob` with the default concurrency policy

```yaml
spec:
  schedule: "*/5 * * * *"
  # concurrencyPolicy: Allow  (the default)
```

The job starts taking six minutes. Now two run at once. Then three. Each one hammers the same database,
which makes each one slower, which piles up more. `concurrencyPolicy: Forbid`.

## A Job with no `activeDeadlineSeconds`

A hung job runs forever, holding its resources, and the CronJob's `Forbid` policy means nothing else ever
runs either.

## A StatefulSet for a stateless app

Because it "feels more important". You now have ordered, one-at-a-time rollouts (slow), stable names you
do not use, and PVCs that survive deletion and quietly cost money forever. It is a Deployment.
