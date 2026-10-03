# Checklist: security

Run before applying anything to a cluster that matters.

## Admission

- [ ] Every application namespace is labelled `pod-security.kubernetes.io/enforce: restricted`
- [ ] `audit` and `warn` are set too, so violations are visible before they are rejected
- [ ] No `PodSecurityPolicy` remains in the repo (removed in 1.25 — it enforces nothing)
- [ ] A policy controller (Kyverno/Gatekeeper) enforces what PSA cannot: image registries, signatures, required labels

## Pod hardening

- [ ] `runAsNonRoot: true` and an explicit non-zero `runAsUser`
- [ ] `readOnlyRootFilesystem: true` (with `emptyDir` mounts for the paths that genuinely need writes)
- [ ] `capabilities.drop: ["ALL"]`, with additions only where proven necessary
- [ ] `allowPrivilegeEscalation: false`
- [ ] `seccompProfile.type: RuntimeDefault`
- [ ] No `privileged: true` on any application container
- [ ] No `hostNetwork`, `hostPID`, `hostIPC`, or `hostPath`
- [ ] The image's Dockerfile also sets a non-root `USER`

## RBAC

- [ ] Every workload has its own ServiceAccount — nothing is bound to `default`
- [ ] `automountServiceAccountToken: false` on every pod that does not call the Kubernetes API
- [ ] No ServiceAccount is bound to `cluster-admin`
- [ ] No rule uses `*` for verbs, resources, or apiGroups
- [ ] Nothing has `list` on secrets (it returns their values)
- [ ] `create` on pods/deployments/jobs is granted only where genuinely needed (it is a latent grant of every permission in the namespace)
- [ ] `kubectl auth can-i --list --as=<sa>` has been run, and the output is what you intended
- [ ] Human access is via OIDC groups, not long-lived certs or tokens

## Secrets

- [ ] No secret value has ever been committed to git (rotate anything that has)
- [ ] Secrets come from an external store (External Secrets) or are sealed/encrypted
- [ ] Secrets are mounted as files with mode `0400`, not injected as environment variables
- [ ] Encryption at rest is enabled for etcd (check your managed provider's default)

## Images

- [ ] Pinned by digest, never `:latest`
- [ ] Minimal base (distroless or equivalent)
- [ ] Images are signed at build and the signature is verified at admission
- [ ] Images are scanned, and the findings are triaged rather than ignored
