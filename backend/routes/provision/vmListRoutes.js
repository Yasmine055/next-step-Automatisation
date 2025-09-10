const express = require("express");
const { 
  getVmList, 
  getVmDetails, 
  startVm, 
  stopVm, 
  restartVm, 
  deleteVm, 
  updateVm 
} = require("../../controllers/provision/vmListController");

const router = express.Router();

// Routes existantes
router.get("/vms", getVmList);
router.get("/vms/:vmName", getVmDetails);
router.post("/vms/:vmName/start", startVm);
router.post("/vms/:vmName/stop", stopVm);
router.post("/vms/:vmName/restart", restartVm);

// Nouvelles routes
router.delete("/vms/:vmName", deleteVm);
router.put("/vms/:vmName", updateVm);

module.exports = router;