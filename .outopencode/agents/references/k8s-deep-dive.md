# Kubernetes & Helm — deep dive

Baseline: Kubernetes 1.36. Read this on demand for the detail beyond the standing rules — it does not
replace `kubectl get pod` before `kubectl logs`, it fills in the "why" and the edge cases.

## 1. Workloads (Deployments, StatefulSets, Jobs, probes, rollouts)

**Requests vs limits.** Requests are what the scheduler places on; limits are what the kernel enforces.
No requests → `BestEffort` QoS → first pod evicted under node memory pressure, placed anywhere. Set
**memory limit = memory request** — memory is incompressible, so exceeding the limit is an instant
OOMKilled (exit 137), never throttling. Leave CPU limits off more often than not: CPU is compressible, a
limit only throttles, and throttling a bursty workload for no safety benefit is a common self-inflicted
latency bug. Target QoS class `Guaranteed` (requests == limits on both dimensions) for anything critical,
`Burstable` otherwise; never ship `BestEffort`.

**Three probes, three different questions** — pointing them all at one endpoint turns a dependency blip
into a cluster-wide restart storm:

| Probe | Question | Failure action |
|---|---|---|
| `startupProbe` | Has it finished booting? | Kills the container if it never passes — protects slow JVM/Python starts without weakening liveness |
| `readinessProbe` | Should it get traffic right now? | Pulled from Service endpoints only — the correct place to check a DB/cache dependency |
| `livenessProbe` | Is *this process* wedged? | Restarts the container — must **never** check a downstream dependency |

```yaml
startupProbe:  { httpGet: {path: /health, port: 8080}, failureThreshold: 30, periodSeconds: 5 }   # 150s budget
livenessProbe: { httpGet: {path: /health, port: 8080}, periodSeconds: 30, failureThreshold: 3 }    # process only
readinessProbe:{ httpGet: {path: /ready,  port: 8080}, periodSeconds: 10, failureThreshold: 2 }    # checks deps
```

A liveness probe hitting `/health` that itself checks the database: DB blips → every replica fails
liveness → all restart simultaneously → they boot, hit the same struggling DB, fail again. Liveness checks
the process; readiness checks the world.

**Graceful shutdown.** Kubernetes sends `SIGTERM`, waits `terminationGracePeriodSeconds`, then `SIGKILL`
(exit 137 again — same exit code as OOMKill, different cause). A process that ignores SIGTERM dies
mid-request. Use `preStop` to drain in-flight connections before the process exits, and set
`terminationGracePeriodSeconds` above your slowest expected drain.

**Native sidecars (GA since 1.33).** A sidecar is an `initContainer` with `restartPolicy: Always`, not a
second entry under `containers`:

```yaml
initContainers:
  - name: log-shipper
    image: fluent-bit:3.1.9
    restartPolicy: Always     # this line is what makes it a sidecar
containers:
  - name: app
```

This fixes both historical sidecar bugs: it starts *before* the main container (a proxy is ready before
the app's first call) and it does **not** block a Job from completing — the pod finishes when the main
containers exit and the sidecar is torn down with it. An old-style sidecar-as-container runs a Job forever.

**Rollouts and disruption.** `RollingUpdate` with `maxUnavailable: 0, maxSurge: 1` never drops capacity
during a deploy. A **PodDisruptionBudget** (`minAvailable` or `maxUnavailable`) is what stands between a
routine node drain/autoscaler scale-down/spot reclaim and an outage — one replica plus no PDB means a
drain takes you to zero. `minAvailable: 0` is a PDB that does nothing; don't ship it.

**HPA** requires `resources.requests` on every container — it scales on `current / request`, so no
request means no signal to scale on:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
spec:
  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: my-app}
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource: {name: cpu, target: {type: Utilization, averageUtilization: 70}}
```

**Jobs/CronJobs:** `restartPolicy: OnFailure` or `Never` — never `Always` (infinite restart loop).
`backoffLimit` caps retries; `ttlSecondsAfterFinished` auto-cleans; CronJob needs `concurrencyPolicy:
Forbid` unless overlap is genuinely safe.

**Verify:** `kubectl apply --dry-run=server`, check every pod's `status.qosClass`, `kubectl rollout status
--timeout=5m`, and `kubectl drain <node> --dry-run=server` before trusting a drain won't take you down.

---

## 2. Networking (Services, Gateway API, NetworkPolicy)

**Ingress is frozen, not just legacy.** No new capability will ever land in the Ingress API — header
matching, weighted traffic splits, and everything since lives only in Gateway API. **`ingress-nginx` is
retired: archived and read-only as of March 2026** — no releases, no bug fixes, and critically **no
patches for newly discovered CVEs**, while it sits in the TLS-terminating Layer 7 path for roughly half of
all clusters. This is a security migration, not a backlog item. Options, in preference order:

1. **Gateway API** (Envoy Gateway, Istio, Cilium, kgateway, or a cloud-managed implementation) — the
   standard, and the migration you'd eventually make anyway.
2. A **maintained Ingress controller** (Traefik, HAProxy, commercial NGINX) — buys time if you must move
   *now* and can't re-model routing yet; does not remove the eventual migration.

Gateway API's role split: a platform team owns the `Gateway` (listeners, TLS, the shared entry point); app
teams own `HTTPRoute` (host/path rules, header matching, traffic splitting) and attach it to the Gateway —
decoupling infra ownership from routing ownership in a way Ingress never could:

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: {name: api}
spec:
  parentRefs: [{name: shared-gateway}]
  rules:
    - matches: [{path: {value: /api}}]
      backendRefs:
        - {name: api-v1, port: 80, weight: 90}
        - {name: api-v2, port: 80, weight: 10}   # canary, natively typed — no controller-specific annotation
```

