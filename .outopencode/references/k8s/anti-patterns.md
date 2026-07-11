# Anti-patterns: k8s

Worked wrong-config → why it breaks → right-config examples for the Kubernetes & Helm deep dive.
Siblings: `workloads.md`, `networking.md`, `config-delivery.md`, `security.md`, `troubleshooting.md`.
Troubleshooting is diagnostic rather than build-oriented, so its entries are habits to avoid during an
incident rather than manifests to avoid writing.

## Workloads

### No resource requests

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

### A memory limit above the memory request

```yaml
requests: { memory: 256Mi }
limits:   { memory: 1Gi }
```

This says "schedule me as if I need 256Mi, but let me use 1Gi". The scheduler packs the node on the basis
of the smaller number, the pod grows into the larger one, the node runs out, and something gets OOMKilled
— possibly not even this pod.

Memory is incompressible. Request what you need; set the limit to the same number.

### A liveness probe that checks the database

```yaml
livenessProbe:
  httpGet: { path: /health, port: 8080 }     # /health pings Postgres
```

The database blips for five seconds. Every replica fails liveness. Kubernetes restarts **all of them**.
They come back cold and stampede the recovering database.

You have turned a five-second dependency blip into a full outage, and the restarts make recovery slower.
**Restarting a pod cannot fix a database** — so liveness must have no opinion about one.

### No startup probe on a slow starter

```yaml
livenessProbe:
  httpGet: { path: /health, port: 8080 }
  initialDelaySeconds: 5      # the JVM takes 60s to boot
```

The probe fails, the pod restarts, and it never gets far enough to become healthy: **CrashLoopBackOff on
a perfectly good application.** A `startupProbe` with a generous `failureThreshold` gives it room to boot
and *then* hands over to a tight liveness probe.

### `:latest`

```yaml
image: myapp:latest
```

You cannot say what is running. Two pods of the same Deployment can be running different code (they pulled
at different times). `kubectl rollout undo` rolls back to... `:latest`. And the pod may not re-pull at all,
depending on `imagePullPolicy`.

Pin a version, or a digest.

### A single replica with no PDB

```yaml
replicas: 1
```

Every node drain — an upgrade, an autoscaler scale-down, a spot reclaim — is an outage. These are not rare
events; they are Tuesday.

### A PDB that blocks every drain

```yaml
replicas: 1
---
spec:
  minAvailable: 1        # with one replica: no pod may EVER be evicted
```

The opposite failure. `kubectl drain` now hangs forever, and your cluster upgrade stalls on this one
service. A PDB needs at least two replicas to mean anything.

### Ignoring SIGTERM

```dockerfile
ENTRYPOINT ["sh", "-c", "myapp"]      # the shell is PID 1 and does not forward signals
```

SIGTERM goes to `sh`, which ignores it. The app never hears it, the grace period expires, and it is
SIGKILLed with requests in flight. Every deploy drops connections.

`ENTRYPOINT ["myapp"]`, or `exec myapp` inside the shell.

### No `preStop` sleep

Endpoint removal is eventually consistent; SIGTERM is immediate. The process starts draining while load
balancers are still sending it traffic, and those requests fail. A `preStop` sleep of a few seconds
closes the race.

### Old-style sidecar in a Job

```yaml
spec:
  containers:
    - name: worker
    - name: log-shipper      # never exits
```

The Job waits for **all** containers to exit. The log shipper never does. The Job never completes, and the
CronJob's next run either piles up behind it or is skipped forever.

Native sidecars (`initContainers` with `restartPolicy: Always`) exit when the main containers do.

### `CronJob` with the default concurrency policy

```yaml
spec:
  schedule: "*/5 * * * *"
  # concurrencyPolicy: Allow  (the default)
```

The job starts taking six minutes. Now two run at once. Then three. Each one hammers the same database,
which makes each one slower, which piles up more. `concurrencyPolicy: Forbid`.

### A Job with no `activeDeadlineSeconds`

A hung job runs forever, holding its resources, and the CronJob's `Forbid` policy means nothing else ever
runs either.

### A StatefulSet for a stateless app

Because it "feels more important". You now have ordered, one-at-a-time rollouts (slow), stable names you
do not use, and PVCs that survive deletion and quietly cost money forever. It is a Deployment.

## Networking

### Still running `ingress-nginx`

```yaml
spec:
  ingressClassName: nginx
```

The project was **archived in March 2026**. No releases, no bug fixes, and **no fixes for new CVEs** — in
a component that terminates TLS and sits directly in the path of all your external traffic.

