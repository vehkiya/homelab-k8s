# Agent Guidelines & Rules

This document outlines strict operational rules for AI coding assistants working in this repository.

---

## Context Graph & Fast Routing

`.context/` is a pointer index of this repo: where each app lives and which contracts it holds.
It never stores versions, tags, replicas or limits; read those from the YAML it points to.

1. **No blind grepping.** Before searching `apps/`, read the matching file below to get the
   path and contracts in one hop, then open the target manifests directly.
2. **Keep it in sync.** When an app is added, removed, renamed or re-wired (namespace, auth,
   storage, dependencies), update its row in `.context/domains/*.md` in the same change (a new
   in-house image also needs a row in `source-repos.md`) and run
   `go run .context/sync-inventory.go --check` until it prints `OK`. Without `--check` the
   script prints the inventory derived from the ApplicationSets.

| Read | When |
|---|---|
| `.context/domains/gitops-and-lifecycle.md` | ArgoCD/ApplicationSets, App-of-Apps hierarchy, bootstrap order, namespaces, Renovate, CI |
| `.context/domains/nodes-and-hardware.md` | Talos nodes, labels, schematic extensions, kernel modules, GPU claims (DRA), NFD, runtime classes |
| `.context/domains/networking.md` | Cilium (BGP, LB pools), CoreDNS, Envoy Gateway, gateway listeners, cert-manager, KEDA, Multus |
| `.context/domains/security.md` | Pocket ID, CrowdSec, External Secrets, zero-trust baselines, who consumes which auth or secret path |
| `.context/domains/storage-and-databases.md` | Longhorn, Synology CSI, StorageClasses, shared volumes, NAS databases and their consumers |
| `.context/domains/monitoring.md` | Prometheus, Grafana dashboards, alert rules, scrape targets |
| `.context/domains/applications.md` | Any workload under `apps/workloads/` and its links to other apps |
| `.context/domains/source-repos.md` | Source code behind an in-house `ghcr.io/hononeko/*` image or chart: which repo, how to fetch it, who consumes it |
| `.context/flows/cilium-network-policies.md` | Writing or debugging a `CiliumNetworkPolicy`; label contracts and selectors per traffic flow |
| `.context/flows/ingress-and-auth.md` | Routes, gateway listeners, TLS, Envoy OIDC (`auth-tier`) or native OIDC, DMZ exposure |
| `.context/flows/storage-and-secrets.md` | Choosing a StorageClass, backup labels, wiring an `ExternalSecret` |
| `.context/flows/scaffold-new-app.md` | Adding or changing a workload: file checklist, resource requests/limits, golden templates, legacy patterns to avoid |

---

## 1. Zero-Credential Leakage Policy (CRITICAL)

Before executing any `git commit` or `git push` operations, the agent **MUST** audit all staged changes to prevent the accidental leakage of sensitive credentials, keys, or configuration tokens.

### Audit Workflow

Before performing any commit, run:

```bash
git diff --cached
```

Review the diff output to ensure it does **NOT** contain any of the following:

* **Plaintext Secrets:** Passwords, API tokens, database connection strings, or Auth credentials.
* **Thread Datasets:** Active dataset keys, pre-shared keys (PSKc), or network keys (e.g., raw TLVs). These must be managed via Vault/ExternalSecrets.
* **Private Keys & Certificates:** SSL/TLS private keys, SSH keys, or certificate files (e.g. `-----BEGIN ...`).
* **Decrypted Vault Assets:** Raw data fetched from OpenBao/vault or config files that should remain git-ignored.

### Remediation Process

If any sensitive data is discovered in the audit:

1. **Unstage the file:** Immediately unstage the affected file(s) (`git restore --staged <file>`).
2. **Abort the operation:** Cancel the commit or push operation immediately. Do not attempt to proceed.
3. **Flag for human review:** Stop all automated edits or Git actions, report the specific leak details to the user, and wait for human review/remediation.

---

## 2. Pod Resource Requests & Limits

