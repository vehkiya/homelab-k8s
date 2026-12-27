# Domain: Networking & Edge

Scope: the CNI and DNS in `apps/bootstrap/`, and every controller in `apps/system/networking/`
(ApplicationSet `apps/gitops/app-of-apps/system-networking.yaml`, namespace = directory name
unless the `kustomization.yaml` overrides it). Blueprints: flows/ingress-and-auth.md,
flows/cilium-network-policies.md.

## Apps

| App | Path | Namespace | Wave | Contracts | Upstream Dependencies & Notes |
|---|---|---|---|---|---|
| cilium | `apps/bootstrap/cilium` | kube-system | - | Helm, CCNP | CNI in eBPF native-routing mode (no kube-proxy, WireGuard pod-to-pod encryption with `strictMode`, Geneve DSR dispatch), dual-stack IPv4/IPv6, LoadBalancer IPAM, BGP + L2 announcements. Its own Gateway API and ingress controller are disabled. Day-0 install by OpenTofu, then Argo. Settings: `values/values.yaml` |
| coredns | `apps/bootstrap/coredns` | kube-system | - | Helm, CNP | Cluster DNS plus an in-cluster zone for the lab domain; upstream forwarders in `values`. Its `network-policy.yaml` must list every upstream resolver |
| gateway-api | `apps/system/networking/gateway-api` | cluster-scoped | - | - | Gateway API CRDs (remote resource). CRD provider for every `HTTPRoute`/`Gateway` |
| envoy-gateway | `apps/system/networking/envoy-gateway` | envoy-gateway-system | - | Helm, CNP, SvcMon, PodMon | Controller (`extensionApis.enableBackend: true`, `enableLua: true`) + Envoy CRDs (`Backend`, `SecurityPolicy`, `BackendTrafficPolicy`, `ClientTrafficPolicy`, `EnvoyExtensionPolicy`, `EnvoyProxy`). `proxy-network-policy.yaml` is the proxy fleets' own allow-list: backends not covered by the global `web-ui`/`http-api` policies must be added there |
| edge | `apps/system/networking/edge` | edge | - | HTTPRoute, Gateway, SecPol, BTP | `GatewayClass` `envoy`, Gateways `internal-gateway` and `external-gateway` (`gateways.yaml`), wildcard + apex certs (`certificates.yaml`), CrowdSec on the DMZ gateway, gateway defaults, admission policy. Needs cert-manager, envoy-gateway, crowdsec |
| policies | `apps/system/networking/policies` | per overlay | - | SecPol | Per-namespace `pocketid-oidc-<tier>` `SecurityPolicy` overlays + `PocketIDOIDCClient`s + `ReferenceGrant` into `security`. See flows/ingress-and-auth.md |
| cert-manager | `apps/system/networking/cert-manager` | cert-manager | - | Helm, CNP, ExtSecret | `ClusterIssuer`s with Cloudflare DNS-01 (`zerossl-issuer-cf-solver.yaml`, `acme-issuer-cf-solver.yaml`). Secrets from OpenBao `platform/cloudflare`, `platform/zerossl` |
| keda | `apps/system/networking/keda` | networking | - | Helm, CNP | KEDA + HTTP add-on. Scale-to-zero apps route to Service `keda-add-ons-http-interceptor-proxy` in `networking`; `reference-grant.yaml` permits it |
| multus | `apps/system/networking/multus` | kube-system | - | - | Secondary pod networks (remote manifest + patches); the only `NetworkAttachmentDefinition` is `apps/workloads/iot/home-assistant/nad.yaml`, attached by home-assistant, go2rtc, matter-server, otbr |

Public traffic arrives through the DMZ gateway.

## Cilium datapath pointers

