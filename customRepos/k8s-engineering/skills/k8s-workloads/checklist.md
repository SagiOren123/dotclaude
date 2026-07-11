# Checklist: workloads

Run before applying to anything that matters.

## Resources

- [ ] Every container sets `resources.requests` (no pod is BestEffort)
- [ ] Every container sets a memory limit, **equal to** the memory request
- [ ] The CPU limit is a deliberate choice (a request with no CPU limit is often correct)
- [ ] The numbers come from observed usage (`kubectl top`, a VPA recommendation), not from another service's manifest
- [ ] A JVM/runtime sizes its heap from the cgroup limit (`MaxRAMPercentage`), not a hardcoded `-Xmx`
- [ ] The namespace has a `LimitRange` so an unspecified pod cannot be admitted, and a `ResourceQuota` capping the total

## Probes

- [ ] All three probes exist: startup, readiness, liveness
- [ ] The liveness probe checks **only this process** — no database, no cache, no downstream service
- [ ] The readiness probe *may* check dependencies, and going unready removes the pod from load balancing
- [ ] `startupProbe.failureThreshold × periodSeconds` comfortably exceeds the worst-case boot time
- [ ] `timeoutSeconds` is not the 1s default if the probe does any real work
- [ ] Probes are `httpGet` or `grpc` rather than a per-period `exec` fork

## Lifecycle

- [ ] The process handles SIGTERM: fails readiness, drains in-flight work, exits 0
- [ ] The container's PID 1 receives signals (`exec`, not a bare `sh -c`)
- [ ] A `preStop` sleep covers the endpoint-removal propagation delay
- [ ] `terminationGracePeriodSeconds` exceeds the longest legitimate request

## Availability

- [ ] At least 2 replicas for anything that must stay up
- [ ] A `PodDisruptionBudget` exists — and it does not make the workload undrainable (needs ≥2 replicas)
- [ ] `topologySpreadConstraints` spread replicas across nodes, and ideally zones
- [ ] `maxUnavailable: 0` / `maxSurge: 1` on anything where a capacity dip matters
- [ ] `progressDeadlineSeconds` is set so a stalled rollout fails rather than hanging CI
- [ ] `kubectl drain --dry-run=server` on a node running this workload does not take the service down

## Images

- [ ] No `:latest` — a version tag or a digest
- [ ] Sidecars are `initContainers` with `restartPolicy: Always`, not extra `containers`

## Jobs

- [ ] `activeDeadlineSeconds` (a hung job cannot run forever)
- [ ] `ttlSecondsAfterFinished` (finished pods are cleaned up)
- [ ] `backoffLimit` set deliberately
- [ ] `concurrencyPolicy: Forbid` on any CronJob touching shared state
