# Flow: Ingress, TLS & Auth

**Envoy Gateway** is the cluster's sole edge proxy stack (Gateway API). Existing route files still carry `-eg` suffixes from the Traefik migration until a follow-up rename.

## Traffic path (Envoy Gateway)

```
LAN client ----> LB IP (pool edge-internal-pool) -> Envoy fleet "internal" -> HTTPRoute -> Service -> pod
Cloudflare ----> LB IP (pool edge-dmz-pool) ------> Envoy fleet "dmz" -----> HTTPRoute -> Service -> pod
                                                     \-> CrowdSec ext-auth (every DMZ request)
route labeled auth-tier --> SecurityPolicy oidc (+ jwt) --> Pocket ID (id.kerrlab.app) --> allow / redirect
```

## Shared resources

| Resource | File |
|---|---|
| `GatewayClass` `envoy` | `apps/system/networking/edge/gatewayclass.yaml` |
| Gateways `internal-gateway`, `external-gateway` and their listeners | `apps/system/networking/edge/gateways.yaml` |
| Proxy fleets (`EnvoyProxy` `internal`, `dmz`), LB pool binding | `apps/system/networking/edge/envoyproxies.yaml` |
| LB IP pools | `apps/bootstrap/cilium/ip-pools.yaml` |
| TLS certificates (wildcard + apex, issued by cert-manager) | `apps/system/networking/edge/certificates.yaml` |
| Issuers (DNS-01 via Cloudflare) | `apps/system/networking/cert-manager/zerossl-issuer-cf-solver.yaml` |
| HTTP -> HTTPS redirect | `apps/system/networking/edge/http-redirect.yaml` |
| Gateway defaults: timeouts, error pages | `apps/system/networking/edge/backend-traffic-policy.yaml`, `apps/system/networking/edge/error-pages` |
| Client TLS / headers / real-IP per listener | `apps/system/networking/edge/client-traffic-policies.yaml` |
| CrowdSec on the DMZ gateway | `apps/system/networking/edge/crowdsec-security-policy.yaml` |
| Guard: route-level policies must merge, not replace | `apps/system/networking/edge/admission-policy.yaml` |
| Envoy OIDC `SecurityPolicy` + `PocketIDOIDCClient` overlays | `apps/system/networking/policies/oidc-auth` |
| Pocket ID RBAC groups and off-cluster OIDC clients | `apps/system/security/pocket-id/` |

## Listeners (`parentRefs` targets, namespace `edge`)

| Gateway | `sectionName` | Hostname | Who may attach |
|---|---|---|---|
| `internal-gateway` | `websecure` | `*.kerrlab.app` | any namespace |
| `internal-gateway` | `websecure-apex` | apex domain | namespace `tools` only |
| `internal-gateway` | `plex` | plex host, dedicated port | namespace `media` only |
| `external-gateway` | `dmz` | `*.kerrlab.app` (Cloudflare mTLS) | any namespace |
| `external-gateway` | `plex` | plex host, dedicated port | namespace `media` only |
| `external-gateway` | `silo` | `silo.kerrlab.app` directly on `:443` | namespace `media` only |
| `external-gateway` | `miru-demo` | `demo.miru.hononeko.app` (Cloudflare AOP mTLS) | namespace `demo` only |

TLS terminates at the gateway; routes never reference certificates. A new hostname under the
wildcard needs no certificate work.

## Writing a route

| Need | Do |
|---|---|
| Internal route | `HTTPRoute` with `parentRefs: internal-gateway / edge / websecure`, backend = the app's Service. Example: `apps/workloads/media/prowlarr/http-route-eg.yaml` |
| Public (DMZ) route | Second `HTTPRoute` on `external-gateway / dmz` (`external-http-route-eg.yaml`), pod label `networking/expose-dmz`. Example: `apps/workloads/home/mealie/external-http-route-eg.yaml` |
| Rate limit on a public route | `BackendTrafficPolicy` targeting the route with `mergeType: StrategicMerge`. Example: `apps/workloads/home/mealie/rate-limit-eg.yaml` |
| Large uploads through the DMZ | Named route rule + `SecurityPolicy` on that `sectionName` without body inspection. Example: `apps/workloads/home/mealie/upload-exceptions-eg.yaml` |
| Scale-to-zero | Backend = `keda-add-ons-http-interceptor-proxy` in `networking` + an `HTTPScaledObject`. Example: `apps/workloads/tools/it-tools/http-route-eg.yaml` |

## Authentication options

| Mode | How | Example |
|---|---|---|
| Envoy OIDC (`auth-tier`) | Label the `HTTPRoute` with `edge.kerrlab.app/auth-tier: admin\|privileged\|users`, and add `https://<host>/oauth2/callback` to that namespace's `PocketIDOIDCClient` in `apps/system/networking/policies/oidc-auth/<ns>/oidc-client.yaml`. `SecurityPolicy` merges via `mergeType: StrategicMerge` (CrowdSec stays active on DMZ routes) | `apps/workloads/media/prowlarr/http-route-eg.yaml` |
| Envoy OIDC in a new namespace | Add a namespace directory under `apps/system/networking/policies/oidc-auth`, list it in `kustomization.yaml`, and add the namespace to `oidc-auth/reference-grant.yaml` | `apps/system/networking/policies/oidc-auth/media` |
| Native OIDC | Add a `PocketIDOIDCClient` (`oidc-client.yaml`) in the app's directory, reference its operator-generated Secret, and label the pod `networking/oidc-client: "true"`. Procedure: AGENTS.md section 9 | `apps/workloads/home/mealie` |
| None / app-native | Plain route, no label | `apps/workloads/home/miniflux` |

## Pitfalls

- Every Envoy OIDC `SecurityPolicy` sets `mergeType: StrategicMerge`, so CrowdSec remains active on DMZ routes (unlike upload-exception policies, which restate the bouncer without body inspection).
- Any route-level Envoy policy must set `mergeType`, or the admission policy rejects it (only `security/crowdsec-envoy-bouncer` upload exceptions may replace).
- An `edge.kerrlab.app/auth-tier` label without a matching `pocketid-oidc-<tier>` `SecurityPolicy` in that namespace is not enforced; `EnvoyOidcAuthPolicyMissing` in
  `apps/system/observability/prometheus/envoy-gateway-alerts.yaml` catches it.
- No `IngressRoute` objects exist in this repo (the `ingress-route*.yaml` files in
  `apps/bootstrap/argocd` contain `HTTPRoute`s). Do not introduce Traefik CRDs.
