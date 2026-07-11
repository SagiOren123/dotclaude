# RBAC

## The four objects

| Object | Scope | Is |
|---|---|---|
| `Role` | One namespace | A set of permissions |
| `ClusterRole` | Cluster-wide | A set of permissions |
| `RoleBinding` | One namespace | Grants a Role **or a ClusterRole** to a subject, *within that namespace* |
| `ClusterRoleBinding` | Cluster-wide | Grants a ClusterRole to a subject, **everywhere** |

The useful subtlety: a **RoleBinding can reference a ClusterRole**, and the permissions then apply only in
the RoleBinding's namespace. That is how you define a reusable role once and grant it narrowly — rather
than copying a Role into forty namespaces.

A `ClusterRoleBinding` is the one to be suspicious of: it grants everywhere, in every namespace, forever.

## Least privilege, concretely

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: api-reader
  namespace: production
rules:
  - apiGroups: [""]
    resources: ["configmaps"]
    resourceNames: ["api-config"]        # THIS configmap. Not all of them.
    verbs: ["get", "watch"]              # not list, not update, not delete
```

Three narrowings, each worth doing:

- **Verbs** — `get` and `watch`, not `*`. Note that `list` returns every object's *contents*, so a
  `list` on secrets is a read of every secret, whatever `get` restrictions you thought you had.
- **Resources** — `configmaps`, not `*`.
- **`resourceNames`** — the specific object. Rarely used, and very effective. (It does not work with
  `list` or `watch` on collections, which is one reason to prefer `get`.)

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: api-reader
  namespace: production
subjects:
  - kind: ServiceAccount
    name: api
    namespace: production
roleRef:
  kind: Role
  name: api-reader
  apiGroup: rbac.authorization.k8s.io
```

## Every workload gets its own ServiceAccount

```yaml
spec:
  serviceAccountName: api
  automountServiceAccountToken: false     # if the pod does not call the Kubernetes API — and most do not
```

Two separate points, both often missed:

**The `default` ServiceAccount is shared by every pod in the namespace that does not name one.** Granting
it a permission grants it to *everything* in that namespace, including whatever gets deployed next year.
Never bind a role to `default`.

**`automountServiceAccountToken: false`** — by default, every pod gets a valid API token mounted into its
filesystem at a well-known path, whether it needs one or not. An attacker with any file-read primitive
(a path traversal, an SSRF that can read files) gets that token and can start talking to the API server
as your workload.

The vast majority of application pods never call the Kubernetes API. Turn it off. This is one of the
highest-value single lines in this whole package.

## The escalation paths to look for in a review

**`cluster-admin` on a ServiceAccount.** Its token sits in a pod's filesystem. Compromise the container →
own the cluster. This is usually the result of someone debugging a permissions error at 5pm and never
narrowing it again.

**`secrets: list` (or `get` with no `resourceNames`).** Anything that can read secrets in a namespace can
read the database password, the cloud credentials, and the signing keys. `list` on secrets returns their
*values*.

**`create` on pods.** A subject that can create a pod can create one that mounts a `hostPath`, runs
privileged, and uses **any ServiceAccount in that namespace** — including a more privileged one. So `pods:
create` is a latent grant of every permission in the namespace. The same goes for `create` on Deployments,
Jobs, CronJobs, and DaemonSets, all of which create pods.

**`escalate` and `bind`.** These verbs let a subject grant permissions it does not have. They exist to be
used by controllers, and they are exactly what an attacker wants.

**Wildcards.**

```yaml
rules:
  - apiGroups: ["*"]
    resources: ["*"]
    verbs: ["*"]         # this is cluster-admin, written out longhand
```

## Auditing

```bash
# What can this ServiceAccount actually do?
kubectl auth can-i --list --as=system:serviceaccount:production:api

# Can it do this specific, dangerous thing?
kubectl auth can-i create pods --as=system:serviceaccount:production:api -n production
kubectl auth can-i list secrets --as=system:serviceaccount:production:api -n production

# Who has cluster-admin?
kubectl get clusterrolebindings -o json | jq -r '.items[]
  | select(.roleRef.name=="cluster-admin")
  | "\(.metadata.name): \(.subjects // [] | map(.kind + "/" + .name) | join(", "))"'
```

`kubectl auth can-i --list --as=...` is the one to run in review. It answers the question the YAML does
not: *what does this actually add up to?* — across every binding that touches the subject.

## Humans

Do not create long-lived user certificates or ServiceAccount tokens for people. Bind roles to **groups**
delivered by your identity provider (OIDC), so that revoking someone's access is one action in one place,
and it is the same action for every cluster.
