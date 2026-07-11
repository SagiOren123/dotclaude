# Checklist: k8s

Run-before-done checklists for the Kubernetes & Helm deep dive. Siblings: `workloads.md`,
`networking.md`, `config-delivery.md`, `security.md`, `troubleshooting.md`. Each section below is the
run-before-shipping list for that topic; work down it before applying anything that matters.

## Workloads

Run before applying to anything that matters.

### Resources

- [ ] Every container sets `resources.requests` (no pod is BestEffort)
- [ ] Every container sets a memory limit, **equal to** the memory request
- [ ] The CPU limit is a deliberate choice (a request with no CPU limit is often correct)
- [ ] The numbers come from observed usage (`kubectl top`, a VPA recommendation), not from another service's manifest
- [ ] A JVM/runtime sizes its heap from the cgroup limit (`MaxRAMPercentage`), not a hardcoded `-Xmx`
- [ ] The namespace has a `LimitRange` so an unspecified pod cannot be admitted, and a `ResourceQuota` capping the total

### Probes

- [ ] All three probes exist: startup, readiness, liveness
- [ ] The liveness probe checks **only this process** — no database, no cache, no downstream service
- [ ] The readiness probe *may* check dependencies, and going unready removes the pod from load balancing
- [ ] `startupProbe.failureThreshold × periodSeconds` comfortably exceeds the worst-case boot time
- [ ] `timeoutSeconds` is not the 1s default if the probe does any real work
- [ ] Probes are `httpGet` or `grpc` rather than a per-period `exec` fork

### Lifecycle

- [ ] The process handles SIGTERM: fails readiness, drains in-flight work, exits 0
- [ ] The container's PID 1 receives signals (`exec`, not a bare `sh -c`)
- [ ] A `preStop` sleep covers the endpoint-removal propagation delay
- [ ] `terminationGracePeriodSeconds` exceeds the longest legitimate request

### Availability

- [ ] At least 2 replicas for anything that must stay up
- [ ] A `PodDisruptionBudget` exists — and it does not make the workload undrainable (needs ≥2 replicas)
- [ ] `topologySpreadConstraints` spread replicas across nodes, and ideally zones
- [ ] `maxUnavailable: 0` / `maxSurge: 1` on anything where a capacity dip matters
- [ ] `progressDeadlineSeconds` is set so a stalled rollout fails rather than hanging CI
- [ ] `kubectl drain --dry-run=server` on a node running this workload does not take the service down

### Images

- [ ] No `:latest` — a version tag or a digest
- [ ] Sidecars are `initContainers` with `restartPolicy: Always`, not extra `containers`

### Jobs

- [ ] `activeDeadlineSeconds` (a hung job cannot run forever)
- [ ] `ttlSecondsAfterFinished` (finished pods are cleaned up)
- [ ] `backoffLimit` set deliberately
- [ ] `concurrencyPolicy: Forbid` on any CronJob touching shared state

## Networking

Run before exposing anything, and before trusting any segmentation.

### Traffic

- [ ] Nothing runs on `ingress-nginx` (archived March 2026 — no security patches)
- [ ] New routing is Gateway API, not Ingress
- [ ] There is **one** Gateway/entry point, not a `LoadBalancer` Service per app
- [ ] `Gateway.allowedRoutes` restricts which namespaces may attach routes
- [ ] TLS certificates are issued and rotated by cert-manager, not managed by hand
- [ ] No custom nginx snippets remain unaccounted for in a migration

### Services

- [ ] Every Service type is a deliberate choice (`ClusterIP` unless there is a reason)
- [ ] `kubectl get endpoints` is non-empty for every Service that should be serving
- [ ] gRPC/HTTP2 services use a headless Service with client-side load balancing, or a proxy that rebalances
- [ ] Hot-path DNS lookups use the fully qualified name with a trailing dot
- [ ] `externalTrafficPolicy: Local` wherever the real client IP is needed

### NetworkPolicy

- [ ] The CNI actually **enforces** NetworkPolicy (verified with a connection that must fail)
- [ ] **Every** namespace has a `default-deny-all` for both Ingress and Egress
- [ ] Every default-deny egress is paired with an allow-DNS rule on UDP **and** TCP 53
- [ ] Egress rules deny the cloud metadata endpoint (`169.254.169.254/32`)
- [ ] `namespaceSelector` + `podSelector` combinations are in the same list item where AND was intended
- [ ] Each allow rule names a port — not just a destination
- [ ] The policies have been tested: a connection that should be denied times out, and one that should be allowed succeeds

## Config delivery

Run before shipping a change to a cluster.

### Source of truth

- [ ] Every manifest is in git; a controller (Argo CD / Flux) applies it
- [ ] `selfHeal` and `prune` are on, so drift and orphans cannot accumulate
- [ ] `kubectl diff -k overlays/<env>` is empty — the cluster matches git
- [ ] Nobody has run `kubectl edit` (and any break-glass change was put into git immediately afterwards)
- [ ] CI has no cluster credentials — it builds an image and opens a PR

### Artifacts

- [ ] The image is pinned by **digest**, not a tag
- [ ] The digest deployed to production is the identical digest that passed staging (built once, promoted)
- [ ] No environment rebuilds the image

### Config

- [ ] A ConfigMap change produces a rollout (a hashed `configMapGenerator` name, or a Helm checksum annotation)
- [ ] Anything mounted with `subPath` is understood to be frozen at pod start
- [ ] Generated ConfigMaps are `immutable: true`
- [ ] No secret value is in a ConfigMap or a `values.yaml`
- [ ] The application validates its config at startup and fails fast on a bad value

