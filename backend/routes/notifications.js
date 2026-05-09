const express = require('express');
const router = express.Router();
const { getNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification } = require('../controllers/notificationController');
const { authenticateToken } = require('../middleware/auth');

router.get('/', authenticateToken, getNotifications);
router.put('/:id/read', authenticateToken, markNotificationRead);
router.put('/mark-all-read', authenticateToken, markAllNotificationsRead);
router.delete('/:id', authenticateToken, deleteNotification);

module.exports = router;