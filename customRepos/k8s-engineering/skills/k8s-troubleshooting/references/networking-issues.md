# Networking problems

## Check endpoints first. Always.

```bash
kubectl get endpoints <service>
```

An **empty** endpoints list is the answer nine times out of ten, and it means one of exactly two things:

**1. The label selector matches nothing.** A typo. The Service exists, accepts connections, and refuses
every one of them.

```bash
kubectl get svc <service> -o jsonpath='{.spec.selector}'    # what it looks for
kubectl get pods --show-labels                              # what the pods actually have
```

**2. Every pod is failing its readiness probe.** Endpoints only contain **Ready** pods. So a broken
readiness probe removes every backend, and the Service goes dark — which is exactly what it is designed to
do, and looks identical to a network outage.

```bash
kubectl get pods -l app=<app>      # READY column: 0/1 means not ready
```

Neither of these is a network problem. Both are one command away. This is why "connection refused" almost
never warrants a packet capture.

## The error tells you where it failed

| Error | Means |
|---|---|
| **Connection refused** | Something answered and said no. The pod is reachable but nothing is listening on that port — wrong `targetPort`, or the app binds `127.0.0.1` instead of `0.0.0.0`. |
| **Connection timed out** | Nothing answered. A NetworkPolicy is dropping it, or the destination does not exist. |
| **No route to host** | Routing/CNI level. Rarer, and usually infrastructure. |
| **NXDOMAIN / name not resolved** | DNS. The Service name is wrong, the namespace is wrong, or CoreDNS is unreachable. |

**Refused vs timed out is the most useful distinction in cluster networking.** Refused means you got there
and nothing was listening. Timed out means you never got there — which, in a cluster with NetworkPolicy,
means a policy is dropping it.

## The app binding to localhost

```
Connection refused, but the process is definitely running.
```

The application is listening on `127.0.0.1:8080`, which is reachable only from inside its own container.
The pod's IP is a different interface, and nothing is listening on it.

Bind to `0.0.0.0`. This catches people moving an app from a laptop to a cluster, where "it works locally"
is precisely the problem.

## DNS

```bash
kubectl run dnstest --rm -it --image=nicolaka/netshoot --restart=Never -- bash

nslookup kubernetes.default                    # is DNS working at all?
nslookup api.production.svc.cluster.local      # is this Service resolvable?
cat /etc/resolv.conf                           # what nameserver, what search domains?
```

If `kubernetes.default` does not resolve, DNS itself is broken — check CoreDNS:

```bash
kubectl get pods -n kube-system -l k8s-app=kube-dns
kubectl logs -n kube-system -l k8s-app=kube-dns
```

**The most common cause of sudden total DNS failure in a namespace is a default-deny egress
NetworkPolicy with no DNS exception.** Pods cannot reach CoreDNS, so nothing resolves, and every call
fails in a way that looks nothing like a policy problem. See
`../~/gitClones/dotclaude/customRepos/k8s-engineering/skills/k8s-networking/references/network-policy.md`.

## Is a NetworkPolicy dropping it?

The symptom is a **timeout**, not a refusal.

```bash
# From a pod that SHOULD be allowed:
kubectl run probe -n production --rm -it --image=nicolaka/netshoot --restart=Never \
  --labels="app=api" -- nc -zv postgres 5432

# Which policies select this pod?
kubectl get netpol -n production -o json | jq -r '.items[] | "\(.metadata.name): \(.spec.podSelector)"'
```

Remember that policies are **additive and deny-by-default once any policy selects the pod**: if a pod is
selected by *any* policy with an `Ingress` policyType, all ingress not explicitly allowed is denied.
Adding a policy can therefore break traffic that was previously fine — because before the policy, nothing
was restricting it.

And check the `namespaceSelector`/`podSelector` list-item subtlety — the AND/OR distinction that silently
changes what a rule permits.

## The Service works, the Gateway does not

Bisect with `port-forward`:

```bash
kubectl port-forward pod/<pod> 8080:8080     # does the APP work?
kubectl port-forward svc/<svc> 8080:80       # does the SERVICE work?
# both fine, but external traffic fails => the problem is the Gateway/Ingress or DNS
```

Then look at the Gateway:

```bash
kubectl describe httproute <route>           # is it Accepted? Is the parentRef resolved?
kubectl describe gateway <gw>                # are the listeners Programmed? Is TLS valid?
```

A `HTTPRoute` whose `parentRefs` do not resolve — a Gateway in another namespace that does not allow the
attachment — is silently inert. Its status conditions say so.

## gRPC: "we scaled up and nothing improved"

A `ClusterIP` load-balances **connections**, not requests. gRPC/HTTP2 hold one long-lived connection and
multiplex everything over it — so a client pins to one pod and stays there. Ten replicas, one doing all
the work.

The tell is a wildly uneven load distribution across pods. Use a headless Service with client-side
`round_robin`, or a proxy that speaks HTTP/2.

## The metadata endpoint

If a pod can reach `169.254.169.254`, it can (on many clusters) obtain node cloud credentials. It should
be blocked by an egress policy. Worth checking during any investigation that involves a compromised or
misbehaving pod:

```bash
kubectl exec <pod> -- curl -s -m 2 http://169.254.169.254/    # should time out
```