Containers in manifests authored in this repo set CPU and memory requests and limits. The policy and an example are in `.context/flows/scaffold-new-app.md`; read it when adding or changing a workload.

---

## 3. Pre-Push Validation & Linting Workflow

Before pushing any changes or finalizing a pull request, the agent **MUST** run the validation and linting pipeline matching the GitHub Actions CI (`.github/workflows/ci.yaml`):

### Validation Sequence

1. **Locate and Render Kustomize Layers:**
   Locate all directories containing a `kustomization.yaml` that are closest parents to the modified files. For each directory, render the layer using Kustomize:

   ```bash
   kustomize build <layer-directory> --enable-helm > built.yaml
   ```

2. **YAML Linting:**
   Check the modified YAML files (and the rendered `built.yaml`) for syntax and formatting:

   ```bash
   yamllint <file.yaml>
   ```

3. **Kubernetes Conformity (Kubeconform):**
   Validate the rendered manifest structure using `kubeconform`. Ensure you ignore missing CRD schemas and skip validations for `Secret` and `SealedSecret` resources:

   ```bash
   kubeconform -summary -ignore-missing-schemas -strict -skip "Secret,SealedSecret" -cache ~/.cache/kubeconform built.yaml
   ```

4. **Kubernetes Best Practices (Kube-Linter):**
   Audit the rendered manifests against security policies:

   ```bash
   kube-linter lint built.yaml
   ```

   *(Optional: If the layer uses Helm or remote sources, use `yq` to annotate Pod-bearing or Service resources with `"kube-linter.io/ignore-all" = "true"` to avoid upstream resource configuration alerts).*

---

## 4. Strict Image Tag Pinning Policy

To ensure reproducible deployments and compatibility with automated dependency managers (like Renovate):

* **No `:latest` or Generic Tags:** All container image declarations MUST be pinned to specific semantic tags (e.g., `v1.2.7`) or specific image digests (SHAs).
* **Renovate Compatibility:** Always specify tags in a format that can be easily parsed and updated by Renovate.

---

## 5. Secret Hygiene & OpenBao Integration

To ensure maximum security and prevent plaintext secrets from entering the repository:

* **No Base64 Standard Secrets:** Standard Kubernetes `Secret` manifests containing raw base64 data are strictly prohibited.
* **ExternalSecrets Only:** All sensitive variables, keys, and credentials must be declared using `ExternalSecret` resources that fetch target values dynamically from OpenBao (via the `openbao-store` `ClusterSecretStore`).

---

## 6. Network Policy & Zero-Trust Architecture (Cilium)

The cluster operates on a **default-deny network policy** baseline. To allow workload communication, you must define explicit ingress/egress rules using `CiliumNetworkPolicy` resources.

### Pre-configured Global Clusterwide Policies

`apps/bootstrap/cilium/global-network-policies.yaml` already allows the following cluster-wide. Do **not** redefine these in workload policies:

1. **DNS Resolution:** Egress to CoreDNS (port `53` UDP/TCP in `kube-system`) for all endpoints.
2. **Health Probes:** Ingress from the `host` and `health` entities for kubelet liveness/readiness probes.
3. **Proxy Ingress (label + named port on the pod):**
   * `networking/expose-web-ui: "true"` with a container port named `"web-ui"`, or `networking/expose-http-api: "true"` with a port named `"http-api"`: ingress from the internal Envoy Gateway fleet.
   * Adding `networking/expose-dmz: "true"` to either of the above: also ingress from the DMZ Envoy Gateway fleet. Without it a public route is blocked.
4. **OIDC Client Hairpin Egress:** `networking/oidc-client: "true"`: egress to the internal proxies for `https://id.kerrlab.app` OIDC discovery and token exchange.

The Service and `HTTPRoute` must target the same named port. Selectors, ports and reference policies for every standard flow: `.context/flows/cilium-network-policies.md`.

### Choosing Egress Selectors

Prefer selectors that Cilium enforces entirely in eBPF, without a proxy:

