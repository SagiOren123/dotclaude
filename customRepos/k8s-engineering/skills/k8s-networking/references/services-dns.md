# Services and DNS

## Service types

| Type | Does | Use for |
|---|---|---|
| **ClusterIP** | A stable virtual IP inside the cluster | **The default.** Everything internal. |
| **Headless** (`clusterIP: None`) | No virtual IP; DNS returns the pod IPs directly | StatefulSets, client-side load balancing, service discovery |
| **NodePort** | Opens a high port on **every** node | Rarely. Mostly a building block for LoadBalancer. |
| **LoadBalancer** | Provisions a **real cloud load balancer** | The one Gateway/ingress entry point. Not per app. |
| **ExternalName** | A CNAME to a DNS name outside the cluster | Pointing at a managed database or a third-party API |

**A LoadBalancer per service is the expensive mistake.** Ten services means ten cloud load balancers, ten
public IPs, ten certificates to manage, and ten line items on the bill — with no shared routing.

One Gateway with a single LoadBalancer, routing by hostname and path to ten `ClusterIP` Services, is the
same functionality for one tenth of the infrastructure.

## The Service is a label selector, and that is all

```yaml
apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  selector:
    app: api              # matches PODS carrying this label
  ports:
    - port: 80            # the port the Service listens on
      targetPort: 8080    # the port on the POD
```

A Service with no matching pods is not an error — it is an empty Service that accepts connections and
fails them. This is the most common "my service returns connection refused" cause, and it is always a
label mismatch:

```bash
kubectl get endpoints api        # EMPTY means the selector matches nothing
kubectl get pods --show-labels   # compare against the selector
```

**`kubectl get endpoints` is the first command to run** for any service connectivity problem. If it is
empty, the problem is a typo in a label, not the network.

Endpoints are also filtered by the **readiness probe** — a pod that is not Ready is removed from the
Service. So an empty endpoints list can equally mean "all my pods are failing readiness", which
`kubectl get pods` will confirm.

## DNS

Every Service gets a name:

```
<service>.<namespace>.svc.cluster.local
```

```bash
api                              # same namespace
api.production                   # cross-namespace
api.production.svc.cluster.local # fully qualified — no search-domain lookups
```

The short form works because of the `search` domains in `/etc/resolv.conf`. That convenience has a cost:
resolving `api` tries `api.<ns>.svc.cluster.local`, then `api.svc.cluster.local`, then
`api.cluster.local`, then the node's domains — **several DNS queries for one name**. On a busy service
this is measurable load on CoreDNS.

Use the **fully qualified name with a trailing dot** in hot paths (`api.production.svc.cluster.local.`) —
the trailing dot means "this is absolute, do not try the search domains", and it is one query instead of
five.

## Headless Services

```yaml
spec:
  clusterIP: None
  selector:
    app: postgres
```

DNS now returns **the pod IPs**, not a virtual IP. Each StatefulSet pod also gets its own name:

```
postgres-0.postgres.production.svc.cluster.local
postgres-1.postgres.production.svc.cluster.local
```

Which is what lets a database cluster address its own members for replication and leader election — the
thing a load-balanced virtual IP cannot do.

Also the right choice when a client wants to do its own load balancing (a gRPC client with a connection
pool, which otherwise pins to a single backend through a ClusterIP — see below).

## The gRPC / keep-alive trap

A `ClusterIP` load-balances **connections**, not requests. gRPC and HTTP/2 multiplex many requests over
one long-lived connection — so a client opens one connection, it lands on one pod, and **every subsequent
request goes to that same pod**. Scale to ten replicas and the traffic stays on one.

The fixes: a headless Service plus a client-side load-balancing policy (`round_robin`), or a proxy/mesh
that understands HTTP/2, or a Gateway that terminates and re-balances.

The symptom is "we scaled out and it did nothing" plus a wildly uneven load distribution.

## Session affinity

```yaml
spec:
  sessionAffinity: ClientIP
  sessionAffinityConfig:
    clientIP:
      timeoutSeconds: 10800
```

Pins a client IP to a pod. Occasionally necessary; usually a smell — it defeats load balancing, breaks
when the pod dies, and behind a NAT every client shares an IP. Prefer stateless services with shared
session storage.

## `externalTrafficPolicy`

On a `LoadBalancer` or `NodePort`:

- **`Cluster`** (default) — traffic reaching any node is forwarded to a pod anywhere. Even balancing;
  **the client's source IP is lost** (it is SNATed to the node).
- **`Local`** — only pods on the *receiving node* get the traffic. **Preserves the source IP**, and adds
  no extra hop — but if a node has no pod of that service, traffic to it is dropped, so balancing depends
  on your pods being spread evenly.

If you need the real client IP (for rate limiting, audit, geo), you need `Local` — or a Gateway that sets
`X-Forwarded-For`.