**Services, chosen on purpose.** `ClusterIP` for anything internal. One shared Gateway (or one Ingress
controller) fronts everything external — a `LoadBalancer` Service *per app* provisions a real cloud LB
with its own IP and its own monthly bill, and none of them share TLS termination or routing rules.
Headless Services (`clusterIP: None`) return pod IPs directly from DNS — needed for StatefulSet peer
discovery, not for anything that wants load-balancing.

**NetworkPolicy: deny-by-default, every namespace.** The Kubernetes default is a **flat, fully open
network** — every pod can reach every other pod, across every namespace. One compromised container (SSRF,
a vulnerable dependency) can then reach your database, internal APIs, and the cloud metadata endpoint
unimpeded. A default-deny policy per namespace is arguably the single highest-value security change most
clusters can make:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: default-deny-all}
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
```

**The DNS gotcha:** the moment you add a default-deny **egress** policy, everything looks like it broke —
because pods can no longer reach CoreDNS, so *nothing* resolves. It reads like a total network outage.
Every default-deny egress policy must explicitly allow UDP/TCP 53 to `kube-system`:

```yaml
egress:
  - to: [{namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: kube-system}}}]
    ports: [{protocol: UDP, port: 53}, {protocol: TCP, port: 53}]
```

**Verify:** confirm nothing is still on the retired ingress-nginx class; diff namespaces with no
NetworkPolicy against all namespaces (`comm -23`); prove a denied policy actually times out a cross-
namespace `curl`; prove DNS still resolves under a default-deny egress policy before calling it done.

---

## 3. Config delivery — Helm, Kustomize, GitOps (extra depth: this is Helm's home turf)

**The model: git is desired state, a controller reconciles reality toward it.** Nothing pushes to the
cluster — no CI job holds cluster credentials, no engineer runs `kubectl apply` from a laptop. Argo CD or
Flux *pulls* from git. This buys reviewable cluster state (it's a PR), automatic drift correction,
`git revert` as the rollback mechanism, and a shrunk blast radius if CI is ever compromised.

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
spec:
  source: {repoURL: https://github.com/org/manifests, targetRevision: main, path: overlays/production}
  destination: {server: https://kubernetes.default.svc, namespace: production}
  syncPolicy:
    automated: {prune: true, selfHeal: true}   # selfHeal is what makes drift impossible
```

**`kubectl edit` in production is not a fix, it's a countdown.** With `selfHeal: true` the controller
reverts it within minutes — the 3am hotfix vanishes, the incident resumes, and nobody knows why, because
the change was never in git: not reviewed, not audited, not reproducible. Break-glass is legitimate; the
rule is what happens next — put it in git *immediately* or the cluster and repo have permanently diverged.

**Kustomize vs Helm — pick by job, not preference:**

| | Kustomize | Helm |
|---|---|---|
| Mechanism | Patches plain, valid YAML | Renders Go templates — not YAML until rendered |
| Best at | Your own apps, across environments you own | **Distributing** software to other people |
| Reviewability | The base *is* an applyable manifest | The template is not; a `nindent` bug is invisible until render |
| Versioning | Git | A packaged, versioned chart |

Rule of thumb: **Kustomize for what you own, Helm for what you distribute or consume from strangers.**
Using Helm to express "production has 6 replicas" for your own three-environment app usually means
inventing a templating language for a job Kustomize does with a two-line patch. Using Kustomize to ship
software to third parties leaves them no `values.yaml` knob interface.

```yaml
# base/kustomization.yaml — the base is real, applyable YAML
resources: [deployment.yaml, service.yaml]
```
```yaml
# overlays/production/kustomization.yaml
namespace: production
resources: [../../base]
patches: [{path: replicas.yaml, target: {kind: Deployment, name: api}}]
images: [{name: myapp, digest: sha256:5b3e...c19a}]   # the promoted artifact, not a tag
configMapGenerator: [{name: app-config, literals: [LOG_LEVEL=warn]}]   # generates a hash suffix — see below
```

**Helm workflow that avoids the string-templating trap:**

