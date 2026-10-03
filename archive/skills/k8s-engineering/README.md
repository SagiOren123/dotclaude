# k8s-engineering

Kubernetes Engineering. Kubernetes workloads, networking, security, config delivery, and troubleshooting.

**Not installed.** It lives in `archive/`, which `./sync.sh` ignores. The skills install flat, with no prefix:

| Skill | Run as |
|---|---|
| `k8s-config-delivery` | `/k8s-config-delivery` |
| `k8s-networking` | `/k8s-networking` |
| `k8s-rules` | `/k8s-rules` |
| `k8s-security` | `/k8s-security` |
| `k8s-troubleshooting` | `/k8s-troubleshooting` |
| `k8s-workloads` | `/k8s-workloads` |

The package's non-negotiables live in the `k8s-rules` skill; every other skill tells the agent to load it first. The skills refer to each other by name, so the package moves as one unit. To install, move the whole folder and re-sync:

```bash
mv archive/skills/k8s-engineering config/skills/ && ./sync.sh
```

Also move its rows in `config/index.md` and `archive/index.md` in the same change.
