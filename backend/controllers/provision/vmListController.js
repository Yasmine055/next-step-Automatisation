const { exec } = require("child_process");

// Liste toutes les VMs
const getVmList = (req, res) => {
  exec(`govc find . -type m`, (error, stdout, stderr) => {
    if (error) {
      return res.status(500).json({ error: stderr || error.message });
    }

    const vmPaths = stdout.trim().split("\n").filter(path => path);

    if (vmPaths.length === 0) {
      return res.json([]);
    }

    const vmDetails = [];
    let pending = vmPaths.length;

    vmPaths.forEach((vmPath) => {
      exec(`govc vm.info -json "${vmPath}"`, (err, out) => {
        if (!err) {
          try {
            const info = JSON.parse(out).VirtualMachines[0];
            vmDetails.push({
              name: info.Config.Name,
              cpu_count: info.Config.Hardware.NumCPU,
              memory_size_MiB: info.Config.Hardware.MemoryMB,
              power_state: info.Runtime.PowerState
            });
          } catch (e) {
            console.error("Parse error:", e);
          }
        }

        pending--;
        if (pending === 0) {
          res.json(vmDetails);
        }
      });
    });
  });
};

// Détails d'une VM spécifique
const getVmDetails = (req, res) => {
  const { vmName } = req.params;
  
  // D'abord, trouve le chemin complet de la VM
  exec(`govc find . -type m -name "${vmName}"`, (findError, findStdout, findStderr) => {
    if (findError) {
      return res.status(500).json({ error: findStderr || findError.message });
    }

    const vmPath = findStdout.trim();
    if (!vmPath) {
      return res.status(404).json({ error: `VM "${vmName}" non trouvée` });
    }

    // Récupère les informations détaillées
    exec(`govc vm.info -json "${vmPath}"`, (error, stdout, stderr) => {
      if (error) {
        return res.status(500).json({ error: stderr || error.message });
      }

      try {
        const info = JSON.parse(stdout).VirtualMachines[0];
        
        // Extrait les disques
        const disks = info.Config.Hardware.Device
          .filter(device => device.VirtualDisk)
          .map((disk, index) => ({
            label: disk.DeviceInfo.Label,
            capacity_gb: Math.round(disk.VirtualDisk.CapacityInKB / 1024 / 1024),
            thin_provisioned: disk.VirtualDisk.ThinProvisioned || false,
            datastore: disk.VirtualDisk.Backing?.Datastore?.Value || 'Non spécifié'
          }));

        // Extrait les adaptateurs réseau
        const network_adapters = info.Config.Hardware.Device
          .filter(device => device.VirtualEthernetCard)
          .map((adapter, index) => ({
            network_name: adapter.DeviceInfo.Summary || `Réseau ${index + 1}`,
            mac_address: adapter.VirtualEthernetCard.MacAddress,
            connected: adapter.VirtualEthernetCard.Connectable?.Connected || false,
            type: adapter.VirtualEthernetCard.constructor.name || 'Non spécifié'
          }));

        const details = {
          name: info.Config.Name,
          cpu_count: info.Config.Hardware.NumCPU,
          memory_size_MiB: info.Config.Hardware.MemoryMB,
          power_state: info.Runtime.PowerState,
          guest_os: info.Config.GuestFullName || 'Non spécifié',
          ip_address: info.Guest?.IpAddress || "Non disponible",
          tools_status: info.Guest?.ToolsStatus || "Non disponible",
          tools_version: info.Guest?.ToolsVersion || "Non disponible",
          hostname: info.Guest?.HostName || "Non disponible",
          uuid: info.Config.Uuid,
          instance_uuid: info.Config.InstanceUuid,
          boot_time: info.Runtime.BootTime || "Non disponible",
          uptime_seconds: info.Summary.QuickStats?.UptimeSeconds || 0,
          overall_cpu_usage: info.Summary.QuickStats?.OverallCpuUsage || 0,
          guest_memory_usage_mb: info.Summary.QuickStats?.GuestMemoryUsage || 0,
          datastore: info.Datastore?.[0]?.Value || "Non spécifié",
          folder: info.Parent?.Value || "Non spécifié",
          resource_pool: info.ResourcePool?.Value || "Non spécifié",
          disks: disks,
          network_adapters: network_adapters,
          hardware_version: info.Config.Version || "Non spécifié",
          cpu_reservation: info.Config.CpuAllocation?.Reservation || 0,
          memory_reservation: info.Config.MemoryAllocation?.Reservation || 0,
          annotation: info.Config.Annotation || "Aucune description"
        };

        res.json(details);
      } catch (e) {
        console.error("Parse error for VM details:", e);
        res.status(500).json({ error: "Erreur lors du parsing des données VM détaillées" });
      }
    });
  });
};

// Démarrer une VM
const startVm = (req, res) => {
  const { vmName } = req.params;
  
  exec(`govc vm.power -on "${vmName}"`, (error, stdout, stderr) => {
    if (error) {
      return res.status(500).json({ error: stderr || error.message });
    }
    res.json({ message: `VM ${vmName} démarrée avec succès` });
  });
};

// Arrêter une VM
const stopVm = (req, res) => {
  const { vmName } = req.params;
  
  exec(`govc vm.power -off "${vmName}"`, (error, stdout, stderr) => {
    if (error) {
      return res.status(500).json({ error: stderr || error.message });
    }
    res.json({ message: `VM ${vmName} arrêtée avec succès` });
  });
};

// Redémarrer une VM
const restartVm = (req, res) => {
  const { vmName } = req.params;
  
  exec(`govc vm.power -reset "${vmName}"`, (error, stdout, stderr) => {
    if (error) {
      return res.status(500).json({ error: stderr || error.message });
    }
    res.json({ message: `VM ${vmName} redémarrée avec succès` });
  });
};

// Supprimer une VM
const deleteVm = (req, res) => {
  const { vmName } = req.params;
  
  // D'abord arrêter la VM si elle est allumée
  exec(`govc vm.power -off "${vmName}"`, (powerError) => {
    // Ignore l'erreur si la VM est déjà éteinte
    // Procéder à la suppression
    exec(`govc vm.destroy "${vmName}"`, (error, stdout, stderr) => {
      if (error) {
        return res.status(500).json({ error: stderr || error.message });
      }
      res.json({ message: `VM ${vmName} supprimée avec succès` });
    });
  });
};

// Modifier une VM (CPU et RAM)
const updateVm = (req, res) => {
  const { vmName } = req.params;
  const { cpu_count, memory_size_MiB } = req.body;
  
  if (!cpu_count && !memory_size_MiB) {
    return res.status(400).json({ error: "Au moins un paramètre (cpu_count ou memory_size_MiB) doit être fourni" });
  }

  // Construire la commande de modification
  let command = `govc vm.change -vm="${vmName}"`;
  
  if (cpu_count) {
    command += ` -c=${cpu_count}`;
  }
  
  if (memory_size_MiB) {
    command += ` -m=${memory_size_MiB}`;
  }

  exec(command, (error, stdout, stderr) => {
    if (error) {
      return res.status(500).json({ error: stderr || error.message });
    }
    res.json({ 
      message: `VM ${vmName} modifiée avec succès`,
      updated: {
        ...(cpu_count && { cpu_count }),
        ...(memory_size_MiB && { memory_size_MiB })
      }
    });
  });
};

module.exports = { 
  getVmList, 
  getVmDetails, 
  startVm, 
  stopVm, 
  restartVm, 
  deleteVm, 
  updateVm 
};