import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  TextField,
  Typography,
  Paper,
  IconButton,
  Alert,
  CircularProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Card,
  CardContent,
  Divider,
  Fade,
  Chip,
  FormControlLabel,
  Checkbox
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import ComputerIcon from '@mui/icons-material/Computer';
import CloudIcon from '@mui/icons-material/Cloud';
import StorageIcon from '@mui/icons-material/Storage';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import RemoveCircleIcon from '@mui/icons-material/RemoveCircle';
import Navbar from '../reseaux/navbar';

const defaultDisk = { label: '', size_gb: 20, thin_provisioned: true };

const VMProvisionForm = () => {
  const [form, setForm] = useState({
    vm_name: '',
    num_cpus: 2,
    memory_mb: 2048,
    os_key: 'other-linux-64',
    datacenter_name: '',
    datastore_name: '',
    cluster_name: '',
    resource_pool_name: '',
    network_name: '',
    disks: [{ ...defaultDisk }],
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const osOptions = [
    { value: 'ubuntu-64', label: 'Ubuntu 64-bit' },
    { value: 'debian-64', label: 'Debian 64-bit' },
    { value: 'centos-64', label: 'CentOS 64-bit' },
    { value: 'rhel-64', label: 'RHEL 64-bit' },
    { value: 'windows-10-64', label: 'Windows 10 64-bit' },
    { value: 'windows-2019-64', label: 'Windows Server 2019 64-bit' },
    { value: 'other-linux-64', label: 'Other Linux 64-bit' },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleNumberChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: Number(value) }));
  };

  const handleDiskChange = (idx, field, value) => {
    setForm((prev) => {
      const disks = prev.disks.map((d, i) =>
        i === idx ? { ...d, [field]: field === 'size_gb' ? Number(value) : value } : d
      );
      return { ...prev, disks };
    });
  };

  const addDisk = () => {
    setForm((prev) => ({
      ...prev,
      disks: [...prev.disks, { ...defaultDisk, label: `disk${prev.disks.length}` }]
    }));
  };

  const removeDisk = (idx) => {
    setForm((prev) => ({ ...prev, disks: prev.disks.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('http://localhost:5000/api/provision/vm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const contentType = res.headers.get('content-type') || '';
      let data;

      if (contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(`Réponse non JSON du serveur: ${text.slice(0, 200)}`);
      }

      if (!res.ok) {
        const detail = typeof data?.details === 'string' ? data.details : JSON.stringify(data?.details || '');
        throw new Error(`${data?.error || 'Echec'}${detail ? `: ${detail.slice(0, 1000)}` : ''}`);
      }

      // Redirection vers la liste des VMs avec un message de succès
      navigate('/vm/list', {
        state: {
          alert: {
            type: 'success',
            message: `VM "${form.vm_name}" créée avec succès!`,
            details: data.message || 'La machine virtuelle a été provisionnée correctement.'
          }
        }
      });

    } catch (err) {
      setError(`Erreur de création de la VM: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const isFormValid = () => {
    return form.vm_name &&
           form.datacenter_name &&
           form.datastore_name &&
           form.cluster_name &&
           form.resource_pool_name &&
           form.network_name;
  };

  return (
    <>
      <Navbar />
      <Box sx={{ backgroundColor: '#f5f5f5', minHeight: 'calc(100vh - 64px)', py: 4 }}>
        <Paper elevation={3} sx={{ p: 4, maxWidth: 1000, mx: 'auto', borderRadius: 3 }}>
          {/* Header */}
          <Box display="flex" alignItems="center" gap={2} mb={4}>
            <IconButton
              onClick={() => navigate(-1)}
              color="primary"
              sx={{
                backgroundColor: 'rgba(36, 135, 206, 0.1)',
                '&:hover': {
                  backgroundColor: 'rgba(36, 135, 206, 0.2)',
                }
              }}
            >
              <ArrowBackIcon />
            </IconButton>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h4" component="h1" sx={{ color: '#2487CE', fontWeight: 'bold', mb: 0.5 }}>
                Provisionner une machine virtuelle
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  Créez et configurez une nouvelle VM dans votre infrastructure vSphere
                </Typography>
                <Chip
                  label="Nouveau"
                  size="small"
                  sx={{
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    color: '#4CAF50',
                    fontWeight: 'medium'
                  }}
                />
              </Box>
            </Box>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 60,
                height: 60,
                backgroundColor: 'rgba(36, 135, 206, 0.1)',
                borderRadius: '50%',
              }}
            >
              <ComputerIcon sx={{ fontSize: 30, color: '#2487CE' }} />
            </Box>
          </Box>

          <Fade in={!!error}>
            <Box sx={{ mb: 3 }}>
              {error && (
                <Alert severity="error" sx={{ borderRadius: 2 }}>
                  {error}
                </Alert>
              )}
            </Box>
          </Fade>

          <form onSubmit={handleSubmit}>
            {/* VM Configuration Card */}
            <Card sx={{ mb: 4, borderRadius: 3, border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 40,
                      height: 40,
                      backgroundColor: 'rgba(36, 135, 206, 0.1)',
                      borderRadius: '50%',
                    }}
                  >
                    <ComputerIcon sx={{ fontSize: 20, color: '#2487CE' }} />
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#333' }}>
                    Configuration de la machine virtuelle
                  </Typography>
                </Box>
                <Divider sx={{ mb: 3 }} />
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Card sx={{ backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ p: 2 }}>
                      <TextField
                        fullWidth
                        label="Nom de la VM"
                        name="vm_name"
                        value={form.vm_name}
                        onChange={handleChange}
                        required
                        disabled={submitting}
                        placeholder="ex: ma-vm-test"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                            backgroundColor: 'white',
                            '&:hover fieldset': { borderColor: '#2487CE' },
                            '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                          }
                        }}
                      />
                    </CardContent>
                  </Card>
                  <Card sx={{ backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ p: 2 }}>
                      <TextField
                        fullWidth
                        label="CPU"
                        name="num_cpus"
                        type="number"
                        inputProps={{ min: 1 }}
                        value={form.num_cpus}
                        onChange={handleNumberChange}
                        required
                        disabled={submitting}
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                            backgroundColor: 'white',
                            '&:hover fieldset': { borderColor: '#2487CE' },
                            '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                          }
                        }}
                      />
                    </CardContent>
                  </Card>
                  <Card sx={{ backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ p: 2 }}>
                      <TextField
                        fullWidth
                        label="Mémoire (MB)"
                        name="memory_mb"
                        type="number"
                        inputProps={{ min: 256, step: 256 }}
                        value={form.memory_mb}
                        onChange={handleNumberChange}
                        required
                        disabled={submitting}
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                            backgroundColor: 'white',
                            '&:hover fieldset': { borderColor: '#2487CE' },
                            '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                          }
                        }}
                      />
                    </CardContent>
                  </Card>
                  <Card sx={{ backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ p: 2 }}>
                      <FormControl
                        fullWidth
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                            backgroundColor: 'white',
                            '&:hover fieldset': { borderColor: '#2487CE' },
                            '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                          }
                        }}
                      >
                        <InputLabel id="os-select-label">Système d'exploitation</InputLabel>
                        <Select
                          labelId="os-select-label"
                          name="os_key"
                          value={form.os_key}
                          onChange={handleChange}
                          label="Système d'exploitation"
                          disabled={submitting}
                        >
                          {osOptions.map((option) => (
                            <MenuItem key={option.value} value={option.value}>
                              {option.label}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </CardContent>
                  </Card>
                </Box>
              </CardContent>
            </Card>

            {/* Infrastructure vSphere Card */}
            <Card sx={{ mb: 4, borderRadius: 3, border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 40,
                      height: 40,
                      backgroundColor: 'rgba(36, 135, 206, 0.1)',
                      borderRadius: '50%',
                    }}
                  >
                    <CloudIcon sx={{ fontSize: 20, color: '#2487CE' }} />
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#333' }}>
                    Infrastructure vSphere
                  </Typography>
                </Box>
                <Divider sx={{ mb: 3 }} />
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Card sx={{ backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ p: 2 }}>
                      <TextField
                        fullWidth
                        label="Datacenter"
                        name="datacenter_name"
                        value={form.datacenter_name}
                        onChange={handleChange}
                        required
                        disabled={submitting}
                        placeholder="ex: Datacenter"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                            backgroundColor: 'white',
                            '&:hover fieldset': { borderColor: '#2487CE' },
                            '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                          }
                        }}
                      />
                    </CardContent>
                  </Card>
                  <Card sx={{ backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ p: 2 }}>
                      <TextField
                        fullWidth
                        label="Datastore"
                        name="datastore_name"
                        value={form.datastore_name}
                        onChange={handleChange}
                        required
                        disabled={submitting}
                        placeholder="ex: datastore1"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                            backgroundColor: 'white',
                            '&:hover fieldset': { borderColor: '#2487CE' },
                            '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                          }
                        }}
                      />
                    </CardContent>
                  </Card>
                  <Card sx={{ backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ p: 2 }}>
                      <TextField
                        fullWidth
                        label="Cluster"
                        name="cluster_name"
                        value={form.cluster_name}
                        onChange={handleChange}
                        required
                        disabled={submitting}
                        placeholder="ex: cluster1"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                            backgroundColor: 'white',
                            '&:hover fieldset': { borderColor: '#2487CE' },
                            '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                          }
                        }}
                      />
                    </CardContent>
                  </Card>
                  <Card sx={{ backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ p: 2 }}>
                      <TextField
                        fullWidth
                        label="Resource Pool"
                        name="resource_pool_name"
                        value={form.resource_pool_name}
                        onChange={handleChange}
                        required
                        disabled={submitting}
                        placeholder="ex: Resources"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                            backgroundColor: 'white',
                            '&:hover fieldset': { borderColor: '#2487CE' },
                            '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                          }
                        }}
                      />
                    </CardContent>
                  </Card>
                  <Card sx={{ backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ p: 2 }}>
                      <TextField
                        fullWidth
                        label="Réseau"
                        name="network_name"
                        value={form.network_name}
                        onChange={handleChange}
                        required
                        disabled={submitting}
                        placeholder="ex: VM Network"
                        sx={{
                          '& .MuiOutlinedInput-root': {
                            borderRadius: 2,
                            backgroundColor: 'white',
                            '&:hover fieldset': { borderColor: '#2487CE' },
                            '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                          }
                        }}
                      />
                    </CardContent>
                  </Card>
                </Box>
              </CardContent>
            </Card>

            {/* Disques Card */}
            <Card sx={{ mb: 4, borderRadius: 3, border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 40,
                      height: 40,
                      backgroundColor: 'rgba(36, 135, 206, 0.1)',
                      borderRadius: '50%',
                    }}
                  >
                    <StorageIcon sx={{ fontSize: 20, color: '#2487CE' }} />
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#333' }}>
                    Configuration des disques
                  </Typography>
                </Box>
                <Divider sx={{ mb: 3 }} />
                {form.disks.map((disk, idx) => (
                  <Card key={idx} sx={{ mb: 2, backgroundColor: '#f8f9fa', borderRadius: 2, border: '1px solid rgba(0,0,0,0.05)' }}>
                    <CardContent sx={{ p: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                          Disque {idx + 1}
                        </Typography>
                        {idx > 0 && (
                          <IconButton
                            onClick={() => removeDisk(idx)}
                            color="error"
                            size="small"
                            disabled={submitting}
                          >
                            <RemoveCircleIcon />
                          </IconButton>
                        )}
                      </Box>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <TextField
                          fullWidth
                          label="Label"
                          value={disk.label}
                          onChange={(e) => handleDiskChange(idx, 'label', e.target.value)}
                          placeholder={`disk${idx}`}
                          disabled={submitting}
                          sx={{
                            '& .MuiOutlinedInput-root': {
                              borderRadius: 2,
                              backgroundColor: 'white',
                              '&:hover fieldset': { borderColor: '#2487CE' },
                              '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                            }
                          }}
                        />
                        <TextField
                          fullWidth
                          label="Taille (GB)"
                          type="number"
                          inputProps={{ min: 1 }}
                          value={disk.size_gb}
                          onChange={(e) => handleDiskChange(idx, 'size_gb', e.target.value)}
                          disabled={submitting}
                          sx={{
                            '& .MuiOutlinedInput-root': {
                              borderRadius: 2,
                              backgroundColor: 'white',
                              '&:hover fieldset': { borderColor: '#2487CE' },
                              '&.Mui-focused fieldset': { borderColor: '#2487CE' },
                            }
                          }}
                        />
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={disk.thin_provisioned}
                              onChange={(e) => handleDiskChange(idx, 'thin_provisioned', e.target.checked)}
                              disabled={submitting}
                              sx={{
                                '&.Mui-checked': {
                                  color: '#2487CE',
                                }
                              }}
                            />
                          }
                          label="Thin Provisioned"
                        />
                      </Box>
                    </CardContent>
                  </Card>
                ))}
                <Button
                  onClick={addDisk}
                  startIcon={<AddCircleIcon />}
                  disabled={submitting}
                  sx={{
                    mt: 1,
                    borderRadius: 2,
                    color: '#2487CE',
                    '&:hover': {
                      backgroundColor: 'rgba(36, 135, 206, 0.1)',
                    }
                  }}
                >
                  Ajouter un disque
                </Button>
              </CardContent>
            </Card>

            {/* Submit Button */}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button
                variant="outlined"
                onClick={() => navigate(-1)}
                disabled={submitting}
                sx={{
                  borderRadius: 2,
                  px: 3,
                  py: 1.5,
                  borderColor: 'rgba(0, 0, 0, 0.23)',
                  color: 'text.secondary',
                  '&:hover': {
                    borderColor: 'rgba(0, 0, 0, 0.4)',
                    backgroundColor: 'rgba(0, 0, 0, 0.04)',
                  }
                }}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={submitting || !isFormValid()}
                startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                sx={{
                  borderRadius: 2,
                  px: 4,
                  py: 1.5,
                  backgroundColor: '#2487CE',
                  fontWeight: 'bold',
                  '&:hover': {
                    backgroundColor: '#1a6da8',
                  },
                  '&.Mui-disabled': {
                    backgroundColor: 'rgba(0, 0, 0, 0.12)',
                  }
                }}
              >
                {submitting ? 'Provisionnement...' : 'Provisionner la VM'}
              </Button>
            </Box>
          </form>
        </Paper>
      </Box>
    </>
  );
};

export default VMProvisionForm;