Every day it runs is a day you are betting nobody finds a vulnerability in the most exposed component in
your cluster. Migrate to Gateway API, or at minimum to a maintained Ingress controller.

### No NetworkPolicy anywhere

The cluster default is **allow all, everywhere, in every direction**. Your public-facing web pod can open
a connection straight to the production database, and so can anything that compromises it — plus the
cloud metadata endpoint that hands out node credentials.

A namespace with no NetworkPolicy is a flat network. One `default-deny-all` per namespace, then allow what
you meant.

### A default-deny egress with no DNS rule

```yaml
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
```

Everything in the namespace instantly breaks — and not in a way that points at DNS. Pods cannot reach
CoreDNS, so no name resolves, so every outbound call fails. It looks like the network is gone.

Always pair it with an allow-DNS policy, on **both** UDP and TCP port 53.

### The `namespaceSelector` / `podSelector` list-item mistake

```yaml
  ingress:
    - from:
        - namespaceSelector:
            matchLabels: { name: frontend }
        - podSelector:                        # a SEPARATE list item — this is an OR
            matchLabels: { app: web }
```

This allows *everything in the frontend namespace* **OR** *any pod labelled `app=web` in this namespace*.
Almost certainly you meant AND — pods labelled `app=web` **in** the frontend namespace:

```yaml
  ingress:
    - from:
        - namespaceSelector:
            matchLabels: { name: frontend }
          podSelector:                        # SAME list item — this is an AND
            matchLabels: { app: web }
```

One dash. Vastly different policy. And the permissive version looks correct in review.

### A `LoadBalancer` Service per application

```yaml
kind: Service
spec:
  type: LoadBalancer      # ...and the same in nine other manifests
```

Ten cloud load balancers, ten public IPs, ten certificates, ten bills — and no shared routing, so a path
rule spanning two services is impossible.

One Gateway, one load balancer, ten `ClusterIP` Services behind it.

### Egress unrestricted to the metadata endpoint

```yaml
  egress:
    - to:
        - ipBlock:
            cidr: 0.0.0.0/0        # includes 169.254.169.254
```

The standard SSRF escalation: trick a pod into fetching the cloud metadata URL and it returns the node's
credentials. `except: [169.254.169.254/32]`.

### Assuming NetworkPolicy is enforced

Some CNIs do not implement NetworkPolicy. The API server happily accepts the object, `kubectl get netpol`
shows it, and **it does nothing at all**. You believe you are segmented and you are not.

Test it with an actual connection that should fail.

### gRPC behind a ClusterIP, and wondering why scaling did nothing

A ClusterIP balances **connections**. gRPC and HTTP/2 hold one long-lived connection and multiplex over
it — so one client sticks to one pod, forever. Ten replicas, and one of them is doing all the work.

Headless Service plus client-side `round_robin`, or a proxy that speaks HTTP/2.

### Debugging a Service without checking endpoints

The most common "connection refused" is a **label typo** — the Service's selector matches nothing, so the
Service exists with an empty endpoint list and refuses every connection.

```bash
kubectl get endpoints <svc>      # empty? It is a selector problem, not a network problem.
```

An empty endpoints list can also mean every pod is failing its readiness probe — which is still not a
network problem.

### New routing written as Ingress annotations

```yaml
  annotations:
    nginx.ingress.kubernetes.io/canary-weight: "20"
```

Not portable, not validated (a typo is silently ignored), and tied to a controller that no longer exists.
In Gateway API this is a `weight:` field that the API server checks.

## Config delivery

### `kubectl edit` in production

```bash
kubectl edit deployment api -n production
```

Not reviewed, not audited, not reproducible, and invisible to anyone reading the repo. With a GitOps
controller running `selfHeal`, it is also **silently reverted** — so the fix you made during the incident
disappears at 3am and the incident resumes with nobody knowing why.

Break-glass when you must. Then put it in git *immediately*, or the repo now lies about production.

### A ConfigMap change with no rollout

```yaml
envFrom:
  - configMapRef:
      name: app-config
```

You change the ConfigMap. Nothing restarts. Environment variables were read at process start, so the pods
keep the old values — and the new ones take effect at some random future restart, days later, completely
detached from the change that "made" them.

Use `configMapGenerator` (a name hash → a new pod spec → a rollout), or a checksum annotation in Helm.

### Rebuilding the image per environment

```bash
docker build -t myapp:1.4.2 . && docker push myapp:1.4.2   # in the staging pipeline
docker build -t myapp:1.4.2 . && docker push myapp:1.4.2   # again, in the production pipeline
```