* **`toEndpoints`** (label selectors) for in-cluster peers. `toServices` also works (selector-backed Services are translated to the backing pods, selector-less ones to the EndpointSlice IPs as CIDRs), but prefer labels. Don't use `toServices` for `default/kubernetes`.
* **`toCIDR`** for fixed external IPs, such as the NAS at `10.10.1.218`.
* **`toEntities`** for `kube-apiserver` (port `6443`; on control-plane nodes the host identity carries that label too) and `world`.
* `toCIDR`, `toEntities` and `toEndpoints` are all **L3 selectors**. Ports always come from `toPorts`.

Rules to keep in mind:

* **`toFQDNs` is also an L3 selector**: Cilium turns each learned IP into a CIDR identity. It only works together with a DNS rule (`toPorts.rules.dns`), which redirects every DNS query from the selected pods through the cilium-agent DNS proxy. That costs extra DNS latency, makes the pods' DNS depend on the agent being up (an agent restart causes a DNS hiccup), and churns identities for CDN-backed names. Without a DNS rule, a `toFQDNs` rule is inert: it silently matches nothing.
* **`toFQDNs` can't share an egress rule with any other L3 selector** (`toCIDR`, `toEndpoints`, ...). Cilium rejects the whole policy (`combining ToFQDNs and ToCIDR is not supported yet`). It must be its own rule.
* Use `toFQDNs` (plus a DNS rule) only for external hosts whose IPs aren't stable, such as GitHub, plugin catalogs, ACME or SaaS/CDN endpoints. The coarser alternative is `toEntities: world` with `toPorts: 443`, which needs no proxy.
* **L7 rules** redirect matched traffic to a proxy: Envoy for HTTP and Kafka, the cilium-agent DNS proxy for DNS. Use them only when you need path-, method- or name-level control.
* **Webhooks:** allow `fromEntities: kube-apiserver` on the pod's **real** container port (for example External Secrets uses `10250`, not `9443`).
* A policy whose only section is `ingress: []` (or `egress: []`) is rejected as invalid (it needs at least one non-empty `ingress`, `ingressDeny`, `egress` or `egressDeny`). Under default-deny, delete such a policy instead.
* After applying, check `kubectl get cnp,ccnp -A` for `Valid=False`. The `CiliumPolicyInvalid` alert fires on rejected policies.

---

## 7. Temporary ArgoCD Autosync Disabling for Debugging & Testing

When testing or debugging manual cluster edits (e.g. via `kubectl apply`), ArgoCD's `selfHeal` will automatically overwrite your test changes. To temporarily disable autosync during a debugging session:

1. **Locate the App-of-Apps Manifest:**
   Find the matching ApplicationSet in `apps/gitops/app-of-apps/` (e.g., `workloads-iot.yaml`, `workloads-media.yaml`).
2. **Comment out `automated` Sync Policy:**

   ```yaml
         syncPolicy:
           # automated:
           #   prune: true
           #   selfHeal: true
   ```

3. **Apply to Cluster:**

   ```bash
   kubectl apply -f apps/gitops/app-of-apps/<app-name>.yaml
   ```

4. **Perform Testing:** Run your `kubectl apply` commands for testing.
5. **Revert Local File:** Revert the `apps/gitops/app-of-apps/<app-name>.yaml` file back to its un-commented state so git remains clean.
6. **Post-Merge Cleanup (Only Upon Explicit User Confirmation):**
   Once testing is complete, the PR is merged, and the user explicitly requests to finalize/resume:
   * Switch to `master` and pull the latest changes (`git checkout master && git pull origin master`).
   * Re-apply the `app-of-apps` manifest (`kubectl apply -f apps/gitops/app-of-apps/<app-name>.yaml`) to restore ArgoCD automated sync in the cluster.

---

## 8. Infrastructure Changes & OpenTofu Workflow

Bare-metal node configurations and foundational Day-0 cluster bootstrapping are managed declaratively using OpenTofu in `infra/tofu/`.

### Architecture & Layer Boundaries

