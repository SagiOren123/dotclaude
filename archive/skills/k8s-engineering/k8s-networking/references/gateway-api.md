# Gateway API

## Why it exists

Ingress was too small a spec. Everything real — rewrites, header matching, canaries, timeouts, auth —
had to be expressed as **controller-specific annotations**:

```yaml
metadata:
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /$2
    nginx.ingress.kubernetes.io/canary: "true"
    nginx.ingress.kubernetes.io/canary-weight: "20"
```

Which means your routing is not portable, is not validated by the API server (a typo in an annotation is
silently ignored), and is not reviewable by anyone who does not know that controller's dialect.

Gateway API makes all of it **typed, first-class API resources**. And it separates the roles: the platform
team owns the `Gateway` (the listener, the TLS certificate, the IP); the application team owns the
`HTTPRoute` (where their traffic goes) — without needing write access to a shared, cluster-wide object.

Ingress still works and is still maintained. But it is **frozen**: every new capability lands in Gateway
API, and none will be backported.

## The resources

| Resource | Owner | Says |
|---|---|---|
| `GatewayClass` | The infrastructure provider | Which implementation (Envoy, Istio, Cilium, a cloud LB) |
| `Gateway` | The platform team | Listeners: ports, protocols, TLS certificates, hostnames |
| `HTTPRoute` | The application team | Match these requests, send them to these backends |

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: prod
  namespace: gateway-system
spec:
  gatewayClassName: envoy
  listeners:
    - name: https
      protocol: HTTPS
      port: 443
      hostname: "*.example.com"
      tls:
        mode: Terminate
        certificateRefs:
          - name: example-com-tls
      allowedRoutes:
        namespaces:
          from: Selector          # only namespaces we permit may attach routes
          selector:
            matchLabels:
              gateway-access: "true"
```

`allowedRoutes` is the part that makes cross-team use safe: a team cannot attach a route to your
production Gateway unless their namespace carries the label.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: api
  namespace: apps
spec:
  parentRefs:
    - name: prod
      namespace: gateway-system
  hostnames:
    - api.example.com
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /v1
      backendRefs:
        - name: api-v1
          port: 8080
```

## Traffic splitting is a first-class field

The canary that was an nginx annotation is now a weight, validated by the API server:

```yaml
  rules:
    - backendRefs:
        - name: api-v1
          port: 8080
          weight: 90
        - name: api-v2
          port: 8080
          weight: 10        # 10% canary
```

Change the numbers, apply, and the split moves. This is what makes progressive delivery (Argo Rollouts,
Flagger) work portably across implementations.

## Matching, beyond a path

```yaml
  rules:
    - matches:
        - path: { type: PathPrefix, value: /api }
          headers:
            - name: x-canary
              value: "true"
          method: POST
      backendRefs:
        - name: api-canary
          port: 8080
```

Header, method, and query-parameter matching are all in the spec — typed, and rejected by the API server
if you get them wrong. That last part is the quiet win: a misspelled annotation was simply ignored, and
you found out in production.

## Filters replace the annotation dialect

```yaml
      filters:
        - type: RequestHeaderModifier
          requestHeaderModifier:
            set:
              - name: x-forwarded-proto
                value: https
        - type: URLRewrite
          urlRewrite:
            path:
              type: ReplacePrefixMatch
              replacePrefixMatch: /
        - type: RequestRedirect
          requestRedirect:
            scheme: https
            statusCode: 301
```

## Migrating from Ingress

The mapping is mostly mechanical:

| Ingress | Gateway API |
|---|---|
| `spec.rules[].host` | `HTTPRoute.spec.hostnames` |
| `spec.rules[].http.paths[].path` | `rules[].matches[].path` |
| `spec.tls` | `Gateway.spec.listeners[].tls` (on the Gateway, not the route) |
| `ingressClassName` | `Gateway.spec.gatewayClassName` + `parentRefs` |
| `nginx.../rewrite-target` | `filters[].urlRewrite` |
| `nginx.../canary-weight` | `backendRefs[].weight` |
| `nginx.../auth-url` | An implementation-specific policy, or an ExtAuth filter |

The genuinely hard part is any **custom nginx snippet** (`configuration-snippet`,
`server-snippet`) — arbitrary nginx config with no equivalent. Those must be re-expressed as filters or
policies, and finding them is the first step of any migration:

```bash
kubectl get ingress -A -o json | jq -r '.items[]
  | select(.metadata.annotations | keys[] | test("snippet"))
  | "\(.metadata.namespace)/\(.metadata.name)"'
```

Run both in parallel during the migration: point a new Gateway at the same Services, shift DNS or traffic
gradually, and keep the Ingress until the Gateway is proven.

## TLS

```yaml
      tls:
        mode: Terminate                # terminate at the Gateway (the usual)
        certificateRefs:
          - name: example-com-tls      # a Secret, in the Gateway's namespace
```

`mode: Passthrough` sends the encrypted stream to the backend untouched — for mTLS or a backend that must
terminate its own TLS.

cert-manager issues and rotates the certificate. A manually-managed certificate is an outage with a date
on it.