Two builds, different bytes: a different base-image pull, different dependency resolution, a different
build host. Staging validated an artifact that is **not the one you shipped**.

Build once, promote the digest.

### A mutable tag as the deployed reference

```yaml
image: myapp:1.4.2
```

Better than `:latest`, and still a mutable pointer — the image behind that tag can be replaced, by a
mistake or by an attacker, and nothing in your repo changes. Pin the digest:
`myapp@sha256:5b3e...c19a`.

### Copying the manifests per environment

```
manifests/
├── staging/          # a full copy
└── production/       # a full copy, now with three differences nobody remembers making
```

They drift. You discover how during an incident. `base/` plus overlays that patch only the genuine
differences.

### Secrets in `values.yaml`

```yaml
postgresql:
  auth:
    password: supersecret     # committed to git
```

It is a file in git. See the Secrets section under Security below.

### Templating YAML with `sed` or `envsubst`

```bash
sed "s/{{VERSION}}/$VERSION/" deployment.yaml | kubectl apply -f -
```

Works until a value contains a character that means something to the shell or to YAML, and then you apply
a corrupted manifest. Kustomize and Helm exist because this does not scale.

### Helm for your own three-environment app

Wrapping your own manifests in Go templates so you can express "production has six replicas" means you
have built a templating language to do a job a two-line Kustomize patch does — and traded a readable,
applyable base manifest for a template that is not valid YAML until it renders.

Helm is for distributing software. Kustomize is for deploying your own.

### `helm upgrade` without rendering it first

```bash
helm upgrade --install myapp ./chart -f values-prod.yaml
```

Nobody has seen the YAML this produces. `helm template` (and the `helm-diff` plugin) before every upgrade;
`--atomic` so a failure rolls back rather than leaving a half-applied release.

### CI holding cluster credentials

A pipeline with `kubectl` access to production is a credential in a system that runs arbitrary code from
pull requests. In the GitOps model, CI builds an image and opens a PR — it never touches the cluster, and
the blast radius of a compromised runner collapses.

### An unmanaged object nobody remembers creating

Something applied by hand, two years ago, by someone who has left. It is not in git, so it is not in any
review, and deleting it feels dangerous because nobody knows what it does.

`prune: true` and a controller that owns the namespace prevent this from ever starting.

## Security

### Running as root

```yaml
containers:
  - name: app
    image: myapp:1.4.2
    # no securityContext at all — the container runs as root
```

The default. Root in the container is one misconfiguration (a hostPath, an added capability, a kernel
CVE) away from root on the node. `runAsNonRoot: true` is one line and closes the entire class.

### `privileged: true`

```yaml
    securityContext:
      privileged: true
```

Disables essentially every isolation mechanism: all capabilities, every device, effective root on the
node. A privileged container is **not contained** — it is a process on the host with extra steps.

It is legitimate for a handful of infrastructure agents (a CNI, a storage driver). It is never legitimate
for an application, and "we needed it to make the mount work" is a bug report, not a justification.

### `hostPath` mounts

```yaml
  volumes:
    - name: host
      hostPath:
        path: /                      # or /var/run/docker.sock, which is equivalent
```

The node's filesystem, inside the container. Any RCE in the container is now node ownership, and from
there, kubelet credentials and every other pod on that node.

### A base64 secret in git

```yaml
kind: Secret
data:
  password: c3VwZXJzZWNyZXQ=
```

`base64 -d`. That is the attack. It is in the repo, in the history forever, in every clone, and in every
CI cache. Deleting the file does not remediate it — rotating the credential does.

### Secrets as environment variables

```yaml
    env:
      - name: DB_PASSWORD
        valueFrom:
          secretKeyRef: { name: db, key: password }
```

Visible in `kubectl describe pod`, inherited by every child process, dumped by crash handlers into your
error-reporting SaaS, and readable at `/proc/<pid>/environ`. And it cannot be rotated without restarting
the pod.

Mount it as a file, mode `0400`.

### `cluster-admin` on a ServiceAccount

```yaml
roleRef:
  kind: ClusterRole
  name: cluster-admin
subjects:
  - kind: ServiceAccount
    name: my-app
```

The app needed to list ConfigMaps, someone was debugging a 403 at 5pm, and this made it work. That
ServiceAccount's token is now mounted inside the pod — so any compromise of that container is a compromise
of the entire cluster.

### Wildcard RBAC

```yaml
rules:
  - apiGroups: ["*"]
    resources: ["*"]
    verbs: ["*"]
```

