# Anti-patterns: config and delivery

## `kubectl edit` in production

```bash
kubectl edit deployment api -n production
```

Not reviewed, not audited, not reproducible, and invisible to anyone reading the repo. With a GitOps
controller running `selfHeal`, it is also **silently reverted** — so the fix you made during the incident
disappears at 3am and the incident resumes with nobody knowing why.

Break-glass when you must. Then put it in git *immediately*, or the repo now lies about production.

## A ConfigMap change with no rollout

```yaml
envFrom:
  - configMapRef:
      name: app-config
```

You change the ConfigMap. Nothing restarts. Environment variables were read at process start, so the pods
keep the old values — and the new ones take effect at some random future restart, days later, completely
detached from the change that "made" them.

Use `configMapGenerator` (a name hash → a new pod spec → a rollout), or a checksum annotation in Helm.

## Rebuilding the image per environment

```bash
docker build -t myapp:1.4.2 . && docker push myapp:1.4.2   # in the staging pipeline
docker build -t myapp:1.4.2 . && docker push myapp:1.4.2   # again, in the production pipeline
```

Two builds, different bytes: a different base-image pull, different dependency resolution, a different
build host. Staging validated an artifact that is **not the one you shipped**.

Build once, promote the digest.

## A mutable tag as the deployed reference

```yaml
image: myapp:1.4.2
```

Better than `:latest`, and still a mutable pointer — the image behind that tag can be replaced, by a
mistake or by an attacker, and nothing in your repo changes. Pin the digest:
`myapp@sha256:5b3e...c19a`.

## Copying the manifests per environment

```
manifests/
├── staging/          # a full copy
└── production/       # a full copy, now with three differences nobody remembers making
```

They drift. You discover how during an incident. `base/` plus overlays that patch only the genuine
differences.

## Secrets in `values.yaml`

```yaml
postgresql:
  auth:
    password: supersecret     # committed to git
```

It is a file in git. See `~/gitClones/dotclaude/customRepos/k8s-engineering/skills/k8s-security/references/secrets.md`.

## Templating YAML with `sed` or `envsubst`

```bash
sed "s/{{VERSION}}/$VERSION/" deployment.yaml | kubectl apply -f -
```

Works until a value contains a character that means something to the shell or to YAML, and then you apply
a corrupted manifest. Kustomize and Helm exist because this does not scale.

## Helm for your own three-environment app

Wrapping your own manifests in Go templates so you can express "production has six replicas" means you
have built a templating language to do a job a two-line Kustomize patch does — and traded a readable,
applyable base manifest for a template that is not valid YAML until it renders.

Helm is for distributing software. Kustomize is for deploying your own.

## `helm upgrade` without rendering it first

```bash
helm upgrade --install myapp ./chart -f values-prod.yaml
```

Nobody has seen the YAML this produces. `helm template` (and the `helm-diff` plugin) before every upgrade;
`--atomic` so a failure rolls back rather than leaving a half-applied release.

## CI holding cluster credentials

A pipeline with `kubectl` access to production is a credential in a system that runs arbitrary code from
pull requests. In the GitOps model, CI builds an image and opens a PR — it never touches the cluster, and
the blast radius of a compromised runner collapses.

## An unmanaged object nobody remembers creating

Something applied by hand, two years ago, by someone who has left. It is not in git, so it is not in any
review, and deleting it feels dangerous because nobody knows what it does.

`prune: true` and a controller that owns the namespace prevent this from ever starting.
