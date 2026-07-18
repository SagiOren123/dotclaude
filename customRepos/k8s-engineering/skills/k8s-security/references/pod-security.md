# Pod security

## Pod Security Admission

PodSecurityPolicy was **removed in Kubernetes 1.25**. Its replacement is built in and configured with
**labels on the namespace** — which is both simpler and much harder to forget.

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: production
  labels:
    pod-security.kubernetes.io/enforce: restricted    # REJECT non-compliant pods
    pod-security.kubernetes.io/enforce-version: latest
    pod-security.kubernetes.io/audit: restricted      # and log them
    pod-security.kubernetes.io/warn: restricted       # and warn the user applying them
```

Three levels:

| Level | Means |
|---|---|
| `privileged` | No restrictions. For system namespaces that genuinely need them. |
| `baseline` | Blocks the known privilege escalations (privileged, hostNetwork, hostPath...). A weak floor. |
| `restricted` | Enforces the hardening below. **This is the target.** |

Three modes: `enforce` (reject), `audit` (record in the audit log), `warn` (a message to whoever applied
it). Roll out with `warn` + `audit` first, see what would break, then turn on `enforce`.

The value of doing it here rather than in review: with `enforce: restricted`, a pod without a proper
securityContext **cannot be created**. It is not a convention that a tired engineer forgets at 6pm on a
Friday — it is an API error.

## What each field actually prevents

```yaml
spec:
  securityContext:                 # pod-level: applies to all containers
    runAsNonRoot: true
    runAsUser: 10001
    runAsGroup: 10001
    fsGroup: 10001                 # group ownership of mounted volumes
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: app
      securityContext:             # container-level: overrides the pod level
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        privileged: false
        capabilities:
          drop: ["ALL"]
```

**`runAsNonRoot: true`** — the container's user is not UID 0. Container root is *not* host root by
itself (user namespaces and the default capability set constrain it), but it is one misconfiguration
away: a `hostPath` mount, an added capability, a kernel CVE. Being non-root removes the entire escalation
class. The kubelet refuses to start the container if the image's user is root, which is exactly the
failure you want.

**`readOnlyRootFilesystem: true`** — the attacker cannot write a binary, a webshell, or a crypto miner to
disk. If the app genuinely needs to write, give it an `emptyDir` and nothing else:

```yaml
      volumeMounts:
        - name: tmp
          mountPath: /tmp
        - name: cache
          mountPath: /var/cache/nginx
  volumes:
    - name: tmp
      emptyDir: {}
    - name: cache
      emptyDir: {}
```

This is the field people give up on first, and the `emptyDir` workaround is almost always all it takes.

**`capabilities.drop: ["ALL"]`** — Linux capabilities are the pieces of root's power, handed out
individually. Docker grants a default set (`CHOWN`, `NET_RAW`, `SETUID`, `KILL`, ...) that almost no
application uses. `NET_RAW` alone permits ARP spoofing of the pod network.

Drop everything, then add back only what is genuinely needed:

```yaml
        capabilities:
          drop: ["ALL"]
          add: ["NET_BIND_SERVICE"]     # only to bind a port below 1024 — and you should just use 8080
```

**`allowPrivilegeEscalation: false`** — sets the kernel's `no_new_privs` bit, so a child process can
never gain more privileges than its parent. This is what defeats a `setuid` binary inside the image.

**`seccompProfile: RuntimeDefault`** — restricts which **syscalls** the container may make. The runtime's
default profile blocks dozens of dangerous ones and breaks essentially nothing. It is free hardening, and
it is required by `restricted`.

**`privileged: true`** — the entire game. It disables nearly every isolation mechanism: all capabilities,
access to all devices, and effectively root on the node. A privileged container is not contained. It
exists for a handful of infrastructure agents (a CNI, a storage driver) and nothing else.

## Host namespaces

```yaml
  hostNetwork: true      # the pod shares the NODE's network. It can see all traffic; NetworkPolicy
                         # does not apply to it.
  hostPID: true          # it can see (and signal) every process on the node
  hostIPC: true
  volumes:
    - hostPath:
        path: /          # mounts the node's filesystem into the container. Game over.
```

All four are blocked by `restricted`, and all four should be. A `hostPath` mount of `/` (or `/var/run/
docker.sock`, which is the same thing by another route) turns any container escape into node ownership.

## The image matters too

```dockerfile
FROM gcr.io/distroless/java21-debian12:nonroot
USER 10001
```

A distroless image has **no shell, no package manager, no coreutils**. An attacker with RCE has nothing
to pivot with — no `curl` to pull down the next stage, no `sh` to run it. It also shrinks the image and
the CVE surface dramatically.

The trade is that debugging is harder — no `kubectl exec` into a shell that does not exist. That is what
ephemeral debug containers are for (see `../~/gitClones/dotclaude/customRepos/k8s-engineering/skills/k8s-troubleshooting/`), and it is a good trade.

Set `USER` in the Dockerfile as well as `runAsUser` in the manifest: `runAsNonRoot: true` will refuse to
start an image whose configured user is root, and the two together mean neither layer can be forgotten.
