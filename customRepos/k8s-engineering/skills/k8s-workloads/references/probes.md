# Probes

## Three probes, three different questions

They are not variations on "is it healthy". They have different failure actions, and pointing them at the
same endpoint is a classic outage.

| Probe | Question | On failure |
|---|---|---|
| **startup** | Has it finished booting? | Keeps restarting until it passes; **disables the other two** while it runs |
| **readiness** | Should it receive traffic *right now*? | **Removed from the Service endpoints.** Not restarted. |
| **liveness** | Is this process wedged beyond recovery? | **The container is restarted.** |

```yaml
startupProbe:
  httpGet: { path: /health/live, port: 8080 }
  failureThreshold: 30
  periodSeconds: 5              # allows 150s to boot, then hands over to the others

readinessProbe:
  httpGet: { path: /health/ready, port: 8080 }
  periodSeconds: 5
  failureThreshold: 3

livenessProbe:
  httpGet: { path: /health/live, port: 8080 }
  periodSeconds: 10
  failureThreshold: 3
```

## The cascading-restart outage

The most damaging mistake in this file:

```yaml
livenessProbe:
  httpGet: { path: /health, port: 8080 }    # and /health checks the database
```

The database has a five-second blip. Every replica's `/health` returns 500. Every liveness probe fails.
Kubernetes restarts **every pod, simultaneously**. They all come back cold, all hammer the recovering
database at once, and fail again. A five-second dependency blip is now a self-inflicted outage that
outlasts it by many minutes.

The rule:

- **Liveness** checks **only this process**: can it serve a trivial request? Is the event loop alive? It
  must **never** touch a database, a cache, or another service. Restarting the pod cannot fix a database,
  so a liveness probe must not have an opinion about one.
- **Readiness** *may* check dependencies — because failing readiness only removes this pod from
  load-balancing, which is the correct response to "I cannot serve requests right now". It recovers by
  itself when the dependency does.

```
/health/live   -> 200, always, unless the process is genuinely broken
/health/ready  -> checks the DB connection pool, required caches, warm-up state
```

## `startupProbe` exists to let liveness be aggressive

Without it you face a bad trade: a slow-starting app (a JVM, a large cache warm-up) needs a long liveness
`initialDelaySeconds` — but a long delay means a *wedged* pod takes that long to be noticed and restarted,
forever.

`startupProbe` resolves it. While it is running, liveness and readiness are suspended. Once it passes, it
never runs again, and liveness can be as tight as you like.

Give it a generous budget: `failureThreshold × periodSeconds` is the total time the app may take to boot.
30 × 5s = 150 seconds. Being wrong here is a CrashLoopBackOff on a perfectly healthy app.

## Timing

```yaml
periodSeconds: 10        # how often
timeoutSeconds: 1        # how long to wait for a response — the default is 1s, and it is often too tight
failureThreshold: 3      # consecutive failures before acting
successThreshold: 1      # consecutive successes to recover (must be 1 for liveness/startup)
```

Time to detection = `periodSeconds × failureThreshold`. Above, 30 seconds for liveness.

- `timeoutSeconds: 1` is the **default**, and a health endpoint that occasionally takes 1.1 seconds under
  load will flap. If your probe touches anything, raise it.
- Do not make liveness `failureThreshold: 1`. One slow response should not restart a working pod.
- Probes are checked by the **kubelet on the node**, not through the Service. They do not traverse your
  network policy, and `localhost` is the container.

## Probe types

```yaml
httpGet:   { path: /health, port: 8080, httpHeaders: [{name: Host, value: probe}] }
tcpSocket: { port: 5432 }             # the port accepts a connection. Weak: says nothing about the app.
exec:      { command: ["sh", "-c", "pg_isready -U postgres"] }   # forks a process, every period
grpc:      { port: 9000 }             # native gRPC health checking protocol
```

Prefer `httpGet`. `exec` forks a process on every single probe of every pod — on a busy node that is real
overhead, and a heavy exec probe has been known to be the thing pushing a node over.

An HTTP probe counts any 2xx/3xx as success.

## The readiness probe is also your rollout gate

A Deployment does not proceed to the next pod until the current one is **Ready**. So the readiness probe
is what makes a rolling update safe — with no readiness probe, Kubernetes assumes a pod is ready the
instant the container starts, and cheerfully rolls a broken version across every replica while sending it
traffic.

This is also why readiness must go false during shutdown — see `lifecycle.md`.
