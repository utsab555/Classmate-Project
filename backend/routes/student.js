const express = require('express');
const {
  getMyMarks,
  getExamResults,
  getMyExams,
  getMyAssignments,
  submitAssignment,
  getMyAttendance,
  getMyAttendanceDetails,
  getMyPerformance,
  getResultSheet,
  getAnnouncements,
  markAnnouncementRead
} = require('../controllers/studentController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Apply authentication and student authorization to all routes
router.use(authenticateToken);
router.use(authorizeRoles('student'));

// Academic records
router.get('/marks', getMyMarks);
router.get('/exams', getMyExams);
router.get('/exams/:exam_id/results', getExamResults);
router.get('/attendance', getMyAttendance);
router.get('/attendance/:subject_id/details', getMyAttendanceDetails);
router.get('/performance', getMyPerformance);
router.get('/result-sheet', getResultSheet);

// Assignments
router.get('/assignments', getMyAssignments);
router.post('/assignments/submit', upload.single('file'), submitAssignment);

// Announcements
router.get('/announcements', getAnnouncements);
router.put('/announcements/:id/read', markAnnouncementRead);

module.exports = router;