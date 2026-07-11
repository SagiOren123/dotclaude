# Checklist: config and delivery

Run before shipping a change to a cluster.

## Source of truth

- [ ] Every manifest is in git; a controller (Argo CD / Flux) applies it
- [ ] `selfHeal` and `prune` are on, so drift and orphans cannot accumulate
- [ ] `kubectl diff -k overlays/<env>` is empty — the cluster matches git
- [ ] Nobody has run `kubectl edit` (and any break-glass change was put into git immediately afterwards)
- [ ] CI has no cluster credentials — it builds an image and opens a PR

## Artifacts

- [ ] The image is pinned by **digest**, not a tag
- [ ] The digest deployed to production is the identical digest that passed staging (built once, promoted)
- [ ] No environment rebuilds the image

## Config

- [ ] A ConfigMap change produces a rollout (a hashed `configMapGenerator` name, or a Helm checksum annotation)
- [ ] Anything mounted with `subPath` is understood to be frozen at pod start
- [ ] Generated ConfigMaps are `immutable: true`
- [ ] No secret value is in a ConfigMap or a `values.yaml`
- [ ] The application validates its config at startup and fails fast on a bad value

## Structure

- [ ] `base/` plus overlays — no per-environment copy of the manifests
- [ ] Overlays patch only what genuinely differs
- [ ] Nothing is templated with `sed` or `envsubst`
- [ ] Kustomize for our own apps; Helm for third-party software
- [ ] `kubectl kustomize` / `helm template` output has been rendered and **read** before applying
- [ ] `helm upgrade` uses `--atomic` so a failure rolls back

## Before applying

- [ ] `kubectl apply --dry-run=server` passes (including admission)
- [ ] The rollout is watched (`kubectl rollout status`) and the deploy fails CI if it stalls
