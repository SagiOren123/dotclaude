# Secrets and supply chain

## base64 is not encryption

```yaml
apiVersion: v1
kind: Secret
data:
  password: c3VwZXJzZWNyZXQ=      # "supersecret"
```

```bash
echo c3VwZXJzZWNyZXQ= | base64 -d
supersecret
```

That is the whole attack. It is **encoding**, and it exists so that binary values survive YAML — it is not
a security measure and was never intended as one.

A Secret manifest committed to git is a plaintext password:

- in the repository, readable by everyone with access;
- in the **git history forever**, so deleting the file changes nothing;
- in every fork, every clone, every CI cache, and every developer's laptop.

Rotate anything that has ever been committed. Removing the file is not remediation.

## What to do instead

**External Secrets Operator** — the secret lives in a real secret manager (Vault, AWS Secrets Manager,
GCP Secret Manager, Azure Key Vault); the operator syncs it into a Kubernetes Secret. Git holds only a
*reference*:

```yaml
apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: db-credentials
  namespace: production
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: vault
    kind: SecretStore
  target:
    name: db-credentials         # the K8s Secret it creates
  data:
    - secretKey: password
      remoteRef:
        key: production/db
        property: password
```

This is the right answer for almost every team. The secret is never in git, rotation happens in the secret
manager and propagates automatically, and access is audited there.

**Sealed Secrets** — the secret is encrypted with a controller-held key and *can* be committed, because
only the in-cluster controller can decrypt it. Good when you want a genuinely GitOps-pure workflow with no
external dependency. Note the ciphertext is bound to a namespace and name, and losing the controller's key
means losing every sealed secret.

## Encryption at rest

By default, Secrets are stored in **etcd in plaintext**. Anyone who can read etcd — a backup file, a disk
snapshot, an etcd compromise — reads every secret in the cluster.

Turn on encryption at rest (an `EncryptionConfiguration` on the API server), ideally backed by a KMS. On a
managed cluster, check whether your provider has done this; several do not by default.

## Mount as files, not environment variables

```yaml
      volumeMounts:
        - name: db
          mountPath: /etc/secrets
          readOnly: true
  volumes:
    - name: db
      secret:
        secretName: db-credentials
        defaultMode: 0400
```

Environment variables leak in ways files do not:

- they appear in `kubectl describe pod` output;
- they are inherited by every child process;
- crash handlers and error reporters routinely dump the whole environment into a log or a third-party
  service;
- `/proc/<pid>/environ` exposes them to anything in the same container.

Mounted files are also **updated in place** when the Secret changes (eventually — it is not instant), so a
rotation does not require a pod restart. An environment variable is fixed at process start, forever.

## RBAC on secrets

`list` on secrets returns their **values**, not just their names. So a Role with `list` on secrets is a
Role that can read every secret in the namespace, regardless of what you thought `get` was protecting.

Grant `get` with explicit `resourceNames`, and audit anything holding `list`.

## Images

**Pin by digest**, not by tag. A tag is a mutable pointer — the image behind `myapp:1.4.2` can be replaced,
and you would never know:

```yaml
image: myapp@sha256:5b3e...c19a
```

A digest is content-addressed. It is the only way to say precisely what is running.

**Sign and verify.** Sign images at build (Cosign) and enforce the signature at admission (Kyverno, or a
policy controller):

```yaml
# A Kyverno policy: only run images signed by our key.
apiVersion: kyverno.io/v1
kind: ClusterPolicy
spec:
  rules:
    - name: verify-signature
      match:
        any:
          - resources:
              kinds: [Pod]
      verifyImages:
        - imageReferences: ["registry.example.com/*"]
          attestors:
            - entries:
                - keys:
                    publicKeys: |-
                      -----BEGIN PUBLIC KEY-----
                      ...
```

This is what stops a compromised registry, or a typosquatted image name, from running in your cluster.

**Scan, and use minimal bases.** Distroless or a minimal base removes most of the CVE surface — most
findings in a typical image are in packages the application never uses. Scanning a distroless image is a
much shorter conversation.

**Never `:latest`.** You cannot say what is running, a rollback rolls back to the same moving tag, and two
replicas can be running different code.