* **Layer 1 (`infra/tofu/talos/`):** Manages bare-metal Talos Linux node configurations (`lab-1`, `lab-2`, `lab-3`, `worker-1`), kernel parameters, hardware extensions via Talos Image Factory schematics (`image-factory-parameters.yaml`), network interfaces/VLANs, and automated offline disaster-recovery backups (`_output/`).
* **Layer 2 (`infra/tofu/bootstrap/`):** Bridges bare metal to GitOps. Manages the Day-0 `vaultwarden-credentials` secret (with `argocd.argoproj.io/sync-options: Prune=false` and `helm.sh/resource-policy: keep`), Cilium CNI, CoreDNS, External Secrets Operator, and ArgoCD root bootstrap enrollment.

### State & Secret Hygiene in Infrastructure

* **Client-Side State Encryption:** Both layers use a remote S3 backend on Cloudflare R2 with client-side AES-GCM encryption (`tofu_encryption_passphrase`). `apps/system/storage/tofu-sync` mirrors the state bucket to SeaweedFS on the NAS.
* **Never Commit State or Credentials:** `terraform.tfvars`, `*.tfvars.json`, `*.tfstate`, and `_output/` must remain git-ignored. Never stage or commit unencrypted state, credentials, or passphrases.
* **Variable Hygiene:** When adding or modifying input variables in `variables.tf`, always update the corresponding `terraform.tfvars.example` with safe, placeholder defaults.

### Modern Talos Configuration Standards

* **No Deprecated `.machine.files`:** Use dedicated Talos configuration documents:
  * `kind: HostnameConfig` for node hostnames.
  * `kind: CRICustomizationConfig` for container runtime settings (e.g. `20-customization`).
  * `kind: EtcFileConfig` for system configurations (e.g. `nfsmount.conf`).
* **Schematic Pinning:** When adding Talos system extensions, update `image-factory-parameters.yaml` so the schematic ID is dynamically computed and pinned.

### Validation & Testing Workflow

Before committing any changes under `infra/`:

1. **Format Code:**
   Ensure all OpenTofu configuration files conform to standard formatting:

   ```bash
   tofu fmt -check -recursive infra/tofu
   ```

   To automatically format:

   ```bash
   tofu fmt -recursive infra/tofu
   ```

2. **Offline Validation (No Backend/Credentials Required):**
   For any modified layer directory (e.g., `infra/tofu/talos`, `infra/tofu/bootstrap`):

   ```bash
   tofu -chdir=<layer-directory> init -backend=false
   tofu -chdir=<layer-directory> validate
   ```

3. **Execution Safety & Live Testing:**
   * Always run `tofu plan` first to review prospective diffs before proposing or executing an apply.
   * Do not run `tofu apply -auto-approve` without explicit human authorization, especially on bare-metal control plane nodes.
   * Upgrades to Talos OS or Kubernetes must be coordinated sequentially node-by-node, verifying etcd health and node readiness between updates.

---

## 9. Identity & Access Management (Pocket ID v3 & Envoy Gateway OIDC)

Authentication, user/group directory, and SSO across the cluster are centrally backed by **Pocket ID v3** (passkey-only OIDC Identity Provider at `https://id.kerrlab.app`, managed declaratively via `pocket-id-operator`), paired with **Envoy Gateway native OIDC** (`SecurityPolicy` with `mergeType: StrategicMerge`) for apps without native OIDC.

### Group Taxonomy & Lifecycle Tiers

The cluster operates on a hybrid two-layer RBAC model declared as `PocketIDUserGroup` CRDs in [`apps/system/security/pocket-id/user-groups.yaml`](apps/system/security/pocket-id/user-groups.yaml) (`spec.users` omitted so group memberships are managed in the Pocket ID UI):

1. **`administrators` (Platform Root):**
   * Infrastructure, OpenBao, Kubernetes `cluster-admin` (Headlamp), Argo CD, Longhorn, SeaweedFS Admin, and Pocket ID admin access.
   * Carries `customClaims: [{ key: "remote_groups", value: "administrators" }]` so `PocketIDClaimMappingPolicy/envoy-remote-groups` emits a plain-string `Remote-Groups` header for Launchpad.
