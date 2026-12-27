# Domain: Security & Identity

Scope: `apps/system/security/`, the secret provider in `apps/bootstrap/external-secrets`,
the Envoy Gateway OIDC auth overlays in `apps/system/networking/policies`, and the
cluster-wide policy baselines. Pocket ID v3 (managed declaratively via `pocket-id-operator`)
covers both native OIDC clients and Envoy Gateway native OIDC route protection. Gateways and
the CrowdSec gateway policy are in networking.md.

## Apps

| App | Path | Namespace | Wave | Contracts | Upstream Dependencies & Notes |
|---|---|---|---|---|---|
| pocket-id | `apps/system/security/pocket-id` | security | - | Helm, HTTPRoute, BTP, CNP, ExtSecret, SvcMon, PromRule | Native passkey-only OIDC provider and user/group directory at `id.kerrlab.app`, runs as a DaemonSet (`PreferSameNode`) adopted by `pocket-id-operator` (2 replicas) via `PocketIDInstance.spec.external`, with declarative `PocketIDUserGroup` CRDs and off-cluster `PocketIDOIDCClient`s (`openbao`, `arcane`). Blocks `/api/admin` on DMZ (`HTTPRouteFilter`). Needs Postgres on the NAS (`fileBackend: database`) and SMTP. Secrets: OpenBao `security/pocket-id` |
| crowdsec | `apps/system/security/crowdsec` | security | - | Helm, HTTPRoute, CNP, ExtSecret, SvcMon, PromRule, CronJob | LAPI + agents, Envoy bouncer (`envoy-bouncer-*.yaml`, ext-auth backend of the DMZ gateway), blocklist mirror, UniFi bouncer/sync. Needs Postgres on the NAS. Consumers: `apps/system/networking/edge` (gateway policy) |
| policies | `apps/system/networking/policies` | iot, longhorn-system, media, tools | - | SecPol | Per-namespace `pocketid-oidc-<tier>` `SecurityPolicy` (`mergeType: StrategicMerge`) + `PocketIDOIDCClient` (`oidc-auth/`), `PocketIDClaimMappingPolicy` (`envoy-remote-groups` in `tools` for plain-string `Remote-Groups`), and `ReferenceGrant` (`oidc-auth-to-pocket-id`) into `security` |
| external-secrets | `apps/bootstrap/external-secrets` | external-secrets | - | Helm, CNP, SecretStore | Operator + `ClusterSecretStore` `openbao-store` (`openbao-cluster-secret-store.yaml`): OpenBao on the NAS, Kubernetes auth. Day-0 install by OpenTofu, then Argo. Every `ExternalSecret` in the repo depends on it |

## Zero-trust baselines

| Baseline | File |
|---|---|
| Network default-deny + label-driven allows (`networking/expose-*`, `networking/oidc-client`) | `apps/bootstrap/cilium/global-network-policies.yaml` |
| Pod Security level per namespace | `apps/bootstrap/namespaces/namespaces.yaml` |
| Envoy route policies must merge with gateway policies | `apps/system/networking/edge/admission-policy.yaml` |
| CrowdSec on every DMZ request | `apps/system/networking/edge/crowdsec-security-policy.yaml` |
| Pocket ID declarative RBAC groups (`administrators`, `privileged-users`, `users`, `guests`, `app-*-users`) | `apps/system/security/pocket-id/user-groups.yaml` |
| Rejected-policy and auth-coverage alerts | `apps/system/observability/prometheus/cilium-alerts.yaml`, `apps/system/observability/prometheus/envoy-gateway-alerts.yaml` |

Selector details: flows/cilium-network-policies.md.

## Auth consumers

Group taxonomy and the registration procedure are in AGENTS.md section 9. Edit points:

| Change | File |
|---|---|
| RBAC group definitions (and `remote_groups` custom claim) | `apps/system/security/pocket-id/user-groups.yaml` |
| Native OIDC client (in-cluster) | `oidc-client.yaml` (`PocketIDOIDCClient`) inside the workload's own directory |
| Native OIDC client (off-cluster) | `apps/system/security/pocket-id/off-cluster-clients.yaml` |
| Route-level Envoy OIDC tier (`edge.kerrlab.app/auth-tier`) | `apps/system/networking/policies/oidc-auth/<namespace>/` (add callback URL + namespace to `reference-grant.yaml`) |

| Mechanism | Downstream apps |
|---|---|
| Native OIDC (pod label `networking/oidc-client: "true"`) | argocd, headlamp, bar-assistant, mealie, autobrr, romm, nodecast-tv, fluxer, kaneo, penpot, miru, silo; off-cluster: openbao, arcane |
| Envoy OIDC, `privileged` tier (`administrators`, `privileged-users`) | prowlarr, qbittorrent, sonarr, radarr, bazarr, posterizarr, cross-seed, unpackerr, z2mqtt, go2rtc, matter-server |
| Envoy OIDC, `admin` tier (`administrators`, re-auth) | longhorn UI, seaweedfs-admin, umami |
| Envoy OIDC, `users` tier (`administrators`, `privileged-users`, `users`) | whoami, launchpad (apex domain) |

## Secret provider consumers

Every app whose Contracts column lists `ExtSecret` depends on `ClusterSecretStore`
`openbao-store`. OpenBao KV paths follow `<namespace-or-group>/<app>` (for example
`media/sonarr-tv`, `home/mealie`, `tools/kaneo`); shared paths:

| OpenBao path | Consumers |
|---|---|
| `platform/s3/backup-filers` | longhorn, tofu-sync, kaneo, penpot, silo |
| `platform/cloudflare`, `platform/zerossl` | cert-manager |
| `automation/renovate` | renovate, koshin |
| `media/kometa` | kometa, imagemaid |
| `telegram/bots`, `telegram/channels` | prometheus, agentic-ticket-proxy, kuroha, media-webhook-notifier |

Wiring details: flows/storage-and-secrets.md.
