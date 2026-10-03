# Checklist: networking

Run before exposing anything, and before trusting any segmentation.

## Traffic

- [ ] Nothing runs on `ingress-nginx` (archived March 2026 — no security patches)
- [ ] New routing is Gateway API, not Ingress
- [ ] There is **one** Gateway/entry point, not a `LoadBalancer` Service per app
- [ ] `Gateway.allowedRoutes` restricts which namespaces may attach routes
- [ ] TLS certificates are issued and rotated by cert-manager, not managed by hand
- [ ] No custom nginx snippets remain unaccounted for in a migration

## Services

- [ ] Every Service type is a deliberate choice (`ClusterIP` unless there is a reason)
- [ ] `kubectl get endpoints` is non-empty for every Service that should be serving
- [ ] gRPC/HTTP2 services use a headless Service with client-side load balancing, or a proxy that rebalances
- [ ] Hot-path DNS lookups use the fully qualified name with a trailing dot
- [ ] `externalTrafficPolicy: Local` wherever the real client IP is needed

## NetworkPolicy

- [ ] The CNI actually **enforces** NetworkPolicy (verified with a connection that must fail)
- [ ] **Every** namespace has a `default-deny-all` for both Ingress and Egress
- [ ] Every default-deny egress is paired with an allow-DNS rule on UDP **and** TCP 53
- [ ] Egress rules deny the cloud metadata endpoint (`169.254.169.254/32`)
- [ ] `namespaceSelector` + `podSelector` combinations are in the same list item where AND was intended
- [ ] Each allow rule names a port — not just a destination
- [ ] The policies have been tested: a connection that should be denied times out, and one that should be allowed succeeds
