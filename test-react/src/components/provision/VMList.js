import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Navbar from "../reseaux/navbar";

const VMList = () => {
  const [vms, setVms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterState, setFilterState] = useState('all');
  const [deleteDialog, setDeleteDialog] = useState({ open: false, vmName: "" });
  const [actionLoading, setActionLoading] = useState(false);
  const [alertState, setAlertState] = useState(null);
  const [statistics, setStatistics] = useState({
    total: 0,
    poweredOn: 0,
    poweredOff: 0,
    suspended: 0
  });
  const navigate = useNavigate();
  const location = useLocation();

  // Gérer l'alerte depuis l'état de navigation
  useEffect(() => {
    if (location.state?.alert) {
      setAlertState(location.state.alert);
      const timer = setTimeout(() => {
        window.history.replaceState({}, document.title, location.pathname);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [location.state, location.pathname]);

  // Charger la liste des VMs
  const loadVMs = () => {
    setLoading(true);
    fetch("http://localhost:5000/api/vms")
      .then((res) => res.json())
      .then((data) => {
        setVms(data);
        const total = data.length;
        const poweredOn = data.filter(vm => vm.power_state === 'poweredOn').length;
        const poweredOff = data.filter(vm => vm.power_state === 'poweredOff').length;
        const suspended = data.filter(vm => vm.power_state === 'suspended').length;
        setStatistics({
          total,
          poweredOn,
          poweredOff,
          suspended
        });
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadVMs();
  }, []);

  const handleViewDetails = (vmName) => {
    navigate(`/vm/details/${vmName}`);
  };

  const handleAddVM = () => {
    navigate('/provision/vm');
  };

  const handleDeleteClick = (vmName) => {
    setDeleteDialog({ open: true, vmName });
  };

  const handleDeleteConfirm = async () => {
    setActionLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/vms/${deleteDialog.vmName}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setDeleteDialog({ open: false, vmName: "" });
        loadVMs();
        setError(null);
      } else {
        const errorData = await response.json();
        setError(`Erreur lors de la suppression: ${errorData.error}`);
      }
    } catch (err) {
      setError(`Erreur de connexion: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCloseAlert = () => {
    setAlertState(null);
  };

  const filteredVMs = vms.filter(vm => {
    const matchesSearch = vm.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesState = filterState === 'all' || vm.power_state === filterState;
    return matchesSearch && matchesState;
  });

  const getPowerStateLabel = (state) => {
    switch (state) {
      case 'poweredOn': return 'Powered On';
      case 'poweredOff': return 'Powered Off';
      case 'suspended': return 'Suspendue';
      default: return state;
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="page-container">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p className="loading-text">Chargement des données...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="page-container">
        {/* Hero Section */}
        <div className="hero-section">
          <div className="container">
            <div className="hero-content">
              <div className="hero-text">
                <div className="hero-icon">
                  <i className="fas fa-server"></i>
                </div>
                <h1 className="hero-title">Gestion des Machines Virtuelles</h1>
                <p className="hero-subtitle">
                  Administrez et gérez efficacement toutes vos machines virtuelles VMware
                </p>
              </div>
              <div className="hero-actions">
                <button onClick={handleAddVM} className="btn-primary-hero">
                  <i className="fas fa-plus"></i>
                  Ajouter une VM
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="container main-content">
          {/* Alert Component */}
          {alertState && (
            <div className={`alert-container ${alertState.type}`}>
              <div className="alert-content">
                <div className="alert-icon">
                  <i className={`fas ${
                    alertState.type === 'success' ? 'fa-check-circle' :
                    alertState.type === 'error' ? 'fa-exclamation-circle' :
                    alertState.type === 'warning' ? 'fa-exclamation-triangle' :
                    'fa-info-circle'
                  }`}></i>
                </div>
                <div className="alert-message">
                  <div className="alert-text">{alertState.message}</div>
                  {alertState.details && (
                    <div className="alert-details">{alertState.details}</div>
                  )}
                </div>
                <button onClick={handleCloseAlert} className="alert-close">
                  <i className="fas fa-times"></i>
                </button>
              </div>
            </div>
          )}
          {/* Statistics Dashboard */}
          <div className="stats-dashboard">
            <div className="stats-grid">
              <div className="stat-card primary">
                <div className="stat-icon">
                  <i className="fas fa-server"></i>
                </div>
                <div className="stat-content">
                  <div className="stat-number">{statistics.total}</div>
                  <div className="stat-label">VMs total</div>
                </div>
                <div className="stat-trend">
                  <i className="fas fa-arrow-up"></i>
                </div>
              </div>
              <div className="stat-card success">
                <div className="stat-icon">
                  <i className="fas fa-power-off"></i>
                </div>
                <div className="stat-content">
                  <div className="stat-number">{statistics.poweredOn}</div>
                  <div className="stat-label">VMs allumées</div>
                </div>
                <div className="stat-trend">
                  <i className="fas fa-play"></i>
                </div>
              </div>
              <div className="stat-card error">
                <div className="stat-icon">
                  <i className="fas fa-stop"></i>
                </div>
                <div className="stat-content">
                  <div className="stat-number">{statistics.poweredOff}</div>
                  <div className="stat-label">VMs éteintes</div>
                </div>
                <div className="stat-trend">
                  <i className="fas fa-stop-circle"></i>
                </div>
              </div>
              <div className="stat-card warning">
                <div className="stat-icon">
                  <i className="fas fa-pause"></i>
                </div>
                <div className="stat-content">
                  <div className="stat-number">{statistics.suspended}</div>
                  <div className="stat-label">VMs suspendues</div>
                </div>
                <div className="stat-trend">
                  <i className="fas fa-pause-circle"></i>
                </div>
              </div>
            </div>
          </div>
          {/* Filters and Search */}
          <div className="filters-section">
            <div className="filters-container">
              <div className="search-container">
                <div className="search-input-wrapper">
                  <i className="fas fa-search search-icon"></i>
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Rechercher par nom de VM..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <div className="filter-container">
                <select
                  className="filter-select"
                  value={filterState}
                  onChange={(e) => setFilterState(e.target.value)}
                >
                  <option value="all">Tous les états</option>
                  <option value="poweredOn">Allumées</option>
                  <option value="poweredOff">Éteintes</option>
                  <option value="suspended">Suspendues</option>
                </select>
              </div>
            </div>
          </div>
          {/* Error Alert */}
          {error && (
            <div className="error-alert">
              <div className="error-content">
                <i className="fas fa-exclamation-triangle"></i>
                <span>{error}</span>
                <button onClick={() => setError(null)} className="error-close">
                  <i className="fas fa-times"></i>
                </button>
              </div>
            </div>
          )}
          {/* VMs Section */}
          <div className="vms-section">
            <div className="section-header">
              <h2 className="section-title">
                <i className="fas fa-list"></i>
                Liste des machines virtuelles
              </h2>
              <div className="results-count">
                {filteredVMs.length} résultat{filteredVMs.length !== 1 ? 's' : ''}
              </div>
            </div>
            {filteredVMs.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <i className="fas fa-server"></i>
                </div>
                <h3 className="empty-title">Aucune machine virtuelle trouvée</h3>
                <p className="empty-description">
                  {searchTerm || filterState !== 'all'
                    ? 'Essayez de modifier vos critères de recherche'
                    : 'Commencez par créer votre première machine virtuelle'
                  }
                </p>
                {!searchTerm && filterState === 'all' && (
                  <button onClick={handleAddVM} className="btn-empty-action">
                    <i className="fas fa-plus"></i>
                    Créer la première VM
                  </button>
                )}
              </div>
            ) : (
              <div className="vms-grid">
                {filteredVMs.map((vm) => (
                  <div key={vm.name} className="vm-card">
                    <div className="vm-card-header">
                      <div className="vm-avatar">
                        <span className="avatar-text">
                          <i className="fas fa-desktop"></i>
                        </span>
                      </div>
                      <div className="vm-status">
                        <span className={`status-badge ${vm.power_state}`}>
                          <i className={`fas ${
                            vm.power_state === 'poweredOn' ? 'fa-play' :
                            vm.power_state === 'poweredOff' ? 'fa-stop' :
                            'fa-pause'
                          }`}></i>
                          {getPowerStateLabel(vm.power_state)}
                        </span>
                      </div>
                    </div>
                    <div className="vm-card-body">
                      <h3 className="vm-name">{vm.name}</h3>
                      <div className="vm-info">
                        <div className="info-item">
                          <i className="fas fa-microchip"></i>
                          <span>{vm.cpu_count} vCPU{vm.cpu_count > 1 ? 's' : ''}</span>
                        </div>
                        <div className="info-item">
                          <i className="fas fa-memory"></i>
                          <span>{(vm.memory_size_MiB / 1024).toFixed(1)} GB RAM</span>
                        </div>
                        <div className="info-item">
                          <i className="fas fa-hdd"></i>
                          <span>{vm.memory_size_MiB} MB</span>
                        </div>
                      </div>
                    </div>
                    <div className="vm-card-actions">
                      <button
                        onClick={() => handleViewDetails(vm.name)}
                        className="action-btn view-btn"
                        title="Voir les détails"
                      >
                        <i className="fas fa-eye"></i>
                      </button>
                      <button
                        onClick={() => handleDeleteClick(vm.name)}
                        className="action-btn delete-btn"
                        title="Supprimer"
                      >
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Delete Confirmation Modal */}
      {deleteDialog.open && (
        <div className="modal-overlay" onClick={() => setDeleteDialog({ open: false, vmName: "" })}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                <i className="fas fa-trash-alt"></i>
                Confirmer la suppression
              </h3>
            </div>
            <div className="modal-body">
              <p>
                Êtes-vous sûr de vouloir supprimer la machine virtuelle
                <strong> "{deleteDialog.vmName}"</strong> ?
              </p>
              <div className="warning-box">
                <i className="fas fa-exclamation-triangle"></i>
                <span>Cette action est <strong>irréversible</strong>. Toutes les données de cette VM seront définitivement perdues.</span>
              </div>
            </div>
            <div className="modal-actions">
              <button
                onClick={() => setDeleteDialog({ open: false, vmName: "" })}
                disabled={actionLoading}
                className="btn-cancel"
              >
                Annuler
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={actionLoading}
                className="btn-delete"
              >
                {actionLoading ? (
                  <>
                    <div className="btn-spinner"></div>
                    Suppression...
                  </>
                ) : (
                  <>
                    <i className="fas fa-trash-alt"></i>
                    Supprimer définitivement
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      <style jsx>{`
        * {
          box-sizing: border-box;
        }
        .page-container {
          min-height: 100vh;
          background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
        }
        .container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 20px;
        }
        /* Alert Styles */
        .alert-container {
          margin-bottom: 20px;
          border-radius: 15px;
          padding: 0;
          overflow: hidden;
          box-shadow: 0 5px 15px rgba(0,0,0,0.1);
          animation: alertSlideIn 0.3s ease-out;
        }
        @keyframes alertSlideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .alert-container.success {
          background: #d4edda;
          border: 1px solid #c3e6cb;
        }
        .alert-container.error {
          background: #f8d7da;
          border: 1px solid #f5c6cb;
        }
        .alert-container.warning {
          background: #fff3cd;
          border: 1px solid #ffeaa7;
        }
        .alert-container.info {
          background: #d1ecf1;
          border: 1px solid #bee5eb;
        }
        .alert-content {
          padding: 15px 20px;
          display: flex;
          align-items: flex-start;
          gap: 15px;
        }
        .alert-icon {
          font-size: 20px;
          margin-top: 2px;
        }
        .alert-container.success .alert-icon { color: #155724; }
        .alert-container.error .alert-icon { color: #721c24; }
        .alert-container.warning .alert-icon { color: #856404; }
        .alert-container.info .alert-icon { color: #0c5460; }
        .alert-message {
          flex: 1;
        }
        .alert-text {
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 5px;
        }
        .alert-container.success .alert-text { color: #155724; }
        .alert-container.error .alert-text { color: #721c24; }
        .alert-container.warning .alert-text { color: #856404; }
        .alert-container.info .alert-text { color: #0c5460; }
        .alert-details {
          font-size: 14px;
          opacity: 0.8;
          line-height: 1.4;
        }
        .alert-container.success .alert-details { color: #155724; }
        .alert-container.error .alert-details { color: #721c24; }
        .alert-container.warning .alert-details { color: #856404; }
        .alert-container.info .alert-details { color: #0c5460; }
        .alert-close {
          background: none;
          border: none;
          cursor: pointer;
          padding: 5px;
          border-radius: 50%;
          transition: all 0.3s ease;
          margin-top: 2px;
        }
        .alert-container.success .alert-close { color: #155724; }
        .alert-container.error .alert-close { color: #721c24; }
        .alert-container.warning .alert-close { color: #856404; }
        .alert-container.info .alert-close { color: #0c5460; }
        .alert-close:hover {
          background: rgba(0,0,0,0.1);
          transform: scale(1.1);
        }
        /* Loading States */
        .loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100vh;
        }
        .loading-spinner {
          width: 50px;
          height: 50px;
          border: 4px solid #f3f3f3;
          border-top: 4px solid #2487CE;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        .loading-text {
          margin-top: 20px;
          color: #666;
          font-size: 16px;
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        /* Hero Section */
        .hero-section {
          background: linear-gradient(135deg, #2487CE 0%, #1a6da8 100%);
          color: white;
          padding: 60px 0;
          position: relative;
          overflow: hidden;
        }
        .hero-section::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><pattern id="grain" width="100" height="100" patternUnits="userSpaceOnUse"><circle cx="25" cy="25" r="1" fill="%23ffffff" opacity="0.1"/><circle cx="75" cy="75" r="1" fill="%23ffffff" opacity="0.1"/><circle cx="50" cy="10" r="1" fill="%23ffffff" opacity="0.05"/></pattern></defs><rect width="100" height="100" fill="url(%23grain)"/></svg>');
        }
        .hero-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: relative;
          z-index: 2;
        }
        .hero-text {
          flex: 1;
        }
        .hero-icon {
          width: 70px;
          height: 70px;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 30px;
          margin-bottom: 20px;
          backdrop-filter: blur(10px);
        }
        .hero-title {
          font-size: 48px;
          font-weight: 800;
          margin: 0 0 15px 0;
          text-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .hero-subtitle {
          font-size: 18px;
          opacity: 0.9;
          margin: 0;
          line-height: 1.6;
        }
        .btn-primary-hero {
          background: white;
          color: #2487CE;
          border: none;
          padding: 15px 30px;
          border-radius: 50px;
          font-size: 16px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 15px rgba(0,0,0,0.1);
        }
        .btn-primary-hero:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(0,0,0,0.15);
        }
        /* Main Content */
        .main-content {
          margin-top: -40px;
          position: relative;
          z-index: 3;
        }
        /* Statistics Dashboard */
        .stats-dashboard {
          margin-bottom: 40px;
        }
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }
        .stat-card {
          background: white;
          border-radius: 20px;
          padding: 20px;
          display: flex;
          align-items: center;
          gap: 20px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.1);
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }
        .stat-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 4px;
          height: 100%;
          transition: width 0.3s ease;
        }
        .stat-card.primary::before { background: #2487CE; }
        .stat-card.success::before { background: #28a745; }
        .stat-card.error::before { background: #dc3545; }
        .stat-card.warning::before { background: #ffc107; }
        .stat-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 15px 40px rgba(0,0,0,0.15);
        }
        .stat-card:hover::before {
          width: 8px;
        }
        .stat-icon {
          width: 60px;
          height: 60px;
          border-radius: 15px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          color: white;
        }
        .stat-card.primary .stat-icon { background: linear-gradient(135deg, #2487CE, #1a6da8); }
        .stat-card.success .stat-icon { background: linear-gradient(135deg, #28a745, #20c997); }
        .stat-card.error .stat-icon { background: linear-gradient(135deg, #dc3545, #c82333); }
        .stat-card.warning .stat-icon { background: linear-gradient(135deg, #ffc107, #e0a800); }
        .stat-content {
          flex: 1;
        }
        .stat-number {
          font-size: 36px;
          font-weight: 800;
          color: #333;
          margin-bottom: 5px;
        }
        .stat-label {
          font-size: 14px;
          color: #666;
          text-transform: uppercase;
          letter-spacing: 1px;
          font-weight: 600;
        }
        .stat-trend {
          font-size: 20px;
          opacity: 0.3;
        }
        /* Filters Section */
        .filters-section {
          margin-bottom: 30px;
        }
        .filters-container {
          background: white;
          border-radius: 15px;
          padding: 25px;
          box-shadow: 0 5px 15px rgba(0,0,0,0.08);
          display: flex;
          gap: 20px;
          align-items: center;
        }
        .search-container {
          flex: 1;
        }
        .search-input-wrapper {
          position: relative;
        }
        .search-icon {
          position: absolute;
          left: 15px;
          top: 50%;
          transform: translateY(-50%);
          color: #666;
          font-size: 16px;
        }
        .search-input {
          width: 100%;
          padding: 12px 15px 12px 45px;
          border: 2px solid #e9ecef;
          border-radius: 25px;
          font-size: 16px;
          transition: all 0.3s ease;
        }
        .search-input:focus {
          outline: none;
          border-color: #2487CE;
          box-shadow: 0 0 0 3px rgba(36, 135, 206, 0.1);
        }
        .filter-select {
          padding: 12px 20px;
          border: 2px solid #e9ecef;
          border-radius: 25px;
          font-size: 16px;
          background: white;
          cursor: pointer;
          transition: all 0.3s ease;
          min-width: 200px;
        }
        .filter-select:focus {
          outline: none;
          border-color: #2487CE;
          box-shadow: 0 0 0 3px rgba(36, 135, 206, 0.1);
        }
        /* Error Alert */
        .error-alert {
          background: #fff5f5;
          border: 1px solid #fed7d7;
          border-radius: 15px;
          margin-bottom: 20px;
          padding: 0;
          overflow: hidden;
        }
        .error-content {
          padding: 15px 20px;
          display: flex;
          align-items: center;
          gap: 10px;
          color: #c53030;
        }
        .error-close {
          background: none;
          border: none;
          color: #c53030;
          cursor: pointer;
          padding: 5px;
          margin-left: auto;
        }
        /* VMs Section */
        .vms-section {
          background: white;
          border-radius: 20px;
          padding: 30px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        }
        .section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 2px solid #f8f9fa;
        }
        .section-title {
          font-size: 24px;
          font-weight: 700;
          color: #333;
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0;
        }
        .section-title i {
          color: #2487CE;
        }
        .results-count {
          background: #f8f9fa;
          padding: 8px 15px;
          border-radius: 20px;
          font-size: 14px;
          color: #666;
          font-weight: 600;
        }
        /* VMs Grid */
        .vms-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 20px;
        }
        .vm-card {
          background: linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%);
          border-radius: 15px;
          padding: 25px;
          transition: all 0.3s ease;
          border: 1px solid #e9ecef;
          position: relative;
          overflow: hidden;
        }
        .vm-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #2487CE, #1a6da8);
          transform: scaleX(0);
          transition: transform 0.3s ease;
        }
        .vm-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 15px 35px rgba(0,0,0,0.1);
        }
        .vm-card:hover::before {
          transform: scaleX(1);
        }
        .vm-card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
        }
        .vm-avatar {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: linear-gradient(135deg, #2487CE, #1a6da8);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 18px;
        }
        .status-badge {
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .status-badge.poweredOn {
          background: rgba(40, 167, 69, 0.1);
          color: #28a745;
        }
        .status-badge.poweredOff {
          background: rgba(220, 53, 69, 0.1);
          color: #dc3545;
        }
        .status-badge.suspended {
          background: rgba(255, 193, 7, 0.1);
          color: #ffc107;
        }
        .vm-card-body {
          margin-bottom: 20px;
        }
        .vm-name {
          font-size: 20px;
          font-weight: 600;
          color: #333;
          margin: 0 0 15px 0;
        }
        .vm-info {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .info-item {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 14px;
          color: #666;
        }
        .info-item i {
          width: 16px;
          color: #2487CE;
        }
        .vm-card-actions {
          display: flex;
          gap: 10px;
          justify-content: flex-end;
          padding-top: 20px;
          border-top: 1px solid #f0f0f0;
        }
        .action-btn {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.3s ease;
          font-size: 16px;
        }
        .view-btn {
          background: rgba(36, 135, 206, 0.1);
          color: #2487CE;
        }
        .view-btn:hover {
          background: #2487CE;
          color: white;
          transform: scale(1.1);
        }
        .delete-btn {
          background: rgba(220, 53, 69, 0.1);
          color: #dc3545;
        }
        .delete-btn:hover {
          background: #dc3545;
          color: white;
          transform: scale(1.1);
        }
        /* Empty State */
        .empty-state {
          text-align: center;
          padding: 60px 20px;
        }
        .empty-icon {
          width: 100px;
          height: 100px;
          border-radius: 50%;
          background: linear-gradient(135deg, #f8f9fa, #e9ecef);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px;
          font-size: 40px;
          color: #adb5bd;
        }
        .empty-title {
          font-size: 24px;
          font-weight: 600;
          color: #495057;
          margin: 0 0 10px 0;
        }
        .empty-description {
          font-size: 16px;
          color: #6c757d;
          margin: 0 0 30px 0;
          line-height: 1.5;
        }
        .btn-empty-action {
          background: linear-gradient(135deg, #2487CE, #1a6da8);
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 25px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .btn-empty-action:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(36, 135, 206, 0.3);
        }
        /* Modal Styles */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(5px);
        }
        .modal-content {
          background: white;
          border-radius: 20px;
          width: 90%;
          max-width: 500px;
          max-height: 90vh;
          overflow: auto;
          box-shadow: 0 20px 60px rgba(0,0,0,0.3);
          animation: modalSlideIn 0.3s ease-out;
        }
        @keyframes modalSlideIn {
          from {
            opacity: 0;
            transform: translateY(-30px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .modal-header {
          padding: 30px 30px 20px;
          border-bottom: 1px solid #f0f0f0;
        }
        .modal-title {
          font-size: 20px;
          font-weight: 600;
          color: #dc3545;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .modal-body {
          padding: 30px;
        }
        .modal-body p {
          font-size: 16px;
          color: #333;
          margin: 0 0 20px 0;
          line-height: 1.6;
        }
        .warning-box {
          background: #fff3cd;
          border: 1px solid #ffeaa7;
          border-radius: 10px;
          padding: 15px;
          display: flex;
          align-items: center;
          gap: 10px;
          color: #856404;
          font-size: 14px;
        }
        .warning-box i {
          color: #f39c12;
          font-size: 18px;
        }
        .modal-actions {
          padding: 20px 30px 30px;
          display: flex;
          gap: 15px;
          justify-content: flex-end;
        }
        .btn-cancel {
          padding: 12px 24px;
          border: 2px solid #e9ecef;
          background: white;
          color: #6c757d;
          border-radius: 25px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .btn-cancel:hover:not(:disabled) {
          border-color: #adb5bd;
          background: #f8f9fa;
        }
        .btn-cancel:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .btn-delete {
          padding: 12px 24px;
          border: none;
          background: linear-gradient(135deg, #dc3545, #c82333);
          color: white;
          border-radius: 25px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 180px;
          justify-content: center;
        }
        .btn-delete:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(220, 53, 69, 0.3);
        }
        .btn-delete:disabled {
          opacity: 0.7;
          cursor: not-allowed;
          transform: none;
        }
        .btn-spinner {
          width: 16px;
          height: 16px;
          border: 2px solid transparent;
          border-top: 2px solid currentColor;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        /* Responsive Design */
        @media (max-width: 992px) {
          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (max-width: 768px) {
          .hero-content {
            flex-direction: column;
            text-align: center;
            gap: 30px;
          }
          .hero-title {
            font-size: 36px;
          }
          .filters-container {
            flex-direction: column;
            gap: 15px;
          }
          .filter-select {
            min-width: auto;
            width: 100%;
          }
          .vms-grid {
            grid-template-columns: 1fr;
          }
          .section-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 15px;
          }
          .modal-content {
            width: 95%;
            margin: 20px;
          }
          .modal-header,
          .modal-body,
          .modal-actions {
            padding: 20px;
          }
          .modal-actions {
            flex-direction: column;
          }
          .btn-cancel,
          .btn-delete {
            width: 100%;
            justify-content: center;
          }
        }
        @media (max-width: 576px) {
          .stats-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 480px) {
          .container {
            padding: 0 15px;
          }
          .hero-section {
            padding: 40px 0;
          }
          .hero-title {
            font-size: 28px;
          }
          .hero-subtitle {
            font-size: 16px;
          }
          .vm-card {
            padding: 20px;
          }
        }
      `}</style>
    </>
  );
};

export default VMList;
