# Anti-patterns: networking

## Still running `ingress-nginx`

```yaml
spec:
  ingressClassName: nginx
```

The project was **archived in March 2026**. No releases, no bug fixes, and **no fixes for new CVEs** — in
a component that terminates TLS and sits directly in the path of all your external traffic.

Every day it runs is a day you are betting nobody finds a vulnerability in the most exposed component in
your cluster. Migrate to Gateway API, or at minimum to a maintained Ingress controller.

## No NetworkPolicy anywhere

The cluster default is **allow all, everywhere, in every direction**. Your public-facing web pod can open
a connection straight to the production database, and so can anything that compromises it — plus the
cloud metadata endpoint that hands out node credentials.

A namespace with no NetworkPolicy is a flat network. One `default-deny-all` per namespace, then allow what
you meant.

## A default-deny egress with no DNS rule

```yaml
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
```

Everything in the namespace instantly breaks — and not in a way that points at DNS. Pods cannot reach
CoreDNS, so no name resolves, so every outbound call fails. It looks like the network is gone.

Always pair it with an allow-DNS policy, on **both** UDP and TCP port 53.

## The `namespaceSelector` / `podSelector` list-item mistake

```yaml
  ingress:
    - from:
        - namespaceSelector:
            matchLabels: { name: frontend }
        - podSelector:                        # a SEPARATE list item — this is an OR
            matchLabels: { app: web }
```

This allows *everything in the frontend namespace* **OR** *any pod labelled `app=web` in this namespace*.
Almost certainly you meant AND — pods labelled `app=web` **in** the frontend namespace:

```yaml
  ingress:
    - from:
        - namespaceSelector:
            matchLabels: { name: frontend }
          podSelector:                        # SAME list item — this is an AND
            matchLabels: { app: web }
```

One dash. Vastly different policy. And the permissive version looks correct in review.

## A `LoadBalancer` Service per application

```yaml
kind: Service
spec:
  type: LoadBalancer      # ...and the same in nine other manifests
```

Ten cloud load balancers, ten public IPs, ten certificates, ten bills — and no shared routing, so a path
rule spanning two services is impossible.

One Gateway, one load balancer, ten `ClusterIP` Services behind it.

## Egress unrestricted to the metadata endpoint

```yaml
  egress:
    - to:
        - ipBlock:
            cidr: 0.0.0.0/0        # includes 169.254.169.254
```

The standard SSRF escalation: trick a pod into fetching the cloud metadata URL and it returns the node's
credentials. `except: [169.254.169.254/32]`.

## Assuming NetworkPolicy is enforced

Some CNIs do not implement NetworkPolicy. The API server happily accepts the object, `kubectl get netpol`
shows it, and **it does nothing at all**. You believe you are segmented and you are not.

Test it with an actual connection that should fail.

## gRPC behind a ClusterIP, and wondering why scaling did nothing

A ClusterIP balances **connections**. gRPC and HTTP/2 hold one long-lived connection and multiplex over
it — so one client sticks to one pod, forever. Ten replicas, and one of them is doing all the work.

Headless Service plus client-side `round_robin`, or a proxy that speaks HTTP/2.

## Debugging a Service without checking endpoints

The most common "connection refused" is a **label typo** — the Service's selector matches nothing, so the
Service exists with an empty endpoint list and refuses every connection.

```bash
kubectl get endpoints <svc>      # empty? It is a selector problem, not a network problem.
```

An empty endpoints list can also mean every pod is failing its readiness probe — which is still not a
network problem.

## New routing written as Ingress annotations

```yaml
  annotations:
    nginx.ingress.kubernetes.io/canary-weight: "20"
```

Not portable, not validated (a typo is silently ignored), and tied to a controller that no longer exists.
In Gateway API this is a `weight:` field that the API server checks.
