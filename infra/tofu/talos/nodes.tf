locals {
  # Machine config contract, NOT the running Talos version (that is the
  # installer tag, var.talos_version). The cluster was built on v1.7; a newer
  # contract makes the provider emit multi-doc defaults (ResolverConfig with
  # hostDNS on, KubeCoreDNSConfig, KubeFlannelCNIConfig, UnattendedInstallConfig)
  # that contradict the patches below.
  config_contract = "v1.7"
}

data "talos_machine_configuration" "config" {
  for_each = var.nodes

  cluster_name       = var.cluster_name
  cluster_endpoint   = var.cluster_endpoint
  machine_type       = each.value.role
  machine_secrets    = local.machine_secrets
  talos_version      = local.config_contract
  kubernetes_version = var.kubernetes_version

  config_patches = [
    templatefile("${path.module}/templates/common.yaml.tftpl", {
      kubernetes_version = var.kubernetes_version
      max_pods           = var.max_pods
    }),
    templatefile("${path.module}/templates/${each.value.role}.yaml.tftpl", {
      hostname           = each.key
      node_ip            = each.value.ip
      ipv6               = each.value.ipv6
      vlan2_ip           = each.value.vlan2_ip
      driver             = each.value.nic_driver
      macs               = each.value.mac_addresses
      install_disk       = each.value.install_disk
      installer_image    = local.installer_image
      cluster_vip        = var.cluster_vip
      kubernetes_version = var.kubernetes_version
    })
  ]
}

data "talos_client_configuration" "this" {
  cluster_name         = var.cluster_name
  client_configuration = local.talos_client_config
  nodes                = [for k, v in var.nodes : v.ip]
  endpoints            = [var.cluster_vip]
}

locals {
  effective_dhi_username = var.dhi_username != "" ? var.dhi_username : var.docker_hub_username
  effective_dhi_token    = var.dhi_token != "" ? var.dhi_token : var.docker_hub_token

  effective_docker_hub_username = var.docker_hub_username != "" ? var.docker_hub_username : var.dhi_username
  effective_docker_hub_token    = var.docker_hub_token != "" ? var.docker_hub_token : var.dhi_token

  registry_auths = merge(
    var.extra_registry_auths,
    local.effective_dhi_username != "" && local.effective_dhi_token != "" ? {
      "dhi.io" = {
        username = local.effective_dhi_username
        password = local.effective_dhi_token
      }
    } : {},
    local.effective_docker_hub_username != "" && local.effective_docker_hub_token != "" ? {
      "docker.io" = {
        username = local.effective_docker_hub_username
        password = local.effective_docker_hub_token
      }
    } : {},
    var.ghcr_username != "" && var.ghcr_token != "" ? {
      "ghcr.io" = {
        username = var.ghcr_username
        password = var.ghcr_token
      }
    } : {}
  )

  registry_auth_documents = join("", [
    for host, creds in local.registry_auths : <<-DOC
---
apiVersion: v1alpha1
kind: RegistryAuthConfig
name: ${jsonencode(host)}
username: ${jsonencode(creds.username)}
password: ${jsonencode(creds.password)}
DOC
  ])

  base_custom_config_documents = <<-EOT
---
apiVersion: v1alpha1
kind: CRICustomizationConfig
name: 20-customization
content: |
  [plugins."io.containerd.cri.v1.images"]
    discard_unpacked_layers = false

  # Set cdi dirs to /var/ because default locations are not writeable in talos
  [plugins."io.containerd.cri.v1.runtime"]
    cdi_spec_dirs = ["/var/cdi/static", "/var/cdi/dynamic", "/var/run/cdi"]

  [plugins."io.containerd.cri.v1.runtime".containerd]
            default_runtime_name = "crun"
---
apiVersion: v1alpha1
kind: EtcFileConfig
name: nfsmount.conf
mode: 0644
contents: |
  # No hard/soft here: a global hard=True is appended after the per-mount
  # options and overrides soft/softerr on the PVs and Longhorn RWX mounts.
  # A hard mount whose server is gone hangs Talos' shutdown unmount forever.
  [ NFSMount_Global_Options ]
  nfsvers=4.1
  nconnect=16
  nodiratime=True
  noatime=True
---
apiVersion: v1alpha1
kind: DiskSMARTConfig
interval: 30m0s
---
apiVersion: v1alpha1
kind: FilesystemTrimConfig
interval: 168h0m0s
chunkSize: 1GiB
chunkDelay: 250ms
minLength: 1MiB
EOT

  nut_client_document = var.enable_nut_client ? (<<-EOT
---
apiVersion: v1alpha1
kind: ExtensionServiceConfig
name: nut-client
configFiles:
  - content: |
      # MONITOR <upsname>@<host> <powervalue> <username> <password> <type>
      MONITOR ${var.nut_ups_name}@${var.nut_host} 1 ${var.nut_user} ${var.nut_password} slave

      # Since Talos is immutable, we use the standard poweroff
      SHUTDOWNCMD "/sbin/poweroff"

      # Recommended timings for NAS-hosted UPS
      POLLFREQ 5
      POLLFREQALERT 1
      HOSTSYNC 15
      FINALDELAY 5

      # Do not treat an active UPS ALARM + comms loss as a dead UPS; only shut
      # down on genuine OB+LB / FSD signals so NAS reboots or driver blips
      # during a persistent alarm do not power off the cluster.
      ALARMCRITICAL 0
    mountPath: /usr/local/etc/nut/upsmon.conf
EOT
  ) : ""


  ethernet_offload_features = <<-EOT
features:
  rx-gro: true
  rx-hashing: true
  rx-lro: false
  tx-checksum-ip-generic: false
  tx-checksum-ipv6: false
  tx-nocache-copy: true
  tx-scatter-gather: false
  tx-tcp-ecn-segmentation: false
  tx-tcp-segmentation: false
  tx-tcp6-segmentation: false
EOT

  node_physical_nics = {
    "lab-1" = "enp0s20f0u3"
    "lab-2" = "enp0s20f0u3"
    "lab-3" = "enp0s20f0u1"
  }

  node_ethernet_documents = {
    for k, v in var.nodes : k => join("", concat(
      [
        <<-DOC
---
apiVersion: v1alpha1
kind: EthernetConfig
name: bond0
${local.ethernet_offload_features}
DOC
      ],
      lookup(local.node_physical_nics, k, null) != null ? [
        <<-DOC
---
apiVersion: v1alpha1
kind: EthernetConfig
name: ${local.node_physical_nics[k]}
${local.ethernet_offload_features}
DOC
      ] : []
    ))
  }

  custom_config_documents = "${local.base_custom_config_documents}${local.nut_client_document}${local.registry_auth_documents}"

  rendered_machine_configurations = {
    for k, v in var.nodes : k => "${data.talos_machine_configuration.config[k].machine_configuration}\n${local.custom_config_documents}${local.node_ethernet_documents[k]}"
  }
}

resource "talos_machine_configuration_apply" "node" {
  for_each = var.nodes

  node                        = each.value.ip
  client_configuration        = local.talos_client_config
  machine_configuration_input = local.rendered_machine_configurations[each.key]
  apply_mode                  = "no_reboot"
}
