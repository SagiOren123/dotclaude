# ConfigMaps

## Changing a ConfigMap changes nothing

The single most surprising behaviour in this area, and everyone meets it once:

```yaml
envFrom:
  - configMapRef:
      name: app-config
```

You edit `app-config`. You expect the new value to take effect. **Nothing happens.** The pods keep running
with the old values, because environment variables are read once, at process start, and the ConfigMap
update did not restart anything.

Worse than "nothing happens": it takes effect at some *arbitrary future restart* — a node drain, an
OOMKill, an unrelated deploy — hours or days later, completely decoupled from the change that caused it.
Which makes the resulting incident genuinely hard to reason about, because the config change was last
Tuesday.

## Fix 1: hash the config into the pod template

Kustomize's `configMapGenerator` appends a **content hash** to the ConfigMap's name:

```yaml
# kustomization.yaml
configMapGenerator:
  - name: app-config
    literals:
      - LOG_LEVEL=info
      - TIMEOUT=30s
```

This generates `app-config-7d9f2ck4bt`, and rewrites every reference to it in the Deployment. Change a
value, the hash changes, the ConfigMap's *name* changes, and therefore **the Deployment's pod spec
changes** — so Kubernetes performs a normal rolling update.

The config change is now a deploy, with a rollout you can watch and a rollback that works. This is the
right default.

(Helm's equivalent is a checksum annotation:)

```yaml
  template:
    metadata:
      annotations:
        checksum/config: {{ include (print $.Template.BasePath "/configmap.yaml") . | sha256sum }}
```

Same mechanism: change the config, change the pod template, get a rollout.

## Fix 2: mount as a volume, and reload

```yaml
      volumeMounts:
        - name: config
          mountPath: /etc/config
  volumes:
    - name: config
      configMap:
        name: app-config
```

Mounted files **are** updated in place when the ConfigMap changes — but not instantly (the kubelet syncs
periodically, typically within a minute or so), and **the application must notice**. Most do not: they
read the file at startup and never look again.

So this only helps if the app actually watches the file and reloads. If it does — nginx, Envoy, many
agents — it is the better pattern, because the config changes with no restart at all.

Note the exception: a `subPath` mount is **not** updated. If you mount a single key with `subPath`, it is
frozen at pod start, forever.

## Immutable ConfigMaps

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config-v2
immutable: true          # cannot be changed; must be replaced
```

Two benefits. It removes the whole class of "someone edited the ConfigMap and the pods silently diverged",
and it measurably reduces load on the API server (the kubelet stops watching it for changes — which at
scale is significant).

It pairs naturally with the hashed-name approach: the generated ConfigMaps are new objects anyway, so
making them immutable costs nothing.

## What belongs where

| | ConfigMap | Secret |
|---|---|---|
| Log level, feature flags, timeouts, hostnames | Yes | No |
| Database password, API key, TLS key, token | **No** | Yes |

A ConfigMap is **plaintext, readable by anyone with `get` on the namespace**, and it shows up in
`kubectl describe`. It is not a secret store, and a "temporary" password in one is a permanent one.

## Config from the environment vs config from files

Environment variables:

- read once, fixed for the life of the process;
- visible in `kubectl describe pod`, inherited by children, dumped by crash handlers;
- simple, and universally supported.

Files:

- can be reloaded without a restart (if the app cooperates);
- not exposed in the process environment;
- required for anything structured (a whole YAML config, a certificate).

For **non-secret** config, environment variables plus the hashed-name rollout are fine and simple. For
**secrets**, always files (see `../~/gitClones/dotclaude/customRepos/k8s-engineering/skills/k8s-security/references/secrets.md`).

## Validate the values

A typo in a ConfigMap is a runtime failure at pod start — usually a CrashLoopBackOff with a stack trace,
if you are lucky, and a subtly wrong behaviour if you are not (`TIMEOUT=30` where the app wanted `30s`,
and now it is 30 nanoseconds).

Validate config at startup and **fail fast** with a clear message. A pod that refuses to start on bad
config is infinitely better than one that starts and behaves strangely — the first is caught by the
rollout, the second reaches production.