### Structure

- [ ] `base/` plus overlays — no per-environment copy of the manifests
- [ ] Overlays patch only what genuinely differs
- [ ] Nothing is templated with `sed` or `envsubst`
- [ ] Kustomize for our own apps; Helm for third-party software
- [ ] `kubectl kustomize` / `helm template` output has been rendered and **read** before applying
- [ ] `helm upgrade` uses `--atomic` so a failure rolls back

### Before applying

- [ ] `kubectl apply --dry-run=server` passes (including admission)
- [ ] The rollout is watched (`kubectl rollout status`) and the deploy fails CI if it stalls

## Security

Run before applying anything to a cluster that matters.

### Admission

- [ ] Every application namespace is labelled `pod-security.kubernetes.io/enforce: restricted`
- [ ] `audit` and `warn` are set too, so violations are visible before they are rejected
- [ ] No `PodSecurityPolicy` remains in the repo (removed in 1.25 — it enforces nothing)
- [ ] A policy controller (Kyverno/Gatekeeper) enforces what PSA cannot: image registries, signatures, required labels

### Pod hardening

- [ ] `runAsNonRoot: true` and an explicit non-zero `runAsUser`
- [ ] `readOnlyRootFilesystem: true` (with `emptyDir` mounts for the paths that genuinely need writes)
- [ ] `capabilities.drop: ["ALL"]`, with additions only where proven necessary
- [ ] `allowPrivilegeEscalation: false`
- [ ] `seccompProfile.type: RuntimeDefault`
- [ ] No `privileged: true` on any application container
- [ ] No `hostNetwork`, `hostPID`, `hostIPC`, or `hostPath`
- [ ] The image's Dockerfile also sets a non-root `USER`

### RBAC

- [ ] Every workload has its own ServiceAccount — nothing is bound to `default`
- [ ] `automountServiceAccountToken: false` on every pod that does not call the Kubernetes API
- [ ] No ServiceAccount is bound to `cluster-admin`
- [ ] No rule uses `*` for verbs, resources, or apiGroups
- [ ] Nothing has `list` on secrets (it returns their values)
- [ ] `create` on pods/deployments/jobs is granted only where genuinely needed (it is a latent grant of every permission in the namespace)
- [ ] `kubectl auth can-i --list --as=<sa>` has been run, and the output is what you intended
- [ ] Human access is via OIDC groups, not long-lived certs or tokens

### Secrets

- [ ] No secret value has ever been committed to git (rotate anything that has)
- [ ] Secrets come from an external store (External Secrets) or are sealed/encrypted
- [ ] Secrets are mounted as files with mode `0400`, not injected as environment variables
- [ ] Encryption at rest is enabled for etcd (check your managed provider's default)

### Images

- [ ] Pinned by digest, never `:latest`
- [ ] Minimal base (distroless or equivalent)
- [ ] Images are signed at build and the signature is verified at admission
- [ ] Images are scanned, and the findings are triaged rather than ignored

## Troubleshooting

Work down this list. Most incidents end in the first section.

### Before anything else

- [ ] `kubectl get pods -o wide` — what is the failure class, and on which node?
- [ ] `kubectl describe pod <pod>` — **read the Events at the bottom**
- [ ] `kubectl logs <pod> --previous` — the container that *died*, not the one that just started
- [ ] `kubectl get events --sort-by=.lastTimestamp` — what else happened around the same time?
- [ ] The exit code has been read: 137 = OOMKill/SIGKILL, 143 = SIGTERM, 1 = the app failed, 0 = it exited cleanly

### By status

- [ ] `Pending` → the Events name the reason (insufficient requests, a taint, an unbound PVC, a spread constraint)
- [ ] `Pending` → compared against **allocatable**, not capacity
- [ ] `ImagePullBackOff` → the name, the tag, `imagePullSecrets`, and egress to the registry
- [ ] `CrashLoopBackOff` → `--previous` logs; and ruled out a liveness probe with no startup probe
- [ ] `OOMKilled` → decided **which**: the limit was too low, or the app leaks (do not just raise it)
- [ ] `Evicted` → node conditions checked; the pod probably had no resource requests
- [ ] Stuck `Terminating` → a finalizer, or a process ignoring SIGTERM
- [ ] `Running` but not `Ready` → the readiness probe's error, in `describe`

### Networking

- [ ] `kubectl get endpoints <svc>` — **empty means a label typo or a failing readiness probe**, not a network fault
- [ ] Refused vs timed out distinguished (refused = nothing listening; timed out = a policy is dropping it)
- [ ] The app binds `0.0.0.0`, not `127.0.0.1`
- [ ] DNS tested (`nslookup kubernetes.default`) — and a default-deny egress policy ruled out as the cause
- [ ] `port-forward` used to bisect: does the pod work? does the Service work?
- [ ] Gateway/HTTPRoute status conditions checked (an unresolved `parentRef` is silently inert)

### Live debugging

- [ ] Distroless containers debugged with `kubectl debug` (an ephemeral container) — **the image was not rebuilt with a shell**
- [ ] A pod that will not start debugged with `kubectl debug --copy-to` and a replaced command
- [ ] Node-level problems checked: `describe node`, `MemoryPressure`, `DiskPressure`, `kubectl top`

### Hygiene

- [ ] Evidence captured (`logs --previous`, `describe`) **before** deleting or restarting anything
- [ ] Any finalizer removed by hand was understood first
- [ ] The cause can be stated in one sentence — not "I changed things until it worked"
- [ ] The fix went into git, not just into the cluster
