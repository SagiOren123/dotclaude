---
name: k8s-security
description: Secure Kubernetes workloads to a consistent standard — Pod Security Admission enforcing restricted at the namespace, a securityContext that runs non-root with a read-only root filesystem and all capabilities dropped, least-privilege RBAC, secrets from an external store rather than base64 in git, and signed minimal images. Use when asked to secure a pod or cluster, write a securityContext or RBAC role, handle secrets, enforce Pod Security Admission, replace PodSecurityPolicy, harden a container, or review a manifest for security.
---

# Kubernetes Security

Produces workloads that are unprivileged by default and namespaces that will not admit anything else —
so a compromised container is a contained one.

The rules are in `~/gitClones/dotclaude/customRepos/k8s-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Enforce `restricted` at the namespace.** Pod Security Admission is a label on the namespace, and it
   makes non-compliant pods **impossible to create**. Without it, every securityContext rule below is a
   convention that someone will forget. `references/pod-security.md`.
2. **Set the securityContext on every pod.** Non-root, read-only root filesystem, all capabilities
   dropped, no privilege escalation, a seccomp profile. The five-line block below.
   `references/pod-security.md`.
3. **RBAC is least privilege.** A Role in one namespace, naming the verbs and resources it needs.
   `cluster-admin` is not a starting point. `references/rbac.md`.
4. **Secrets never live in git.** A base64 string is *encoding*, not encryption — anyone can read it. Use
   an external store. `references/secrets.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## The block that goes on every pod

```yaml
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: app
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]
```

Each line closes a specific escape route: root in the container is root on the host if anything else goes
wrong; a writable filesystem is where an attacker drops a binary; capabilities are the kernel privileges
that turn a foothold into a breakout; `allowPrivilegeEscalation` is what `setuid` needs.

**PodSecurityPolicy is gone** — removed in 1.25. If you find one, it has been doing nothing for years.

## References

| File | Covers |
|---|---|
| `references/pod-security.md` | Pod Security Admission, the securityContext fields, what each prevents, read-only FS workarounds |
| `references/rbac.md` | Roles vs ClusterRoles, ServiceAccounts, least privilege, the escalation paths |
| `references/secrets.md` | Why base64 is not encryption, External Secrets, Sealed Secrets, encryption at rest, image supply chain |

## The three most often broken

**Running as root.** The default. If a process in the container is root and *anything* else is
misconfigured — a hostPath mount, a capability, a kernel bug — root in the container becomes root on the
node. `runAsNonRoot: true` costs one line and removes the entire class.
`references/pod-security.md`.

**A base64 secret committed to git.** `echo cGFzc3dvcmQ= | base64 -d` is the entire attack. It is
obfuscation that looks like encryption, it is in your git history forever, and it is in every fork and
clone of the repository. `references/secrets.md`.

**`cluster-admin` bound to a ServiceAccount** because a pod needed to list one resource. That
ServiceAccount's token is mounted in the pod's filesystem — so anyone who compromises that container owns
the cluster. Grant the two verbs it actually needs. `references/rbac.md`.

## Verify

```bash
# Pods running as root:
kubectl get pods -A -o json | jq -r '.items[]
  | select((.spec.securityContext.runAsNonRoot // false) == false)
  | "\(.metadata.namespace)/\(.metadata.name)"'

# Privileged containers — there should be none:
kubectl get pods -A -o json | jq -r '.items[]
  | select(.spec.containers[].securityContext.privileged == true)
  | "\(.metadata.namespace)/\(.metadata.name)"'

# Namespaces NOT enforcing Pod Security Admission:
kubectl get ns -o json | jq -r '.items[]
  | select(.metadata.labels["pod-security.kubernetes.io/enforce"] != "restricted")
  | .metadata.name'

# Who can do anything, anywhere:
kubectl get clusterrolebindings -o json | jq -r '.items[]
  | select(.roleRef.name == "cluster-admin") | .metadata.name'

kubectl auth can-i --list --as=system:serviceaccount:production:api
```

Security is right when: every namespace enforces `restricted`, no pod runs as root or privileged, no
ServiceAccount has more than it needs, and no secret has ever been committed.
