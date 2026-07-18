---
name: k8s-networking
description: Configure Kubernetes networking to a consistent standard — Gateway API rather than Ingress for new traffic routing, migration off the retired ingress-nginx, Services chosen deliberately, deny-by-default NetworkPolicy in every namespace, and DNS and headless Services understood. Use when asked to expose a service, add an Ingress or a Gateway, route or split traffic, migrate off ingress-nginx, write a NetworkPolicy, restrict pod-to-pod traffic, set up TLS, or debug why one pod cannot reach another.
---

# Kubernetes Networking

Produces a cluster where traffic goes where you said and nowhere else: routing on a standard that is
still being developed, and a network that denies by default instead of trusting everything inside it.

The rules are in `~/gitClones/dotclaude/customRepos/k8s-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **New routing is Gateway API.** Ingress is frozen — maintained, but no new capability will ever land
   in it. Gateway API is where header matching, traffic splitting, and everything else lives.
   `references/gateway-api.md`.
2. **If you run `ingress-nginx`, migrating is a security task.** See below.
3. **Deny by default, in every namespace.** With no NetworkPolicy, any pod can reach any pod, cluster-wide.
   One compromised container then has the whole network. `references/network-policy.md`.
4. **Pick the Service type on purpose.** `ClusterIP` for internal, one shared Gateway for external.
   A `LoadBalancer` per service is a cloud load balancer, and a bill, per service.
   `references/services-dns.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## `ingress-nginx` is retired — read this first

**As of March 2026 the project is archived and read-only.** No releases, no bug fixes, and — the part that
matters — **no patches for newly discovered CVEs**.

It ran in roughly half of all Kubernetes clusters, and it sits in the Layer 7 request path terminating
TLS for your external traffic. An unpatched vulnerability there is about the worst place in a cluster to
have one. This is not a modernization backlog item.

The options, in order of preference:

| Move to | When |
|---|---|
| **Gateway API** (Envoy Gateway, Istio, Cilium, kgateway, or your cloud's implementation) | The default. It is the standard, and the migration is the one you would eventually do anyway. |
| A **maintained Ingress controller** (Traefik, HAProxy, the commercial NGINX controller) | You need to move *now* and cannot re-model routing yet. Buys time; does not remove the migration. |

`references/gateway-api.md` covers the translation from Ingress rules.

## References

| File | Covers |
|---|---|
| `references/gateway-api.md` | Gateway/HTTPRoute, the role split, migrating from Ingress, traffic splitting, TLS |
| `references/services-dns.md` | Service types, headless Services, DNS names, endpoints, session affinity |
| `references/network-policy.md` | Deny-by-default, ingress and egress rules, the DNS gotcha, policy per namespace |

## The three most often broken

**No NetworkPolicy at all.** The Kubernetes default is a **flat, fully open network**: every pod can talk
to every other pod, in every namespace. A single compromised container — an SSRF, a vulnerable
dependency — can then reach your database, your internal APIs, and the cloud metadata endpoint. A
default-deny policy per namespace is the single highest-value security change most clusters can make.
`references/network-policy.md`.

**A `LoadBalancer` Service per application.** Each one provisions a real cloud load balancer with its own
IP and its own monthly cost, and none of them share TLS or routing. One Gateway (or one Ingress
controller) fronts everything and routes by host and path. `references/services-dns.md`.

**A NetworkPolicy that breaks DNS.** You apply a default-deny egress policy and *everything* stops
working — because pods can no longer reach CoreDNS, so no name resolves. The error looks like a total
network failure. Every default-deny egress policy must explicitly allow UDP/TCP 53 to `kube-system`.
`references/network-policy.md`.

## Verify

```bash
# Is anything still on the retired controller?
kubectl get ingress -A -o jsonpath='{range .items[*]}{.metadata.namespace}{"\t"}{.spec.ingressClassName}{"\n"}{end}' | sort -u

# Namespaces with NO NetworkPolicy — each is a flat, open network:
comm -23 <(kubectl get ns -o name | cut -d/ -f2 | sort) \
         <(kubectl get netpol -A -o jsonpath='{.items[*].metadata.namespace}' | tr ' ' '\n' | sort -u)

# Prove the policy actually denies:
kubectl run probe --rm -it --image=nicolaka/netshoot --restart=Never -- \
  curl -m 3 http://some-service.other-namespace.svc.cluster.local   # should time out

# And that DNS still works after applying a default-deny egress:
kubectl run dnstest --rm -it --image=nicolaka/netshoot --restart=Never -- nslookup kubernetes.default
```

Networking is right when: nothing runs on the retired controller, every namespace denies by default, DNS
still resolves under those policies, and there is one Gateway rather than a load balancer per service.
