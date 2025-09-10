import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Chip,
  Button,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Fade,
  Slide
} from "@mui/material";
import {
  ArrowBack,
  Computer,
  Memory,
  Storage,
  Edit as EditIcon,
  ExpandMore as ExpandMoreIcon,
  Power,
  PowerOff,
  RestartAlt,
  Save as SaveIcon,
  Close as CloseIcon
} from "@mui/icons-material";
import Navbar from "../reseaux/navbar";
import { Accordion, AccordionSummary, AccordionDetails } from "@mui/material";

const VMDetails = () => {
  const { vmName } = useParams();
  const navigate = useNavigate();
  const [vmDetails, setVmDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [editDialog, setEditDialog] = useState({
    open: false,
    cpu_count: "",
    memory_size_MiB: "",
    guest_os: "",
    annotation: "",
    hardware_version: "",
    cpu_reservation: "",
    memory_reservation: "",
    disks: [],
    network_adapters: []
  });

  useEffect(() => {
    loadVMDetails();
  }, [vmName]);

  const loadVMDetails = () => {
    setLoading(true);
    fetch(`http://localhost:5000/api/vms/${encodeURIComponent(vmName)}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Erreur ${res.status}: VM non trouvée`);
        }
        return res.json();
      })
      .then((data) => {
        setVmDetails(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  const handleBack = () => {
    navigate('/vm/list');
  };

  const getPowerStateColor = (state) => {
    switch (state) {
      case 'poweredOn': return 'success';
      case 'poweredOff': return 'error';
      case 'suspended': return 'warning';
      default: return 'default';
    }
  };

  const getPowerStateLabel = (state) => {
    switch (state) {
      case 'poweredOn': return 'POWERED ON';
      case 'poweredOff': return 'POWERED ON';
      case 'suspended': return 'SUSPENDED';
      default: return state;
    }
  };

  const handlePowerAction = async (action) => {
    setActionLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/vms/${encodeURIComponent(vmName)}/${action}`, {
        method: 'POST'
      });
      const result = await response.json();
      if (response.ok) {
        alert(result.message);
        loadVMDetails();
      } else {
        alert(result.error);
      }
    } catch (err) {
      alert("Erreur: " + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditClick = () => {
    setEditDialog({
      open: true,
      cpu_count: vmDetails.cpu_count.toString(),
      memory_size_MiB: vmDetails.memory_size_MiB.toString(),
      guest_os: vmDetails.guest_os || "",
      annotation: vmDetails.annotation || "",
      hardware_version: vmDetails.hardware_version || "",
      cpu_reservation: vmDetails.cpu_reservation?.toString() || "0",
      memory_reservation: vmDetails.memory_reservation?.toString() || "0",
      disks: vmDetails.disks || [],
      network_adapters: vmDetails.network_adapters || []
    });
  };

  const handleEditConfirm = async () => {
    setActionLoading(true);
    try {
      const updateData = {
        cpu_count: parseInt(editDialog.cpu_count),
        memory_size_MiB: parseInt(editDialog.memory_size_MiB),
        annotation: editDialog.annotation,
        cpu_reservation: parseInt(editDialog.cpu_reservation) || 0,
        memory_reservation: parseInt(editDialog.memory_reservation) || 0
      };
      const response = await fetch(`http://localhost:5000/api/vms/${encodeURIComponent(vmName)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });
      if (response.ok) {
        setEditDialog({ ...editDialog, open: false });
        loadVMDetails();
        setError(null);
        alert("VM modifiée avec succès !");
      } else {
        const errorData = await response.json();
        setError(`Erreur lors de la modification: ${errorData.error}`);
      }
    } catch (err) {
      setError(`Erreur de connexion: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#D8E0EC' }}>
        <Navbar />
        <Box sx={{
          p: 4,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flex: 1,
        }}>
          <Box sx={{ textAlign: 'center' }}>
            <CircularProgress size={60} sx={{ color: '#10376C', mb: 2 }} />
            <Typography color="#10376C" variant="h6">Chargement des détails...</Typography>
          </Box>
        </Box>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#D8E0EC' }}>
        <Navbar />
        <Box sx={{
          p: 4,
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Paper sx={{ p: 4, borderRadius: 3, maxWidth: 500, backgroundColor: 'white', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)' }}>
            <Alert severity="error" sx={{ borderRadius: 2, mb: 3 }}>{error}</Alert>
            <Button
              onClick={handleBack}
              variant="contained"
              startIcon={<ArrowBack />}
              fullWidth
              sx={{
                background: '#10376C',
                borderRadius: 2,
                py: 1.5,
                fontWeight: 'bold',
                '&:hover': {
                  background: '#0B2A52',
                }
              }}
            >
              Retour à la liste
            </Button>
          </Paper>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#D8E0EC' }}>
      <Navbar />
      <Box sx={{ flex: 1, py: 4 }}>
        <Box sx={{ maxWidth: '1400px', margin: '0 auto', padding: '0 24px' }}>
          <Fade in timeout={600}>
            <Box>
              <Button
                onClick={handleBack}
                startIcon={<ArrowBack />}
                sx={{
                  color: '#10376C',
                  mb: 3,
                  borderRadius: 2,
                  px: 3,
                  py: 1,
                  backgroundColor: 'rgba(16, 55, 108, 0.1)',
                  border: '1px solid rgba(16, 55, 108, 0.3)',
                  '&:hover': {
                    backgroundColor: 'rgba(16, 55, 108, 0.2)',
                  },
                }}
              >
                Retour à la liste
              </Button>
              <Paper sx={{
                p: 4,
                borderRadius: 3,
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                background: 'rgba(255, 255, 255, 0.95)',
                border: '1px solid rgba(0, 0, 0, 0.05)',
              }}>
                <Box sx={{
                  background: '#2487CE',
                  borderRadius: 3,
                  p: 3,
                  mb: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  color: 'white'
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Box sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 70,
                      height: 70,
                      backgroundColor: 'rgba(255, 255, 255, 0.15)',
                      borderRadius: '50%',
                      mr: 3,
                    }}>
                      <Computer sx={{ fontSize: 35 }} />
                    </Box>
                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: "bold", mb: 1 }}>
                        {vmDetails.name}
                      </Typography>
                      <Chip
                        label={getPowerStateLabel(vmDetails.power_state)}
                        sx={{
                          fontWeight: 'bold',
                          fontSize: '0.9rem',
                          height: 30,
                          backgroundColor: vmDetails.power_state === 'poweredOn'
                            ? 'rgba(76, 175, 80, 0.9)'
                            : vmDetails.power_state === 'poweredOff'
                            ? 'rgba(244, 67, 54, 0.9)'
                            : 'rgba(255, 152, 0, 0.9)',
                          color: 'white'
                        }}
                      />
                    </Box>
                  </Box>
                  <Button
                    variant="contained"
                    startIcon={<EditIcon />}
                    onClick={handleEditClick}
                    sx={{
                      backgroundColor: 'rgba(255, 255, 255, 0.2)',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      borderRadius: 2,
                      px: 3,
                      py: 1,
                      fontWeight: 'bold',
                      '&:hover': {
                        backgroundColor: 'rgba(255, 255, 255, 0.3)',
                      },
                    }}
                  >
                    Modifier
                  </Button>
                </Box>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Card sx={{
                      height: '100%',
                      borderRadius: 2,
                      background: 'rgba(255, 255, 255, 0.8)',
                      border: '1px solid rgba(0, 0, 0, 0.05)',
                      boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
                      }
                    }}>
                      <CardContent sx={{ p: 2 }}>
                        <Box sx={{
                          display: 'flex',
                          alignItems: 'center',
                          mb: 2,
                          p: 2,
                          background: 'rgba(16, 55, 108, 0.1)',
                          borderRadius: 2
                        }}>
                          <Memory sx={{ mr: 2, color: '#10376C', fontSize: 24 }} />
                          <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#333' }}>
                            Ressources
                          </Typography>
                        </Box>
                        <List dense sx={{ p: 0 }}>
                          {[
                            { label: "CPU", value: `${vmDetails.cpu_count} vCPU(s)`, icon: "🖥️" },
                            { label: "Mémoire", value: `${(vmDetails.memory_size_MiB / 1024).toFixed(1)} GB`, icon: "💾" },
                            { label: "Rés. CPU", value: `${vmDetails.cpu_reservation || 0} MHz`, icon: "⚡" },
                            { label: "Rés. RAM", value: `${vmDetails.memory_reservation || 0} MB`, icon: "🔒" }
                          ].map((item, index) => (
                            <ListItem key={index} sx={{
                              px: 0,
                              py: 1,
                              borderRadius: 1,
                              mb: 1,
                              '&:hover': {
                                backgroundColor: 'rgba(16, 55, 108, 0.05)'
                              }
                            }}>
                              <Box sx={{ mr: 2, fontSize: '1rem' }}>{item.icon}</Box>
                              <ListItemText
                                primary={item.label}
                                secondary={item.value}
                                primaryTypographyProps={{ variant: 'subtitle2', color: 'text.secondary' }}
                                secondaryTypographyProps={{ variant: 'body1', fontWeight: 'bold', color: '#333' }}
                              />
                            </ListItem>
                          ))}
                        </List>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Card sx={{
                      height: '100%',
                      borderRadius: 2,
                      background: 'rgba(255, 255, 255, 0.8)',
                      border: '1px solid rgba(0, 0, 0, 0.05)',
                      boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
                      }
                    }}>
                      <CardContent sx={{ p: 2 }}>
                        <Box sx={{
                          display: 'flex',
                          alignItems: 'center',
                          mb: 2,
                          p: 2,
                          background: 'rgba(16, 55, 108, 0.1)',
                          borderRadius: 2
                        }}>
                          <Storage sx={{ mr: 2, color: '#10376C', fontSize: 24 }} />
                          <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#333' }}>
                            Système
                          </Typography>
                        </Box>
                        <List dense sx={{ p: 0 }}>
                          {[
                            { label: "OS", value: vmDetails.guest_os || 'Non spécifié', icon: "🖥️" },
                            { label: "Version HW", value: vmDetails.hardware_version || 'N/A', icon: "⚙️" },
                            { label: "IP", value: vmDetails.ip_address || 'N/A', icon: "🌐" },
                            { label: "VMware Tools", value: vmDetails.tools_status || 'N/A', icon: "🔧" }
                          ].map((item, index) => (
                            <ListItem key={index} sx={{
                              px: 0,
                              py: 1,
                              borderRadius: 1,
                              mb: 1,
                              '&:hover': {
                                backgroundColor: 'rgba(16, 55, 108, 0.05)'
                              }
                            }}>
                              <Box sx={{ mr: 2, fontSize: '1rem' }}>{item.icon}</Box>
                              <ListItemText
                                primary={item.label}
                                secondary={item.value}
                                primaryTypographyProps={{ variant: 'subtitle2', color: 'text.secondary' }}
                                secondaryTypographyProps={{ variant: 'body1', fontWeight: 'bold', color: '#333' }}
                              />
                            </ListItem>
                          ))}
                        </List>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12}>
                    <Card sx={{
                      borderRadius: 2,
                      background: 'rgba(255, 255, 255, 0.9)',
                      border: '1px solid rgba(0, 0, 0, 0.05)',
                      boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                    }}>
                      <CardContent sx={{ p: 3 }}>
                        <Box sx={{
                          display: 'flex',
                          alignItems: 'center',
                          mb: 2,
                          p: 2,
                          background: 'rgba(16, 55, 108, 0.1)',
                          borderRadius: 2
                        }}>
                          <Power sx={{ mr: 2, color: '#10376C', fontSize: 24 }} />
                          <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#333' }}>
                            Contrôles d'alimentation
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                          <Button
                            variant="contained"
                            startIcon={<Power />}
                            disabled={vmDetails.power_state === 'poweredOn' || actionLoading}
                            onClick={() => handlePowerAction('start')}
                            sx={{
                              backgroundColor: '#4caf50',
                              borderRadius: 2,
                              px: 3,
                              py: 1,
                              fontWeight: 'bold',
                              '&:hover': {
                                backgroundColor: '#45a049',
                              },
                              '&:disabled': {
                                backgroundColor: 'rgba(0, 0, 0, 0.12)',
                              },
                            }}
                          >
                            Démarrer
                          </Button>
                          <Button
                            variant="contained"
                            startIcon={<PowerOff />}
                            disabled={vmDetails.power_state === 'poweredOff' || actionLoading}
                            onClick={() => handlePowerAction('stop')}
                            sx={{
                              backgroundColor: '#f44336',
                              borderRadius: 2,
                              px: 3,
                              py: 1,
                              fontWeight: 'bold',
                              '&:hover': {
                                backgroundColor: '#d32f2f',
                              },
                              '&:disabled': {
                                backgroundColor: 'rgba(0, 0, 0, 0.12)',
                              },
                            }}
                          >
                            Arrêter
                          </Button>
                          <Button
                            variant="contained"
                            startIcon={<RestartAlt />}
                            disabled={actionLoading}
                            onClick={() => handlePowerAction('restart')}
                            sx={{
                              backgroundColor: '#ff9800',
                              borderRadius: 2,
                              px: 3,
                              py: 1,
                              fontWeight: 'bold',
                              '&:hover': {
                                backgroundColor: '#f57c00',
                              },
                              '&:disabled': {
                                backgroundColor: 'rgba(0, 0, 0, 0.12)',
                              },
                            }}
                          >
                            Redémarrer
                          </Button>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                  {vmDetails.disks && vmDetails.disks.length > 0 && (
                    <Grid item xs={12}>
                      <Accordion sx={{
                        borderRadius: 2,
                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: '1px solid rgba(0, 0, 0, 0.05)',
                        '&:before': { display: 'none' }
                      }}>
                        <AccordionSummary
                          expandIcon={<ExpandMoreIcon />}
                          sx={{
                            background: 'rgba(16, 55, 108, 0.1)',
                            borderRadius: '8px 8px 0 0',
                            minHeight: 60,
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Storage sx={{ mr: 2, color: '#10376C', fontSize: 24 }} />
                            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                              💾 Stockage ({vmDetails.disks.length} disque{vmDetails.disks.length > 1 ? 's' : ''})
                            </Typography>
                          </Box>
                        </AccordionSummary>
                        <AccordionDetails sx={{ p: 2 }}>
                          <Grid container spacing={2}>
                            {vmDetails.disks.map((disk, index) => (
                              <Grid item xs={12} sm={6} lg={4} key={index}>
                                <Paper sx={{
                                  p: 2,
                                  background: 'rgba(255, 255, 255, 0.9)',
                                  borderRadius: 2,
                                  border: '1px solid rgba(16, 55, 108, 0.2)',
                                  '&:hover': {
                                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                                  }
                                }}>
                                  <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1, color: '#10376C' }}>
                                    💿 {disk.label || `Disque ${index + 1}`}
                                  </Typography>
                                  <Box>
                                    <Typography variant="body2" sx={{ mb: 0.5, display: 'flex', justifyContent: 'space-between' }}>
                                      <span>Taille:</span>
                                      <strong>{disk.size_gb || disk.capacity_gb || 'N/A'} GB</strong>
                                    </Typography>
                                    <Typography variant="body2" sx={{ mb: 0.5, display: 'flex', justifyContent: 'space-between' }}>
                                      <span>Type:</span>
                                      <strong>{disk.thin_provisioned ? 'Thin' : 'Thick'}</strong>
                                    </Typography>
                                    <Typography variant="body2" sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                      <span>Datastore:</span>
                                      <strong>{disk.datastore || 'N/A'}</strong>
                                    </Typography>
                                  </Box>
                                </Paper>
                              </Grid>
                            ))}
                          </Grid>
                        </AccordionDetails>
                      </Accordion>
                    </Grid>
                  )}
                </Grid>
              </Paper>
            </Box>
          </Fade>
        </Box>
      </Box>
      <Dialog
        open={editDialog.open}
        onClose={() => setEditDialog({ ...editDialog, open: false })}
        maxWidth="md"
        fullWidth
        TransitionComponent={Slide}
        TransitionProps={{ direction: "up" }}
        sx={{
          '& .MuiDialog-paper': {
            borderRadius: 2,
            background: 'rgba(255, 255, 255, 0.98)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          }
        }}
      >
        <DialogTitle sx={{
          background: '#10376C',
          color: 'white',
          p: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <Typography variant="h6" fontWeight="bold">
            ⚙️ Modifier "{vmName}"
          </Typography>
          <IconButton
            onClick={() => setEditDialog({ ...editDialog, open: false })}
            sx={{
              color: 'white',
              '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' }
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 2 }}>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}>
              <TextField
                label="Nombre de CPU"
                type="number"
                value={editDialog.cpu_count}
                onChange={(e) => setEditDialog({ ...editDialog, cpu_count: e.target.value })}
                inputProps={{ min: 1, max: 32 }}
                fullWidth
                variant="outlined"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    '&:hover fieldset': { borderColor: '#10376C' },
                    '&.Mui-focused fieldset': { borderColor: '#10376C' }
                  }
                }}
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                label="Mémoire (MB)"
                type="number"
                value={editDialog.memory_size_MiB}
                onChange={(e) => setEditDialog({ ...editDialog, memory_size_MiB: e.target.value })}
                inputProps={{ min: 512, step: 256 }}
                fullWidth
                variant="outlined"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    '&:hover fieldset': { borderColor: '#10376C' },
                    '&.Mui-focused fieldset': { borderColor: '#10376C' }
                  }
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Description"
                value={editDialog.annotation}
                onChange={(e) => setEditDialog({ ...editDialog, annotation: e.target.value })}
                multiline
                rows={3}
                fullWidth
                variant="outlined"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    '&:hover fieldset': { borderColor: '#10376C' },
                    '&.Mui-focused fieldset': { borderColor: '#10376C' }
                  }
                }}
              />
            </Grid>
          </Grid>
          <Alert
            severity="info"
            sx={{
              borderRadius: 2,
              mt: 2,
              background: 'rgba(16, 55, 108, 0.1)',
              border: '1px solid rgba(16, 55, 108, 0.2)'
            }}
          >
            Les modifications avancées (disques, réseau) nécessitent l'arrêt de la VM
          </Alert>
        </DialogContent>
        <DialogActions sx={{
          p: 2,
          background: 'rgba(16, 55, 108, 0.05)',
          gap: 1
        }}>
          <Button
            onClick={() => setEditDialog({ ...editDialog, open: false })}
            disabled={actionLoading}
            variant="outlined"
            sx={{
              borderRadius: 2,
              px: 3,
              py: 1,
              borderColor: 'rgba(0, 0, 0, 0.23)',
              color: 'text.secondary',
              fontWeight: 'bold',
              '&:hover': {
                borderColor: '#10376C',
                backgroundColor: 'rgba(16, 55, 108, 0.05)',
              }
            }}
          >
            Annuler
          </Button>
          <Button
            onClick={handleEditConfirm}
            variant="contained"
            disabled={actionLoading || !editDialog.cpu_count || !editDialog.memory_size_MiB}
            startIcon={actionLoading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
            sx={{
              backgroundColor: '#10376C',
              borderRadius: 2,
              px: 3,
              py: 1,
              fontWeight: 'bold',
              '&:hover': {
                backgroundColor: '#0B2A52',
              },
              '&.Mui-disabled': {
                backgroundColor: 'rgba(0, 0, 0, 0.12)',
              },
            }}
          >
            Sauvegarder
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default VMDetails;
