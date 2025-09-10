const express = require('express');
const router = express.Router();
const { provisionVm } = require('../../controllers/provision/provisionController');

// POST /api/provision/vm
router.post('/vm', provisionVm);

module.exports = router;