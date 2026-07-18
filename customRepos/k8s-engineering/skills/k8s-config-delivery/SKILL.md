---
name: k8s-config-delivery
description: Manage Kubernetes configuration and delivery to a consistent standard — GitOps with a controller reconciling from git rather than kubectl apply from a laptop, Kustomize overlays or Helm charts chosen deliberately, ConfigMaps that trigger a rollout when they change, immutable image digests, and environment promotion by the same artifact. Use when asked to structure manifests, set up Helm or Kustomize, adopt GitOps or Argo CD or Flux, manage environments or overlays, handle ConfigMaps, or make a config change actually take effect.
---

# Kubernetes Config and Delivery

Produces a cluster whose state is the repository's state: no undocumented `kubectl edit`, no drift, and a
config change that actually reaches the running process.

The rules are in `~/gitClones/dotclaude/customRepos/k8s-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Git is the source of truth; a controller applies it.** A human running `kubectl apply` from a laptop
   is a change with no review, no audit trail, and no way to reproduce.
   `references/gitops.md`.
2. **Never `kubectl edit` in production.** It works, it is invisible, and the next reconcile silently
   reverts it — so the fix disappears at 3am and nobody knows why. `references/gitops.md`.
3. **A ConfigMap change does not restart anything.** This surprises everyone once: you update the
   ConfigMap, nothing happens, and the old config keeps running. `references/config.md`.
4. **The same artifact is promoted between environments.** Build once, deploy the identical digest to
   staging and then production. If you rebuild per environment, staging tested nothing.
   `references/gitops.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## The ConfigMap trap

```yaml
envFrom:
  - configMapRef:
      name: app-config      # you change this ConfigMap... and nothing happens
```

Environment variables are read **once, at process start**. Updating the ConfigMap does not restart the
pod, so the running process keeps its old values indefinitely — until something unrelated causes a
restart, at which point the config changes without warning, hours or days later.

Two fixes:

- **Hash the config into the pod template.** Kustomize's `configMapGenerator` appends a hash to the name,
  so a config change changes the Deployment's pod spec, which triggers a rollout. This is the clean way.
- **Mount it as a volume.** Mounted files *are* updated in place (eventually) — but the application must
  watch the file and reload, which most do not.

## References

| File | Covers |
|---|---|
| `references/gitops.md` | Argo CD / Flux, the reconciliation loop, drift, promotion, `kubectl apply` vs a controller |
| `references/config.md` | ConfigMaps, the rollout problem, `configMapGenerator`, immutable ConfigMaps |
| `references/templating.md` | Kustomize vs Helm, overlays, values, when each earns its place |

## The three most often broken

**`kubectl edit` in production.** The change is not in git, so it is not reviewed, not audited, and not
reproducible — and a GitOps controller will revert it on the next sync, usually in the middle of the
night. If you must break glass, do it, and then *immediately* put it in git.
`references/gitops.md`.

**A ConfigMap updated with no rollout.** The pods keep running the old config. Everyone believes the
change is live. It becomes live at a random future restart, decoupled from the deploy that "made" it —
which is one of the more baffling classes of incident. `references/config.md`.

**Rebuilding the image per environment.** `myapp:1.4.2` built for staging and `myapp:1.4.2` built for
production are different bytes — different base layers, different dependency resolution, a different
build machine. Staging validated an artifact that is not the one you shipped. Build once, promote the
digest. `references/gitops.md`.

## Verify

```bash
kubectl apply --dry-run=server -k overlays/production/    # server-side validation, admission included
kubectl kustomize overlays/production/ | less             # render and READ it before applying

# Drift: does the cluster match git?
kubectl diff -k overlays/production/                      # empty = no drift
argocd app diff <app>                                     # or via the controller

# Nothing should be an unmanaged, hand-edited object:
kubectl get deploy -A -o json | jq -r '.items[]
  | select(.metadata.annotations["kubectl.kubernetes.io/last-applied-configuration"] != null
           and .metadata.labels["app.kubernetes.io/managed-by"] == null)
  | "\(.metadata.namespace)/\(.metadata.name)"'
```

Delivery is right when: `kubectl diff` against git is empty, nobody has run `kubectl edit`, a config
change causes a visible rollout, and the digest in production is the digest that passed staging.
