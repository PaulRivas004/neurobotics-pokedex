const { Router } = require('express');
const {
  getGlobalHistory,
  getHistoryByUser,
  createHistoryEntry,
} = require('../controllers/history.controller');

const router = Router();
router.get('/', getGlobalHistory);
router.get('/user/:identifier', getHistoryByUser);
router.post('/', createHistoryEntry);

module.exports = router;
