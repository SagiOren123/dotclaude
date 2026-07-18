# Kustomize and Helm

## Which one

They solve different problems, and the argument between them is mostly people using one for the other's
job.

| | **Kustomize** | **Helm** |
|---|---|---|
| Mechanism | Patches plain YAML | Renders Go templates |
| Reading it | The base *is* a valid manifest | The template is not YAML until rendered |
| Best at | Your own apps, across your own environments | **Distributing** software to other people |
| Versioning | Git | A packaged, versioned chart |
| Conditionals | Deliberately none | Full templating logic |

**Rule of thumb:** Kustomize for manifests you own and deploy to environments you own. Helm for
consuming third-party software, and for shipping software to strangers who need knobs.

Using Helm for your own three-environment app usually means inventing a templating language to express
"production has 6 replicas" — a thing Kustomize does with a two-line patch.

## Kustomize

```
base/
├── deployment.yaml          # a real, valid, applyable manifest
├── service.yaml
└── kustomization.yaml
overlays/
└── production/
    ├── kustomization.yaml
    └── replicas.yaml        # a patch
```

```yaml
# base/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - deployment.yaml
  - service.yaml
```

```yaml
# overlays/production/kustomization.yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: production
resources:
  - ../../base
patches:
  - path: replicas.yaml
    target:
      kind: Deployment
      name: api
images:
  - name: myapp
    digest: sha256:5b3e...c19a      # the promoted artifact
configMapGenerator:
  - name: app-config
    literals:
      - LOG_LEVEL=warn
```

The virtue: **the base is a normal manifest.** You can read it, `kubectl apply` it, and diff it. There is
no rendering step between what you read and what you get — which is exactly what makes a Helm chart hard
to review.

```bash
kubectl kustomize overlays/production      # render and read it
kubectl apply -k overlays/production       # apply it
kubectl diff -k overlays/production        # what would change?
```

## Helm

```yaml
# values.yaml
replicaCount: 2
image:
  repository: myapp
  tag: ""          # defaults to .Chart.AppVersion
resources:
  limits: { memory: 512Mi }
```

```yaml
# templates/deployment.yaml
spec:
  replicas: {{ .Values.replicaCount }}
  template:
    spec:
      containers:
        - image: "{{ .Values.image.repository }}:{{ .Values.image.tag | default .Chart.AppVersion }}"
          resources: {{- toYaml .Values.resources | nindent 12 }}
```

Where it genuinely earns its place: distributing software. A chart is a versioned, packaged artifact with
a documented `values.yaml` interface, and an ecosystem of them exists for everything you might install.

Where it hurts: it is **string templating over YAML**, so an indentation mistake produces invalid YAML with
an error that points at a rendered line number you cannot see. `nindent` bugs are a rite of passage.

```bash
helm template myapp ./chart -f values-prod.yaml     # ALWAYS render before you install
helm lint ./chart
helm diff upgrade myapp ./chart -f values-prod.yaml  # the helm-diff plugin — essential
helm upgrade --install myapp ./chart -f values-prod.yaml --atomic --timeout 5m
```

`--atomic` rolls back automatically if the upgrade fails. Without it, a failed upgrade leaves you in a
half-applied state.

## They compose

The common, sensible arrangement: use Helm for third-party charts, and Kustomize to patch them for your
environment — so you do not fork a chart just to add a label or a resource limit.

```yaml
# kustomization.yaml
helmCharts:
  - name: cert-manager
    repo: https://charts.jetstack.io
    version: v1.16.2
    valuesFile: values.yaml
patches:
  - path: add-resources.yaml        # patch the rendered output
```

## What not to do

**Do not template your own manifests with `sed`, `envsubst`, or a shell script.** It works right up until
it does not, and then a stray `$` in a password corrupts a manifest and you apply it.

**Do not copy the whole manifest set per environment.** The environments *will* drift, and you will find
out during an incident, when production turns out to have a setting staging never had.

**Do not put secrets in `values.yaml`.** It is a file in git. See `../~/gitClones/dotclaude/customRepos/k8s-engineering/skills/k8s-security/references/secrets.md`.
