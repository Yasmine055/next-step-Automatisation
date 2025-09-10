terraform {
  required_providers {
    vsphere = {
      source  = "vmware/vsphere"
      version = "~> 2.0"
    }
  }
}

provider "vsphere" {
  user                 = "administrator@vsphere.local"
  password             = "Kika@14402327++"
  vsphere_server       = "192.168.100.130"
  allow_unverified_ssl = true
}

# Variables communes pour l'infrastructure
variable "datacenter_name" {
  type        = string
  description = "The name of the datacenter"
}

variable "datastore_name" {
  type        = string
  description = "The name of the datastore"
}

variable "cluster_name" {
  type        = string
  description = "The name of the cluster"
}

variable "resource_pool_name" {
  type        = string
  description = "The name of the resource pool"
}

variable "network_name" {
  type        = string
  description = "The name of the network"
}

# Variable pour les VMs multiples (structure principale)
variable "vms" {
  type = map(object({
    name     = string
    num_cpus = number
    memory   = number
    guest_id = string
    disks = list(object({
      label            = string
      size_gb          = number
      thin_provisioned = bool
    }))
  }))
  description = "Map of VMs to create"
  default     = {}
}

# Variables de compatibilité pour une seule VM (optionnel)
variable "vm_name" {
  type        = string
  description = "The name of the virtual machine (single VM mode)"
  default     = ""
}

variable "num_cpus" {
  type        = number
  description = "The number of CPUs for the virtual machine (single VM mode)"
  default     = 1
}

variable "memory_mb" {
  type        = number
  description = "The amount of memory for the virtual machine in MB (single VM mode)"
  default     = 1024
}

variable "guest_id" {
  type        = string
  description = "The guest ID for the virtual machine (single VM mode)"
  default     = "otherLinux64Guest"
}

variable "disks" {
  type = list(object({
    label            = string
    size_gb          = number
    thin_provisioned = bool
  }))
  description = "A list of disks to create for the virtual machine (single VM mode)"
  default = [
    {
      label            = "disk0"
      size_gb          = 20
      thin_provisioned = true
    }
  ]
}

# ------------------------- 
# Datasources vCenter
# -------------------------
data "vsphere_datacenter" "dc" {
  name = var.datacenter_name
}

data "vsphere_datastore" "datastore" {
  name          = var.datastore_name
  datacenter_id = data.vsphere_datacenter.dc.id
}

data "vsphere_compute_cluster" "cluster" {
  name          = var.cluster_name
  datacenter_id = data.vsphere_datacenter.dc.id
}

data "vsphere_resource_pool" "pool" {
  name          = var.resource_pool_name
  datacenter_id = data.vsphere_datacenter.dc.id
}

data "vsphere_network" "network" {
  name          = var.network_name
  datacenter_id = data.vsphere_datacenter.dc.id
}

# ------------------------- 
# Création de VMs multiples
# -------------------------
resource "vsphere_virtual_machine" "vms" {
  for_each = var.vms

  name             = each.value.name
  resource_pool_id = data.vsphere_resource_pool.pool.id
  datastore_id     = data.vsphere_datastore.datastore.id

  # Configuration pour éviter les timeouts
  wait_for_guest_net_timeout = 0
  wait_for_guest_ip_timeout  = 0

  num_cpus = each.value.num_cpus
  memory   = each.value.memory
  guest_id = each.value.guest_id

  network_interface {
    network_id   = data.vsphere_network.network.id
    adapter_type = "vmxnet3"
  }

  dynamic "disk" {
    for_each = each.value.disks
    content {
      label            = disk.value.label
      size             = disk.value.size_gb
      thin_provisioned = disk.value.thin_provisioned
    }
  }

  # Ajout de tags pour identifier les VMs
  tags = ["terraform-managed", "batch-created"]
}

# ------------------------- 
# Outputs pour récupérer les informations des VMs créées
# -------------------------
output "vm_details" {
  description = "Details of all created VMs"
  value = {
    for k, v in vsphere_virtual_machine.vms : k => {
      name         = v.name
      id           = v.id
      uuid         = v.uuid
      memory       = v.memory
      num_cpus     = v.num_cpus
      guest_id     = v.guest_id
      power_state  = v.power_state
    }
  }
}

output "vm_names" {
  description = "Names of all created VMs"
  value       = [for vm in vsphere_virtual_machine.vms : vm.name]
}

output "vm_count" {
  description = "Total number of VMs created"
  value       = length(vsphere_virtual_machine.vms)
}