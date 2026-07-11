# Anti-patterns: security

## Running as root

```yaml
containers:
  - name: app
    image: myapp:1.4.2
    # no securityContext at all — the container runs as root
```

The default. Root in the container is one misconfiguration (a hostPath, an added capability, a kernel
CVE) away from root on the node. `runAsNonRoot: true` is one line and closes the entire class.

## `privileged: true`

```yaml
    securityContext:
      privileged: true
```

Disables essentially every isolation mechanism: all capabilities, every device, effective root on the
node. A privileged container is **not contained** — it is a process on the host with extra steps.

It is legitimate for a handful of infrastructure agents (a CNI, a storage driver). It is never legitimate
for an application, and "we needed it to make the mount work" is a bug report, not a justification.

## `hostPath` mounts

```yaml
  volumes:
    - name: host
      hostPath:
        path: /                      # or /var/run/docker.sock, which is equivalent
```

The node's filesystem, inside the container. Any RCE in the container is now node ownership, and from
there, kubelet credentials and every other pod on that node.

## A base64 secret in git

```yaml
kind: Secret
data:
  password: c3VwZXJzZWNyZXQ=
```

`base64 -d`. That is the attack. It is in the repo, in the history forever, in every clone, and in every
CI cache. Deleting the file does not remediate it — rotating the credential does.

## Secrets as environment variables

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

## `cluster-admin` on a ServiceAccount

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

## Wildcard RBAC

```yaml
rules:
  - apiGroups: ["*"]
    resources: ["*"]
    verbs: ["*"]
```

This is `cluster-admin` spelled out longhand so that it does not trip a review that greps for
`cluster-admin`.

## `list` on secrets

```yaml
  - resources: ["secrets"]
    verbs: ["list"]
```

`list` returns the secrets' **values**. This is a grant to read every secret in the namespace.

## Binding a role to the `default` ServiceAccount

```yaml
subjects:
  - kind: ServiceAccount
    name: default
```

Every pod in the namespace that does not name a ServiceAccount uses `default` — including everything
deployed in the future. You have granted this permission to workloads that do not exist yet.

## Mounting an API token into a pod that never calls the API

```yaml
spec:
  serviceAccountName: api
  # automountServiceAccountToken defaults to TRUE
```

A valid API token is sitting in the container's filesystem at a well-known path, for a pod that has no use
for it. Any file-read primitive — a path traversal, an SSRF that can read `file://` — hands an attacker a
credential to your API server.

`automountServiceAccountToken: false`.

## PodSecurityPolicy

```yaml
apiVersion: policy/v1beta1
kind: PodSecurityPolicy
```

**Removed in 1.25.** If this is in your repo, it has been enforcing nothing for years, and you have been
believing otherwise. Pod Security Admission (namespace labels) replaces it.

## No Pod Security Admission

Without `pod-security.kubernetes.io/enforce: restricted` on the namespace, every hardening rule in this
skill is a *convention*. Conventions are forgotten. An admission rule is an API error.

## `:latest`

```yaml
image: myapp:latest
```

You cannot say what is running, you cannot roll back to a known state, and a compromised registry can
replace the image behind the tag without anything changing in your manifests. Pin a digest.
