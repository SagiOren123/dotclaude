# GitOps

## The model

**Git is the desired state. A controller in the cluster continuously reconciles reality toward it.**

That inverts the usual pipeline. Nothing pushes to the cluster — no CI job holding cluster credentials, no
engineer with `kubectl` and production context. A controller (Argo CD or Flux) *pulls* from git and makes
the cluster match.

What you get, and none of it is incidental:

- **The cluster's state is reviewable.** It is a pull request.
- **Drift is corrected automatically.** Someone hand-edits a Deployment; the controller puts it back.
- **Rollback is `git revert`.** Not a runbook, not a remembered `kubectl` incantation.
- **CI needs no cluster credentials.** It builds an image and opens a PR. The blast radius of a
  compromised CI system shrinks enormously.

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: api-production
spec:
  source:
    repoURL: https://github.com/org/manifests
    targetRevision: main
    path: overlays/production
  destination:
    server: https://kubernetes.default.svc
    namespace: production
  syncPolicy:
    automated:
      prune: true         # delete what git no longer declares
      selfHeal: true      # revert hand-edits
```

`selfHeal: true` is the line that makes drift impossible — and the line that makes `kubectl edit` a
temporary illusion.

## `kubectl edit` and `kubectl apply` from a laptop

```bash
kubectl edit deployment api -n production      # the change nobody can see
```

It is not in git, so: it was not reviewed, it is not in any audit trail, it is not reproducible, and the
next person to read the repo will believe something false about production. With `selfHeal`, it is also
reverted within minutes — so the 3am fix vanishes, the incident resumes, and the on-call engineer has no
idea why.

Break-glass is legitimate. The rule is what happens *next*: make the change, then immediately put it in
git, or the cluster and the repo have permanently diverged.

## Promote the artifact, not the source

Build **once**. The digest that passed staging is the digest that goes to production.

```
build → myapp@sha256:5b3e...c19a
          ├── staging   (PR: update the digest in overlays/staging)
          └── production (PR: update the SAME digest in overlays/production)
```

Rebuilding per environment produces *different bytes* — a different base image pull, a different
dependency resolution, a different build host, a different timestamp. Staging then validated an artifact
you did not ship, which is a slow way of learning that "works in staging" means nothing.

This is why the image reference is a **digest** and not a tag: a tag can be repointed; a digest is the
content.

## Repository layout

Two repos, and the separation matters:

```
app-repo/            # application source. CI builds an image, pushes it, and opens a PR against...
manifests-repo/      # ...the manifests. The GitOps controller watches only this.
├── base/
│   ├── deployment.yaml
│   ├── service.yaml
│   └── kustomization.yaml
└── overlays/
    ├── staging/
    │   ├── kustomization.yaml
    │   └── replicas.yaml
    └── production/
        ├── kustomization.yaml
        ├── replicas.yaml
        └── resources.yaml
```

Keeping manifests separate means a config change does not rebuild the app, and an app build does not
require write access to the cluster's source of truth. A single repo works fine for a small team — the
principle is that the controller watches a *path* whose only contents are declarative state.

## The environments differ by overlay, not by copy

`base/` holds everything common. Each overlay patches only what genuinely differs — replica count,
resource sizes, the ingress hostname, the image digest.

If your `production/` directory is a full copy of the manifests, the environments will drift, and the
divergence will be discovered during an incident.

## Progressive delivery

Once traffic routing is a typed field (Gateway API `weight:`), a controller can move it for you:

```yaml
# Argo Rollouts: shift traffic, watch the metrics, roll back automatically.
strategy:
  canary:
    steps:
      - setWeight: 10
      - pause: { duration: 5m }
      - analysis:
          templates: [{ templateName: error-rate }]   # abort if the error rate rises
      - setWeight: 50
      - pause: { duration: 5m }
```

The analysis step is the point: a canary that a human has to watch is a canary that gets promoted at
5:55pm on a Friday because someone wanted to go home. An automated abort on an error-rate regression is
the entire value.

## Secrets, in a GitOps world

Git holds no secret values. It holds a **reference** — an `ExternalSecret` pointing at Vault, or a
`SealedSecret` that only the in-cluster controller can decrypt. See `../~/gitClones/dotclaude/customRepos/k8s-engineering/skills/k8s-security/references/secrets.md`.
