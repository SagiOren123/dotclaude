# Checklist: troubleshooting

Work down this list. Most incidents end in the first section.

## Before anything else

- [ ] `kubectl get pods -o wide` — what is the failure class, and on which node?
- [ ] `kubectl describe pod <pod>` — **read the Events at the bottom**
- [ ] `kubectl logs <pod> --previous` — the container that *died*, not the one that just started
- [ ] `kubectl get events --sort-by=.lastTimestamp` — what else happened around the same time?
- [ ] The exit code has been read: 137 = OOMKill/SIGKILL, 143 = SIGTERM, 1 = the app failed, 0 = it exited cleanly

## By status

- [ ] `Pending` → the Events name the reason (insufficient requests, a taint, an unbound PVC, a spread constraint)
- [ ] `Pending` → compared against **allocatable**, not capacity
- [ ] `ImagePullBackOff` → the name, the tag, `imagePullSecrets`, and egress to the registry
- [ ] `CrashLoopBackOff` → `--previous` logs; and ruled out a liveness probe with no startup probe
- [ ] `OOMKilled` → decided **which**: the limit was too low, or the app leaks (do not just raise it)
- [ ] `Evicted` → node conditions checked; the pod probably had no resource requests
- [ ] Stuck `Terminating` → a finalizer, or a process ignoring SIGTERM
- [ ] `Running` but not `Ready` → the readiness probe's error, in `describe`

## Networking

- [ ] `kubectl get endpoints <svc>` — **empty means a label typo or a failing readiness probe**, not a network fault
- [ ] Refused vs timed out distinguished (refused = nothing listening; timed out = a policy is dropping it)
- [ ] The app binds `0.0.0.0`, not `127.0.0.1`
- [ ] DNS tested (`nslookup kubernetes.default`) — and a default-deny egress policy ruled out as the cause
- [ ] `port-forward` used to bisect: does the pod work? does the Service work?
- [ ] Gateway/HTTPRoute status conditions checked (an unresolved `parentRef` is silently inert)

## Live debugging

- [ ] Distroless containers debugged with `kubectl debug` (an ephemeral container) — **the image was not rebuilt with a shell**
- [ ] A pod that will not start debugged with `kubectl debug --copy-to` and a replaced command
- [ ] Node-level problems checked: `describe node`, `MemoryPressure`, `DiskPressure`, `kubectl top`

## Hygiene

- [ ] Evidence captured (`logs --previous`, `describe`) **before** deleting or restarting anything
- [ ] Any finalizer removed by hand was understood first
- [ ] The cause can be stated in one sentence — not "I changed things until it worked"
- [ ] The fix went into git, not just into the cluster
