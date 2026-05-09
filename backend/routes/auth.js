const express = require('express');
const { login, logout, getProfile, registerTeacher, registerStudent } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/login', login);
router.post('/logout', logout);
router.get('/profile', authenticateToken, getProfile);
router.post('/register/teacher', registerTeacher);
router.post('/register/student', registerStudent);

module.exports = router;