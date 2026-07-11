# Networking (Services, Gateway API, NetworkPolicy)

Part of the Kubernetes & Helm deep dive. Siblings: `workloads.md`, `config-delivery.md`, `security.md`, `troubleshooting.md`.

**Ingress is frozen, not just legacy.** No new capability will ever land in the Ingress API — header
matching, weighted traffic splits, and everything since lives only in Gateway API. **`ingress-nginx` is
retired: archived and read-only as of March 2026** — no releases, no bug fixes, and critically **no
patches for newly discovered CVEs**, while it sits in the TLS-terminating Layer 7 path for roughly half of
all clusters. This is a security migration, not a backlog item. Options, in preference order:

1. **Gateway API** (Envoy Gateway, Istio, Cilium, kgateway, or a cloud-managed implementation) — the
   standard, and the migration you'd eventually make anyway.
2. A **maintained Ingress controller** (Traefik, HAProxy, commercial NGINX) — buys time if you must move
   *now* and can't re-model routing yet; does not remove the eventual migration.

Gateway API's role split: a platform team owns the `Gateway` (listeners, TLS, the shared entry point); app
teams own `HTTPRoute` (host/path rules, header matching, traffic splitting) and attach it to the Gateway —
decoupling infra ownership from routing ownership in a way Ingress never could:

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: {name: api}
spec:
  parentRefs: [{name: shared-gateway}]
  rules:
    - matches: [{path: {value: /api}}]
      backendRefs:
        - {name: api-v1, port: 80, weight: 90}
        - {name: api-v2, port: 80, weight: 10}   # canary, natively typed — no controller-specific annotation
```

**Services, chosen on purpose.** `ClusterIP` for anything internal. One shared Gateway (or one Ingress
controller) fronts everything external — a `LoadBalancer` Service *per app* provisions a real cloud LB
with its own IP and its own monthly bill, and none of them share TLS termination or routing rules.
Headless Services (`clusterIP: None`) return pod IPs directly from DNS — needed for StatefulSet peer
discovery, not for anything that wants load-balancing.

**NetworkPolicy: deny-by-default, every namespace.** The Kubernetes default is a **flat, fully open
network** — every pod can reach every other pod, across every namespace. One compromised container (SSRF,
a vulnerable dependency) can then reach your database, internal APIs, and the cloud metadata endpoint
unimpeded. A default-deny policy per namespace is arguably the single highest-value security change most
clusters can make:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: default-deny-all}
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
```

**The DNS gotcha:** the moment you add a default-deny **egress** policy, everything looks like it broke —
because pods can no longer reach CoreDNS, so *nothing* resolves. It reads like a total network outage.
Every default-deny egress policy must explicitly allow UDP/TCP 53 to `kube-system`:

```yaml
egress:
  - to: [{namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: kube-system}}}]
    ports: [{protocol: UDP, port: 53}, {protocol: TCP, port: 53}]
```

**Verify:** confirm nothing is still on the retired ingress-nginx class; diff namespaces with no
NetworkPolicy against all namespaces (`comm -23`); prove a denied policy actually times out a cross-
namespace `curl`; prove DNS still resolves under a default-deny egress policy before calling it done.
