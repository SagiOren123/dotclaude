# Debugging a live workload

## Ephemeral containers: debugging without a shell

A distroless image has no shell, so `kubectl exec` fails. The bad response is to rebuild the image with a
shell "just for now", which then ships to production forever and hands an attacker exactly the tooling the
distroless image was removing.

`kubectl debug` attaches a **new, temporary container** to the *running* pod. It shares the pod's network
and (optionally) its process namespace, and it can carry whatever tools you like:

```bash
kubectl debug -it <pod> --image=nicolaka/netshoot --target=<container> -- bash
```

Inside, you are on the pod's network — same IP, same DNS, same NetworkPolicy — with `curl`, `dig`, `tcpdump`,
`nc`, `ss`. The application's image is unchanged, and the ephemeral container disappears when you are done.

`--target=<container>` shares the target's **process namespace**, so you can see its processes, read
`/proc/<pid>/`, and inspect its file descriptors:

```bash
ps aux                       # the app's processes are visible
cat /proc/1/environ | tr '\0' '\n'
ls -l /proc/1/root/          # the app container's filesystem, through /proc
```

That last one is the trick worth remembering: you can read the target container's files even without a
shell in it.

## Debug a pod that will not start

An ephemeral container cannot help if the pod is crash-looping — there is nothing running to attach to.
Make a **copy** with a different command:

```bash
# A copy of the pod, with the entrypoint replaced by a shell:
kubectl debug <pod> -it --copy-to=debug-pod --container=app -- sh

# A copy with the image swapped, keeping the same config, volumes, and env:
kubectl debug <pod> -it --copy-to=debug-pod --set-image=app=busybox -- sh
```

The copy keeps the original's environment, volumes, and ServiceAccount — so you can check whether the
ConfigMap really mounted, whether the secret is where the app expects it, and whether the env var is
actually set. Which is the answer more often than not.

Delete the copy when you are done.

## Debug the node

```bash
kubectl debug node/<node> -it --image=busybox
```

Gives you a pod on that node with the **host filesystem at `/host`**, host network, and host PID. For
checking disk pressure, kubelet logs, or what is filling the disk.

(It is a privileged pod, by necessity. It is a break-glass tool — and if it is easy for you to run, it is
worth confirming that RBAC does not make it easy for everyone.)

## `kubectl exec`, when there is a shell

```bash
kubectl exec -it <pod> -- sh
kubectl exec -it <pod> -c <container> -- env      # which environment did it actually get?
```

Remember that this runs **inside the container's filesystem and network** — which is the point, and also
why `curl localhost:8080` from here tests the app but says nothing about the Service.

## Port-forward: cut the network out of the picture

```bash
kubectl port-forward pod/<pod> 8080:8080          # straight to the POD, bypassing the Service
kubectl port-forward svc/<svc> 8080:80            # through the Service
```

This is a **bisection tool**. Forward to the pod: if it works, the application is fine and your problem is
the Service, the Gateway, or a NetworkPolicy. If it does not, the application is the problem and the
network is innocent.

Doing this first saves a lot of time otherwise spent reading NetworkPolicy YAML.

## Logs

```bash
kubectl logs <pod> --previous                    # the container that DIED — the one you want
kubectl logs <pod> -f                            # follow
kubectl logs <pod> --all-containers --timestamps
kubectl logs -l app=api --tail=100 --prefix      # across every pod of a Deployment
kubectl logs <pod> --since=15m
```

`--previous` is the one people forget, and it is the one that matters in a crash loop.

`kubectl logs -l app=api --prefix` across all replicas is how you see an error that only one pod is
producing.

## Events are the underused half of `kubectl`

```bash
kubectl get events --sort-by=.lastTimestamp -A | tail -30
kubectl get events --field-selector involvedObject.name=<pod>
kubectl get events --field-selector type=Warning -A
```

Events explain *why the control plane did what it did* — the scheduling failure, the image pull error, the
probe failure, the eviction, the volume attach timeout. They are where the answer usually is.

Note they are **garbage-collected after about an hour** by default. If you are investigating something from
this morning, the events are gone, and only your monitoring has the record. That is a strong argument for
shipping events to your observability stack.

## Resources

```bash
kubectl top pod -A --sort-by=memory
kubectl top node

# What the pod is actually allowed:
kubectl get pod <pod> -o jsonpath='{.spec.containers[*].resources}'
kubectl get pod <pod> -o jsonpath='{.status.qosClass}'
```

`kubectl top` needs metrics-server. If it errors, that is the thing to install before you debug anything
resource-related.

## The bisection habit

Most cluster debugging is bisection, and the order is what makes it fast:

1. **Is the pod running and Ready?** → `get pods`, `describe`
2. **Does the app work at all?** → `port-forward` to the pod
3. **Does the Service resolve to it?** → `get endpoints`
4. **Can another pod reach it?** → a `netshoot` pod, `curl` the Service DNS name
5. **Is a policy blocking it?** → NetworkPolicy
6. **Is external routing right?** → the Gateway/Ingress

Every step eliminates a layer. Starting at step 6 and working backwards is how an afternoon disappears.