| Concern | File | Contract |
|---|---|---|
| LoadBalancer IPAM pools | `apps/bootstrap/cilium/ip-pools.yaml` | A Service picks a pool with the label `pool: <name>`; unlabeled Services fall into `internal-lb-pool`. Dedicated single-IP pools exist for each Envoy proxy fleet (`edge-internal-pool`, `edge-dmz-pool`); `dmz-lb-pool` serves other DMZ Services |
| BGP | `apps/bootstrap/cilium/bgp.yaml` | Peers with the UniFi gateway over IPv4 and IPv6 and advertises LoadBalancer IPs |
| L2 announcements | `apps/bootstrap/cilium/l2-announcements.yaml` | ARP for LoadBalancer IPs on the node bond interface, so same-subnet hosts reach them |
| Network policy baseline | `apps/bootstrap/cilium/global-network-policies.yaml` | Default-deny plus label-driven allows; see security.md |

## CRDs exposed to the cluster

| Provider | CRDs other apps use |
|---|---|
| cilium | `CiliumNetworkPolicy`, `CiliumClusterwideNetworkPolicy`, `CiliumLoadBalancerIPPool`, BGP and L2 announcement kinds |
| gateway-api | `Gateway`, `GatewayClass`, `HTTPRoute`, `ReferenceGrant` |
| envoy-gateway | `SecurityPolicy`, `BackendTrafficPolicy`, `ClientTrafficPolicy`, `EnvoyProxy`, `HTTPRouteFilter` |
| cert-manager | `Certificate`, `ClusterIssuer` |
| keda | `HTTPScaledObject` (HTTP add-on), `ScaledObject` |
| multus | `NetworkAttachmentDefinition` |

## Gateway listeners exposed

Envoy gateways live in namespace `edge` (`apps/system/networking/edge/gateways.yaml`).

| Gateway | `sectionName` | Serves | Routes may attach from |
|---|---|---|---|
| `internal-gateway` | `websecure` | wildcard hosts, LAN | any namespace |
| `internal-gateway` | `websecure-apex` | apex domain | `tools` |
| `internal-gateway` | `plex` | plex host on its own port | `media` |
| `internal-gateway` | `silo` | silo host directly on `:443` (SNI-split, HTTP/2 only) | `media` |
| `external-gateway` | `dmz` | wildcard hosts, public (Cloudflare mTLS) | any namespace |
| `external-gateway` | `plex` | plex host on its own port | `media` |
| `external-gateway` | `silo` | silo host directly on `:443` (SNI-split) | `media` |
| `external-gateway` | `miru-demo` | `demo.miru.hononeko.app` on `:443` (Cloudflare AOP mTLS) | `demo` |

## Dependency order

`cilium` -> `coredns` (Day-0) -> `gateway-api` (CRDs) -> `envoy-gateway` (controller + Envoy CRDs) and `cert-manager`
(certificates) -> `edge` (GatewayClass, Gateways, gateway-level policies) -> `policies`
(per-namespace Envoy OIDC auth) -> app `HTTPRoute`s. Sync-waves do not enforce this order.

## Where to change what

| Change | File |
|---|---|
| Gateway listener, hostname, allowed namespaces | `apps/system/networking/edge/gateways.yaml` |
| Certificate or new SAN | `apps/system/networking/edge/certificates.yaml` |
| Issuer / DNS-01 solver | `apps/system/networking/cert-manager/zerossl-issuer-cf-solver.yaml`, `apps/system/networking/cert-manager/acme-issuer-cf-solver.yaml` |
| Proxy fleet shape, LB pool binding | `apps/system/networking/edge/envoyproxies.yaml` |
| What the proxy fleets may reach or accept | `apps/system/networking/envoy-gateway/proxy-network-policy.yaml` |
| Gateway timeouts, error pages | `apps/system/networking/edge/backend-traffic-policy.yaml`, `apps/system/networking/edge/error-pages` |
| CrowdSec on the DMZ gateway | `apps/system/networking/edge/crowdsec-security-policy.yaml` |
| Envoy OIDC auth for a namespace | `apps/system/networking/policies/oidc-auth` |
| Scale-to-zero interceptor | `apps/system/networking/keda/kustomization.yaml`, `apps/system/networking/keda/reference-grant.yaml` |
| CoreDNS zones and forwarders | `apps/bootstrap/coredns/values` |

Step-by-step blueprints: flows/ingress-and-auth.md and flows/cilium-network-policies.md.