2. **`privileged-users` (Global Power Users / Service Admins):**
   * Elevated admin/editor/superuser permissions inside workloads that support RBAC (e.g. RomM editor, Silo admin).
   * Authorized to access backend infrastructure, IoT dashboards, and media downloaders (*arr stack, Prowlarr, qBittorrent) via Envoy OIDC `privileged` tier.
3. **`users` (Standard Homelab Citizens):**
   * Default access to all general consumer workloads across `*.kerrlab.app` (recipes, media playback, Kaneo, Launchpad, etc.).
4. **`guests` (Default Unprivileged Tier):**
   * Default baseline group assigned upon new account creation. Denied access everywhere by default unless granted a scoped `app-<service>-users` group.
5. **`app-<service>-users` (Scoped Per-App Guest Entitlements):**
   * Grants a `guest` user access to a single specific application (e.g., `app-mealie-users`, `app-kaneo-users`, `app-romm-users`) without promoting them to global `users`.

### OIDC Client Registration Standards (`PocketIDOIDCClient`)

When integrating a workload via native OIDC:

1. **Declarative Client & Secret Management:**
   * Add `oidc-client.yaml` (`kind: PocketIDOIDCClient`) in the workload's own directory (or `apps/system/security/pocket-id/off-cluster-clients.yaml` for off-cluster services like OpenBao and Arcane).
   * `pocket-id-operator` reconciles the client in Pocket ID and automatically generates the Kubernetes `Secret` (`spec.secret.name`, with `spec.secret.keys` mapped to the env var names the app expects). No manual OpenBao entry is needed for OIDC client secrets.
   * Label the workload pod `networking/oidc-client: "true"` so the global CCNP allows hairpin OIDC discovery/token calls to `https://id.kerrlab.app`.
2. **Authorization Policies (`spec.allowedUserGroups`):**
   * **Admin Only:** `administrators` with `requiresReauthentication: true` (e.g. OpenBao, Headlamp, Argo CD, Arcane).
   * **Privileged Only:** `administrators`, `privileged-users` (e.g. Autobrr).
   * **Standard Workloads:** `administrators`, `privileged-users`, `users`, and `app-<service>-users` (declare `app-<service>-users` in `apps/system/security/pocket-id/user-groups.yaml`).
3. **Claims & Scopes:**
   * Request scopes `openid`, `profile`, `email`, `groups` (and `offline_access` when refresh tokens are required).
   * Pocket ID endpoints: authorization `https://id.kerrlab.app/authorize`, token `https://id.kerrlab.app/api/oidc/token`, userinfo `https://id.kerrlab.app/api/oidc/userinfo`, end-session `https://id.kerrlab.app/api/oidc/end-session`.

### Workload Role Mapping Hygiene

* **Do Not Restrict User Groups in App Config:** Avoid hardcoding single group restrictions inside app manifests (e.g. `OIDC_USER_GROUP: "users"`), as this rejects guests holding `app-<service>-users`. Let Pocket ID's `allowedUserGroups` gate admission at the SSO layer.
* **Map Elevated Groups:** Map `administrators` to in-app Admin/Owner, and `privileged-users` to in-app Admin/Editor where supported.

### Envoy Gateway Native OIDC Standards (`edge.kerrlab.app/auth-tier`)

* Gate routes that lack native OIDC by labeling the `HTTPRoute` with `edge.kerrlab.app/auth-tier: admin | privileged | users`.
* Register `https://<host>/oauth2/callback` in the namespace's matching `PocketIDOIDCClient` under `apps/system/networking/policies/oidc-auth/<namespace>/oidc-client.yaml`.
* Each `SecurityPolicy` (`pocketid-oidc-<tier>`) uses `mergeType: StrategicMerge` so CrowdSec stays active on DMZ routes, and calls `security/pocket-id:1411` directly via `backendRefs` (`zoneAware.preferLocal`) permitted by `oidc-auth/reference-grant.yaml`.
* Route and overlay blueprints: `.context/flows/ingress-and-auth.md`.
