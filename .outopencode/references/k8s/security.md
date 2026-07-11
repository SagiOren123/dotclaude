# Security (PSA, RBAC, securityContext, secrets)

Part of the Kubernetes & Helm deep dive. Siblings: `workloads.md`, `networking.md`, `config-delivery.md`, `troubleshooting.md`.

**Enforce `restricted` Pod Security Admission at the namespace.** It's a namespace label, and it makes
non-compliant pods **impossible to create** — without it, every securityContext convention below is just a
convention someone will eventually forget:

```yaml
metadata:
  labels: {pod-security.kubernetes.io/enforce: restricted}
```

`PodSecurityPolicy` is gone — removed in 1.25; if one still exists in a manifest, it has done nothing for
years.

**The securityContext block that goes on every pod:**

```yaml
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001
    seccompProfile: {type: RuntimeDefault}
  containers:
    - name: app
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities: {drop: ["ALL"]}
```

Each line closes one specific escape route: root in the container becomes root on the host if anything
else goes wrong; a writable root FS is where an attacker drops a binary (mount an `emptyDir` at `/tmp` if
the app needs scratch space); dropped capabilities remove the kernel privileges that turn a foothold into
a breakout; `allowPrivilegeEscalation: false` blocks what `setuid` binaries need to escalate.

**RBAC is least privilege, always namespace-scoped by default.** A `Role` (not `ClusterRole`) naming exact
verbs and resources; `cluster-admin` bound to a ServiceAccount because a pod needed to list one resource
type means anyone who compromises that pod owns the cluster — its token is sitting in the pod's
filesystem. If a pod never calls the Kubernetes API, go further and disable the token entirely:

```yaml
apiVersion: v1
kind: ServiceAccount
metadata: {name: my-app-sa}
automountServiceAccountToken: false   # no API token injected — safest default for the majority of workloads
```

Only flip it to `true`, with a scoped `Role`/`RoleBinding`, for operators/controllers/config-watchers that
genuinely call the API.

**Secrets never live in git as base64.** `echo cGFzc3dvcmQ= | base64 -d` is the entire attack — base64 is
encoding, not encryption, and it's permanent in git history and every fork/clone. Use an external store:
External Secrets Operator (pulls from Vault/cloud secret managers into a real Secret) or Sealed Secrets
(encrypts client-side; only the in-cluster controller can decrypt). Enable encryption-at-rest for the etcd
Secret data itself as a second layer. Pin images by digest and prefer signed, minimal (distroless) base
images for the supply-chain side of this.

**Verify:** find pods with `runAsNonRoot` unset or false; find any `privileged: true` container (should be
zero); find namespaces not labeled `pod-security.kubernetes.io/enforce: restricted`; list
ClusterRoleBindings to `cluster-admin`; `kubectl auth can-i --list --as=<sa>` to see exactly what a
ServiceAccount can actually do.