This is `cluster-admin` spelled out longhand so that it does not trip a review that greps for
`cluster-admin`.

### `list` on secrets

```yaml
  - resources: ["secrets"]
    verbs: ["list"]
```

`list` returns the secrets' **values**. This is a grant to read every secret in the namespace.

### Binding a role to the `default` ServiceAccount

```yaml
subjects:
  - kind: ServiceAccount
    name: default
```

Every pod in the namespace that does not name a ServiceAccount uses `default` — including everything
deployed in the future. You have granted this permission to workloads that do not exist yet.

### Mounting an API token into a pod that never calls the API

```yaml
spec:
  serviceAccountName: api
  # automountServiceAccountToken defaults to TRUE
```

A valid API token is sitting in the container's filesystem at a well-known path, for a pod that has no use
for it. Any file-read primitive — a path traversal, an SSRF that can read `file://` — hands an attacker a
credential to your API server.

`automountServiceAccountToken: false`.

### PodSecurityPolicy

```yaml
apiVersion: policy/v1beta1
kind: PodSecurityPolicy
```

**Removed in 1.25.** If this is in your repo, it has been enforcing nothing for years, and you have been
believing otherwise. Pod Security Admission (namespace labels) replaces it.

### No Pod Security Admission

Without `pod-security.kubernetes.io/enforce: restricted` on the namespace, every hardening rule in this
skill is a *convention*. Conventions are forgotten. An admission rule is an API error.

### `:latest`

```yaml
image: myapp:latest
```

You cannot say what is running, you cannot roll back to a known state, and a compromised registry can
replace the image behind the tag without anything changing in your manifests. Pin a digest.

## Troubleshooting

### `kubectl logs` on a CrashLoopBackOff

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

### Going straight to the logs

The status and the events name the failure class in one word, and half the time they name the cause
outright — *insufficient memory*, *failed to pull image*, *readiness probe failed: connection refused*.

`kubectl describe pod` first. The Events at the bottom are the answer more often than the logs are.

### Debugging a Service with `tcpdump`

Before you capture a single packet:

```bash
kubectl get endpoints <svc>
```

Empty? It is a label typo or a failing readiness probe. Not a network problem. Not a CNI problem. One
command.

### Rebuilding a distroless image with a shell "temporarily"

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

### Raising the memory limit on an OOMKill without asking why

```yaml
limits:
  memory: 512Mi     # was 256Mi. It OOMKilled, so we doubled it.
```

If the application is leaking, you have not fixed anything — you have bought a few hours, and the OOMKill
will return at 4am instead of during the working day.

There are two explanations for an OOMKill and you must decide which: the limit was genuinely too low, or
the app leaks. A memory profile answers it; doubling the number does not.

### `kubectl delete pod` as a fix

It restarts the pod, the symptom goes away, and you have destroyed the evidence: the dead container's
logs, its exit code, its last state. The cause is untouched and will recur.

If you must restart, capture first:

```bash
kubectl logs <pod> --previous > /tmp/evidence.log
kubectl describe pod <pod> > /tmp/evidence.txt
```

### Removing a finalizer to force a delete

```bash
kubectl patch pod <pod> -p '{"metadata":{"finalizers":null}}'
```

It works, and it **skips whatever cleanup that finalizer existed to perform** — detaching a volume,
deregistering from a load balancer, deleting a cloud resource. For an orphaned finalizer from an
uninstalled controller, this is correct. Otherwise it is how you leak infrastructure, or lose data.

Find out what registered it first.

### Blaming the network when the app binds to localhost

"Connection refused" from another pod, while the process is definitely running and listening.

It is listening on `127.0.0.1`. That is reachable only from inside its own container. Bind `0.0.0.0`.

### Ignoring the refused/timeout distinction

- **Refused** — you reached it; nothing was listening. The port is wrong, or the app binds localhost.
- **Timed out** — you never reached it. A NetworkPolicy is dropping the packets.

These send you to completely different places. Treating them as "the network is broken" wastes the one
free clue you were given.

### Adding a NetworkPolicy and being surprised that everything breaks

A namespace with no policy allows everything. The moment **any** policy selects a pod, everything not
explicitly allowed for that direction is denied. So the first policy you add is the one that breaks
traffic that was working — most memorably DNS, when the egress deny lands with no rule for CoreDNS.

### Debugging without checking node conditions

```bash
kubectl describe node <node> | grep -A5 Conditions
```

`MemoryPressure` or `DiskPressure` on the node explains evictions, mysterious kills, and pods that will not
schedule — and none of it is your application's fault. Check the node before you profile the app.
