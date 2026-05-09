const express = require('express');
const {
  getMyStudents,
  markAttendance,
  getAttendance,
  createExam,
  updateExam,
  deleteExam,
  getExams,
  getExamSubjectMaxMarks,
  enterMarks,
  createAssignment,
  getAssignments,
  getAssignmentSubmissions,
  approveSubmission,
  rejectSubmission,
  deleteAssignment,
  getClassPerformance,
  getClassSubjects,
  getStudentPerformance,
  getExamSessions,
  getExamSessionSubjects,
  enterExamSessionMarks,
  getExamSessionMarks,
  createAnnouncement,
  getAnnouncements,
  markAnnouncementRead
} = require('../controllers/teacherController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Apply authentication and teacher authorization to all routes
router.use(authenticateToken);
router.use(authorizeRoles('teacher'));

// Student management
router.get('/students', getMyStudents);
router.get('/students/:student_id/performance', getStudentPerformance);
router.get('/subjects', getClassSubjects);

// Attendance management
router.post('/attendance', markAttendance);
router.get('/attendance', getAttendance);

// Exam management
router.post('/exams', createExam);
router.get('/exams', getExams);
router.put('/exams/:id', updateExam);
router.delete('/exams/:id', deleteExam);
router.get('/exam-subject-marks', getExamSubjectMaxMarks);
router.post('/marks', enterMarks);

// Assignment management
router.post('/assignments', upload.single('file'), createAssignment);
router.get('/assignments', getAssignments);
router.get('/assignments/:assignment_id/submissions', getAssignmentSubmissions);
router.delete('/assignments/:assignment_id', deleteAssignment);
router.put('/submissions/:submission_id/approve', approveSubmission);
router.put('/submissions/:submission_id/reject', rejectSubmission);

// Performance analytics
router.get('/performance', getClassPerformance);

// Exam session routes
router.get('/exam-sessions', getExamSessions);
router.get('/exam-sessions/:exam_session_id/subjects', getExamSessionSubjects);
router.post('/exam-session-marks', enterExamSessionMarks);
router.get('/exam-session-marks', getExamSessionMarks);

// Announcement management
router.post('/announcements', createAnnouncement);
router.get('/announcements', getAnnouncements);
router.put('/announcements/:id/read', markAnnouncementRead);

module.exports = router;