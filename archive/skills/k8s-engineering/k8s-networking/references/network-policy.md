# NetworkPolicy

## The default is a flat, open network

Out of the box, **every pod can reach every other pod, in every namespace.** Your frontend can connect
directly to your database. A pod in `dev` can reach `production`. There is no boundary of any kind.

So one compromised container — an SSRF in an image resizer, a vulnerable dependency, a leaked
dependency — has the run of the cluster, including the cloud metadata endpoint (`169.254.169.254`), which
on many clusters hands out node credentials.

A default-deny NetworkPolicy per namespace is the highest-value security change available in most
clusters, and it is about fifteen lines.

**Your CNI must enforce it.** Calico, Cilium, and most managed CNIs do. A few do not — and there,
NetworkPolicy objects are accepted by the API server and **silently do nothing**. Verify before you trust
it.

## Deny by default, then allow what you meant

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all
  namespace: production
spec:
  podSelector: {}                # every pod in the namespace
  policyTypes:
    - Ingress
    - Egress                     # both directions
```

An empty `podSelector` selects everything; no rules means nothing is allowed. Everything in the namespace
is now isolated.

Policies are **additive**: with the deny in place, each additional policy *opens* a specific path. There
is no "deny" rule — you deny by not allowing.

## Allow the traffic you actually need

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-allows-gateway
  namespace: production
spec:
  podSelector:
    matchLabels:
      app: api
  policyTypes: [Ingress]
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: gateway-system
          podSelector:
            matchLabels:
              app: envoy
      ports:
        - protocol: TCP
          port: 8080
```

Note the structure carefully: `namespaceSelector` and `podSelector` **in the same list item** (no `-`
before `podSelector`) means "pods matching *both*". As **separate** list items it means "pods in those
namespaces **OR** pods matching that label anywhere" — which is far more permissive than most people
intend, and is a common way to write a policy that does nothing.

## The DNS gotcha that breaks everything

Apply a default-deny **egress** policy and the entire namespace stops working. Every request fails, name
resolution included, and it looks like the CNI has died.

The cause: pods can no longer reach **CoreDNS**, so nothing resolves. Every default-deny egress policy
must allow DNS:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-dns
  namespace: production
spec:
  podSelector: {}
  policyTypes: [Egress]
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
          podSelector:
            matchLabels:
              k8s-app: kube-dns
      ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53          # TCP too — large responses fall back to it
```

Both protocols. A UDP-only rule works until a response exceeds 512 bytes, and then fails intermittently in
a way that is genuinely hard to diagnose.

## Egress is where the real containment is

Ingress rules stop lateral movement *into* a pod. **Egress rules stop a compromised pod from calling
out** — to your database, to the metadata endpoint, to an attacker's server.

```yaml
spec:
  podSelector:
    matchLabels: { app: api }
  policyTypes: [Egress]
  egress:
    - to:
        - podSelector:
            matchLabels: { app: postgres }
      ports: [{ protocol: TCP, port: 5432 }]
    - to:
        - ipBlock:
            cidr: 0.0.0.0/0
            except:
              - 169.254.169.254/32     # the cloud metadata endpoint
              - 10.0.0.0/8             # the internal network
      ports: [{ protocol: TCP, port: 443 }]
```

That `except` on the metadata IP is worth its own line in a review. It is the classic SSRF escalation: a
pod is tricked into fetching `http://169.254.169.254/...` and returns the node's cloud credentials.

## Policies are namespaced, and pods without one are open

A NetworkPolicy only applies to its **own namespace**. A default-deny in `production` does nothing for
`staging`. Every namespace needs its own — which is what the SKILL's `comm` command checks for.

And within a namespace, a pod that no policy selects is **fully open**. The empty-`podSelector` deny is
what closes that gap.

## Test the policy, do not assume it

```bash
# Should FAIL (time out) after the deny is applied:
kubectl run probe -n production --rm -it --image=nicolaka/netshoot --restart=Never -- \
  curl -m 3 http://postgres.production.svc.cluster.local:5432

# Should SUCCEED (the allow rule):
kubectl run probe -n production --rm -it --image=nicolaka/netshoot --restart=Never \
  --labels="app=api" -- nc -zv postgres 5432

# DNS must still work:
kubectl run dnstest -n production --rm -it --image=nicolaka/netshoot --restart=Never -- \
  nslookup kubernetes.default
```

A policy nobody has tested is a policy that might be allowing everything — especially given the
`namespaceSelector`/`podSelector` list-item subtlety above, which silently widens a rule.
