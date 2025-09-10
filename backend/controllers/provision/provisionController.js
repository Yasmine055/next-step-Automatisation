const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { v4: uuidv4 } = require('uuid');
const fse = require('fs-extra'); // npm install fs-extra

// Mapping OS → guest_id
const OS_GUEST_ID_MAP = {
  'ubuntu-64': 'ubuntu64Guest',
  'debian-64': 'debian10_64Guest',
  'centos-64': 'centos7_64Guest',
  'rhel-64': 'rhel7_64Guest',
  'windows-10-64': 'windows9_64Guest',
  'windows-2019-64': 'windows2019srv_64Guest',
  'other-linux-64': 'otherLinux64Guest',
};

// Exécute une commande shell et retourne stdout/stderr
function runCmd(command, args, options) {
  return new Promise((resolve) => {
    const child = spawn(command, args, options);
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

// Supprime les fichiers de lock Terraform
function cleanupLockFiles(directory) {
  try {
    const lockFiles = [
      '.terraform.lock.hcl',
      'terraform.tfstate.lock.info',
      '.terraform.tfstate.lock.info'
    ];
    
    lockFiles.forEach(lockFile => {
      const lockPath = path.join(directory, lockFile);
      if (fs.existsSync(lockPath)) {
        try {
          fs.unlinkSync(lockPath);
          console.log(`Removed stale lock file: ${lockFile}`);
        } catch (err) {
          console.warn(`Could not remove lock file ${lockFile}:`, err.message);
        }
      }
    });
  } catch (err) {
    console.warn('Error during lock file cleanup:', err.message);
  }
}

// Attend la libération des fichiers de lock
async function waitForLockRelease(directory, maxWaitMs = 30000) {
  const lockFiles = [
    'terraform.tfstate.lock.info',
    '.terraform.tfstate.lock.info'
  ];
  
  const startTime = Date.now();
  
  while (Date.now() - startTime < maxWaitMs) {
    const locksExist = lockFiles.some(lockFile => 
      fs.existsSync(path.join(directory, lockFile))
    );
    
    if (!locksExist) return true;
    
    console.log('Waiting for Terraform lock to be released...');
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  return false;
}

// Fonction pour provisionner une seule VM (pour compatibilité)
exports.provisionVm = async (req, res) => {
  let jobDir = null;
  
  try {
    const {
      vm_name,
      num_cpus,
      memory_mb,
      os_key,
      guest_id,
      datacenter_name,
      datastore_name,
      cluster_name,
      resource_pool_name,
      network_name,
      disks = [],
    } = req.body || {};

    if (
      !vm_name ||
      !num_cpus ||
      !memory_mb ||
      !datacenter_name ||
      !datastore_name ||
      !cluster_name ||
      !resource_pool_name ||
      !network_name
    ) {
      return res.status(400).json({
        error: 'Champs requis manquants. Assurez-vous de fournir vm_name, num_cpus, memory_mb, datacenter_name, datastore_name, cluster_name, resource_pool_name, network_name.',
      });
    }

    const resolvedGuestId =
      guest_id || (os_key ? OS_GUEST_ID_MAP[os_key] : null) || 'otherLinux64Guest';

    // Convertit la VM unique en format multiple
    const vmKey = vm_name.replace(/[^a-zA-Z0-9_]/g, '_');
    const vmMap = {};
    vmMap[vmKey] = {
      name: vm_name,
      num_cpus: Number(num_cpus),
      memory: Number(memory_mb),
      guest_id: resolvedGuestId,
      disks: (Array.isArray(disks) ? disks : []).map((d, idx) => ({
        label: d.label || `disk${idx}`,
        size_gb: Number(d.size_gb || d.size || 20),
        thin_provisioned: typeof d.thin_provisioned === 'boolean' ? d.thin_provisioned : true,
      }))
    };

    // Prépare les variables Terraform
    const tfVars = {
      datacenter_name,
      datastore_name,
      cluster_name,
      resource_pool_name,
      network_name,
      vms: vmMap
    };

    // Chemin exact vers le dossier infra
    const infraDir = path.resolve(__dirname, '../../../infra');
    if (!fs.existsSync(infraDir)) {
      return res.status(500).json({ error: `Dossier infra non trouvé: ${infraDir}` });
    }

    const tfFiles = fs.readdirSync(infraDir).filter(f => f.endsWith('.tf'));
    if (!tfFiles.length) {
      return res.status(500).json({ error: 'Aucun fichier .tf trouvé dans le dossier infra.' });
    }

    const tmpBase = path.join(infraDir, 'tmp');
    if (!fs.existsSync(tmpBase)) fs.mkdirSync(tmpBase, { recursive: true });

    const jobId = uuidv4();
    jobDir = path.join(tmpBase, jobId);
    fs.mkdirSync(jobDir);

    cleanupLockFiles(infraDir);

    // Copie des fichiers .tf
    for (const file of tfFiles) {
      fse.copySync(path.join(infraDir, file), path.join(jobDir, file));
    }

    const lockHclPath = path.join(infraDir, '.terraform.lock.hcl');
    if (fs.existsSync(lockHclPath)) {
      fse.copySync(lockHclPath, path.join(jobDir, '.terraform.lock.hcl'));
    }

    // Crée le fichier tfvars.json
    const tfvarsPath = path.join(jobDir, 'terraform.tfvars.json');
    fs.writeFileSync(tfvarsPath, JSON.stringify(tfVars, null, 2), 'utf-8');

    const lockReleased = await waitForLockRelease(jobDir);
    if (!lockReleased) {
      console.warn('Lock files still present, attempting cleanup');
      cleanupLockFiles(jobDir);
    }

    // Terraform init
    const initResult = await runCmd('terraform', ['init', '-input=false', '-reconfigure', '-force-copy'], {
      cwd: jobDir,
      shell: false,
      env: { ...process.env, TF_CLI_ARGS: '-no-color', TF_INPUT: 'false' }
    });

    if (initResult.code !== 0) {
      console.error('Terraform init failed:', initResult.stderr);
      return res.status(500).json({ error: 'Echec terraform init', details: initResult.stderr || initResult.stdout });
    }

    // Terraform apply
    const applyArgs = ['apply', '-auto-approve', '-input=false', '-no-color', `-var-file=${tfvarsPath}`];
    const applyResult = await runCmd('terraform', applyArgs, {
      cwd: jobDir,
      shell: false,
      env: { ...process.env, TF_CLI_ARGS: '-no-color', TF_INPUT: 'false' }
    });

    if (applyResult.code !== 0) {
      console.error('Terraform apply failed:', applyResult.stderr);
      return res.status(500).json({ error: 'Echec terraform apply', details: applyResult.stderr || applyResult.stdout });
    }

    return res.json({ message: 'Provisionnement lancé avec succès', output: applyResult.stdout, jobId });

  } catch (err) {
    console.error('Provision error:', err);
    return res.status(500).json({ error: 'Erreur serveur', details: err?.message });
  } finally {
    // Nettoyage du dossier temporaire
    if (jobDir && fs.existsSync(jobDir)) {
      try {
        cleanupLockFiles(jobDir);
        fse.removeSync(jobDir);
      } catch (cleanupErr) {
        console.warn('Could not clean up job directory:', cleanupErr.message);
      }
    }
  }
};

// Nouvelle fonction pour provisionner plusieurs VMs
exports.provisionMultipleVms = async (req, res) => {
  let jobDir = null;
  
  try {
    const {
      vms = [],
      datacenter_name,
      datastore_name,
      cluster_name,
      resource_pool_name,
      network_name,
    } = req.body || {};

    // Validation des paramètres communs
    if (
      !datacenter_name ||
      !datastore_name ||
      !cluster_name ||
      !resource_pool_name ||
      !network_name
    ) {
      return res.status(400).json({
        error: 'Paramètres communs manquants. Assurez-vous de fournir datacenter_name, datastore_name, cluster_name, resource_pool_name, network_name.',
      });
    }

    // Validation des VMs
    if (!Array.isArray(vms) || vms.length === 0) {
      return res.status(400).json({
        error: 'Le tableau "vms" est requis et doit contenir au moins une VM.',
      });
    }

    // Validation de chaque VM
    for (let i = 0; i < vms.length; i++) {
      const vm = vms[i];
      if (!vm.vm_name || !vm.num_cpus || !vm.memory_mb) {
        return res.status(400).json({
          error: `VM ${i + 1}: vm_name, num_cpus et memory_mb sont requis.`,
        });
      }
    }

    // Prépare la map des VMs pour Terraform
    const vmMap = {};
    
    vms.forEach((vm, index) => {
      const resolvedGuestId = vm.guest_id || 
        (vm.os_key ? OS_GUEST_ID_MAP[vm.os_key] : null) || 
        'otherLinux64Guest';

      // Clé unique pour chaque VM
      const vmKey = vm.vm_name.replace(/[^a-zA-Z0-9_]/g, '_') + '_' + index;
      
      vmMap[vmKey] = {
        name: vm.vm_name,
        num_cpus: Number(vm.num_cpus),
        memory: Number(vm.memory_mb),
        guest_id: resolvedGuestId,
        disks: (Array.isArray(vm.disks) ? vm.disks : []).map((d, idx) => ({
          label: d.label || `disk${idx}`,
          size_gb: Number(d.size_gb || d.size || 20),
          thin_provisioned: typeof d.thin_provisioned === 'boolean' ? d.thin_provisioned : true,
        }))
      };
    });

    // Prépare les variables Terraform
    const tfVars = {
      datacenter_name,
      datastore_name,
      cluster_name,
      resource_pool_name,
      network_name,
      vms: vmMap
    };

    // Chemin exact vers le dossier infra
    const infraDir = path.resolve(__dirname, '../../../infra');
    if (!fs.existsSync(infraDir)) {
      return res.status(500).json({ error: `Dossier infra non trouvé: ${infraDir}` });
    }

    const tfFiles = fs.readdirSync(infraDir).filter(f => f.endsWith('.tf'));
    if (!tfFiles.length) {
      return res.status(500).json({ error: 'Aucun fichier .tf trouvé dans le dossier infra.' });
    }

    const tmpBase = path.join(infraDir, 'tmp');
    if (!fs.existsSync(tmpBase)) fs.mkdirSync(tmpBase, { recursive: true });

    const jobId = uuidv4();
    jobDir = path.join(tmpBase, jobId);
    fs.mkdirSync(jobDir);

    cleanupLockFiles(infraDir);

    // Copie des fichiers .tf
    for (const file of tfFiles) {
      fse.copySync(path.join(infraDir, file), path.join(jobDir, file));
    }

    const lockHclPath = path.join(infraDir, '.terraform.lock.hcl');
    if (fs.existsSync(lockHclPath)) {
      fse.copySync(lockHclPath, path.join(jobDir, '.terraform.lock.hcl'));
    }

    // Crée le fichier tfvars.json
    const tfvarsPath = path.join(jobDir, 'terraform.tfvars.json');
    fs.writeFileSync(tfvarsPath, JSON.stringify(tfVars, null, 2), 'utf-8');

    console.log(`Terraform variables for ${vms.length} VMs:`, JSON.stringify(tfVars, null, 2));

    const lockReleased = await waitForLockRelease(jobDir);
    if (!lockReleased) {
      console.warn('Lock files still present, attempting cleanup');
      cleanupLockFiles(jobDir);
    }

    // Terraform init
    const initResult = await runCmd('terraform', ['init', '-input=false', '-reconfigure', '-force-copy'], {
      cwd: jobDir,
      shell: false,
      env: { ...process.env, TF_CLI_ARGS: '-no-color', TF_INPUT: 'false' }
    });

    if (initResult.code !== 0) {
      console.error('Terraform init failed:', initResult.stderr);
      return res.status(500).json({ error: 'Echec terraform init', details: initResult.stderr || initResult.stdout });
    }

    // Terraform plan (optionnel, pour debug)
    console.log('Running terraform plan...');
    const planResult = await runCmd('terraform', ['plan', '-input=false', '-no-color', `-var-file=${tfvarsPath}`], {
      cwd: jobDir,
      shell: false,
      env: { ...process.env, TF_CLI_ARGS: '-no-color', TF_INPUT: 'false' }
    });

    console.log('Plan output:', planResult.stdout);
    if (planResult.stderr) console.log('Plan stderr:', planResult.stderr);

    // Terraform apply
    const applyArgs = ['apply', '-auto-approve', '-input=false', '-no-color', `-var-file=${tfvarsPath}`];
    const applyResult = await runCmd('terraform', applyArgs, {
      cwd: jobDir,
      shell: false,
      env: { ...process.env, TF_CLI_ARGS: '-no-color', TF_INPUT: 'false' }
    });

    if (applyResult.code !== 0) {
      console.error('Terraform apply failed:', applyResult.stderr);
      return res.status(500).json({ 
        error: 'Echec terraform apply', 
        details: applyResult.stderr || applyResult.stdout,
        planOutput: planResult.stdout 
      });
    }

    return res.json({ 
      message: `Provisionnement de ${vms.length} VM(s) lancé avec succès`, 
      output: applyResult.stdout, 
      jobId,
      vmsCreated: Object.keys(vmMap)
    });

  } catch (err) {
    console.error('Provision error:', err);
    return res.status(500).json({ error: 'Erreur serveur', details: err?.message });
  } finally {
    // Nettoyage du dossier temporaire
    if (jobDir && fs.existsSync(jobDir)) {
      try {
        cleanupLockFiles(jobDir);
        fse.removeSync(jobDir);
      } catch (cleanupErr) {
        console.warn('Could not clean up job directory:', cleanupErr.message);
      }
    }
  }
};

// Fonction utilitaire pour créer des VMs en lot avec des configurations similaires
exports.provisionVmBatch = async (req, res) => {
  try {
    const {
      base_vm_name,
      count,
      num_cpus,
      memory_mb,
      os_key,
      guest_id,
      disks = [],
      datacenter_name,
      datastore_name,
      cluster_name,
      resource_pool_name,
      network_name,
    } = req.body || {};

    if (!base_vm_name || !count || count < 1) {
      return res.status(400).json({
        error: 'base_vm_name et count (> 0) sont requis pour le provisionnement en lot.',
      });
    }

    // Génère plusieurs VMs avec des noms séquentiels
    const vms = [];
    for (let i = 1; i <= count; i++) {
      vms.push({
        vm_name: `${base_vm_name}-${i.toString().padStart(2, '0')}`,
        num_cpus,
        memory_mb,
        os_key,
        guest_id,
        disks
      });
    }

    // Appelle la fonction de provisionnement multiple
    return await exports.provisionMultipleVms({
      body: {
        vms,
        datacenter_name,
        datastore_name,
        cluster_name,
        resource_pool_name,
        network_name
      }
    }, res);

  } catch (err) {
    console.error('Batch provision error:', err);
    return res.status(500).json({ error: 'Erreur serveur', details: err?.message });
  }
};