```bash
helm template myapp ./chart -f values-prod.yaml     # ALWAYS render and read before installing
helm lint ./chart
helm diff upgrade myapp ./chart -f values-prod.yaml  # helm-diff plugin — essential, not optional
helm upgrade --install myapp ./chart -f values-prod.yaml --atomic --timeout 5m
```

`--atomic` auto-rolls-back a failed upgrade; without it a failed upgrade leaves a half-applied release.
Never put secret values in `values.yaml` — it's a file in git (see §4). Never template your own manifests
with `sed`/`envsubst`/shell — it works until a stray `$` in a password corrupts a manifest you then apply.

**They compose well:** use Helm to consume third-party charts, Kustomize to patch the rendered output for
your environment, so you never fork a chart just to add a label or a resource limit:

```yaml
helmCharts:
  - {name: cert-manager, repo: https://charts.jetstack.io, version: v1.16.2, valuesFile: values.yaml}
patches: [{path: add-resources.yaml}]
```

**The ConfigMap trap** — this surprises everyone exactly once. Env vars are read **once, at process
start**:

```yaml
envFrom:
  - configMapRef: {name: app-config}   # edit this ConfigMap... and nothing happens
```

Updating the ConfigMap does not restart the pod; the running process keeps stale values indefinitely,
until an unrelated restart picks up the new config hours or days later with no correlation to the "deploy"
that supposedly shipped it. Two real fixes: **hash the config into the pod template** (Kustomize's
`configMapGenerator` appends a content hash to the name, so a config change changes the Deployment's pod
spec and triggers a rollout — the clean fix), or **mount it as a volume** and have the app watch-and-reload
the file (most apps don't, so this is the weaker option).

**Promote the artifact, not the source.** Build once; the digest that passed staging is the digest that
reaches production — never rebuild per environment (different base layers, different dependency
resolution, different build host = different bytes; staging then validated something you didn't ship).
This is why `overlays/*/kustomization.yaml` pins an image **digest**, not a tag — a tag can be repointed,
a digest is the content.

**Verify:** `kubectl diff -k overlays/production/` empty means no drift; `kubectl kustomize | less` before
ever applying; grep for Deployments with `last-applied-configuration` but no `managed-by` label (unmanaged
hand-edited objects); confirm the production digest matches what staging tested.

---

## 4. Security (PSA, RBAC, securityContext, secrets)

**Enforce `restricted` Pod Security Admission at the namespace.** It's a namespace label, and it makes
non-compliant pods **impossible to create** — without it, every securityContext convention below is just a
convention someone will eventually forget:

```yaml
metadata:
  labels: {pod-security.kubernetes.io/enforce: restricted}
```

`PodSecurityPolicy` is gone — removed in 1.25; if one still exists in a manifest, it has done nothing for
years.

**The securityContext block that goes on every pod:**

```yaml
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001
    seccompProfile: {type: RuntimeDefault}
  containers:
    - name: app
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities: {drop: ["ALL"]}
```

Each line closes one specific escape route: root in the container becomes root on the host if anything
else goes wrong; a writable root FS is where an attacker drops a binary (mount an `emptyDir` at `/tmp` if
the app needs scratch space); dropped capabilities remove the kernel privileges that turn a foothold into
a breakout; `allowPrivilegeEscalation: false` blocks what `setuid` binaries need to escalate.

**RBAC is least privilege, always namespace-scoped by default.** A `Role` (not `ClusterRole`) naming exact
verbs and resources; `cluster-admin` bound to a ServiceAccount because a pod needed to list one resource
type means anyone who compromises that pod owns the cluster — its token is sitting in the pod's
filesystem. If a pod never calls the Kubernetes API, go further and disable the token entirely:

```yaml
apiVersion: v1
kind: ServiceAccount
metadata: {name: my-app-sa}
automountServiceAccountToken: false   # no API token injected — safest default for the majority of workloads
```

Only flip it to `true`, with a scoped `Role`/`RoleBinding`, for operators/controllers/config-watchers that
genuinely call the API.

**Secrets never live in git as base64.** `echo cGFzc3dvcmQ= | base64 -d` is the entire attack — base64 is
encoding, not encryption, and it's permanent in git history and every fork/clone. Use an external store:
External Secrets Operator (pulls from Vault/cloud secret managers into a real Secret) or Sealed Secrets
(encrypts client-side; only the in-cluster controller can decrypt). Enable encryption-at-rest for the etcd
Secret data itself as a second layer. Pin images by digest and prefer signed, minimal (distroless) base
images for the supply-chain side of this.

**Verify:** find pods with `runAsNonRoot` unset or false; find any `privileged: true` container (should be
zero); find namespaces not labeled `pod-security.kubernetes.io/enforce: restricted`; list
ClusterRoleBindings to `cluster-admin`; `kubectl auth can-i --list --as=<sa>` to see exactly what a
ServiceAccount can actually do.

---

## 5. Troubleshooting (status before logs)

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
