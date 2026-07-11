# Config delivery — Helm, Kustomize, GitOps (extra depth: this is Helm's home turf)

Part of the Kubernetes & Helm deep dive. Siblings: `workloads.md`, `networking.md`, `security.md`, `troubleshooting.md`.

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
Never put secret values in `values.yaml` — it's a file in git (see `security.md`). Never template your own manifests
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
