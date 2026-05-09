const express = require('express');
const {
  createCourse, getCourses, updateCourse, deleteCourse,
  createClass, getClasses, updateClass, deleteClass,
  createSubject, getSubjects, updateSubject, deleteSubject,
  createTeacher, getTeachers, updateTeacher, deleteTeacher,
  createStudent, getStudents, updateStudent, deleteStudent,
  getDashboardStats, getPendingRegistrations, approveUser, rejectUser,
  createAnnouncement, getAnnouncements, deleteAnnouncement, markAnnouncementRead,
  createExamSession, getExamSessions, deleteExamSession
} = require('../controllers/adminController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Apply authentication and admin authorization to all routes
router.use(authenticateToken);
router.use(authorizeRoles('admin'));

// Dashboard
router.get('/dashboard/stats', getDashboardStats);

// Registration management
router.get('/pending-registrations', getPendingRegistrations);
router.put('/approve-user/:id', approveUser);
router.delete('/reject-user/:id', rejectUser);

// Announcement routes
router.post('/announcements', createAnnouncement);
router.get('/announcements', getAnnouncements);
router.delete('/announcements/:id', deleteAnnouncement);
router.put('/announcements/:id/read', markAnnouncementRead);

// Course routes
router.post('/courses', createCourse);
router.get('/courses', getCourses);
router.put('/courses/:id', updateCourse);
router.delete('/courses/:id', deleteCourse);

// Class routes
router.post('/classes', createClass);
router.get('/classes', getClasses);
router.put('/classes/:id', updateClass);
router.delete('/classes/:id', deleteClass);

// Subject routes
router.post('/subjects', createSubject);
router.get('/subjects', getSubjects);
router.put('/subjects/:id', updateSubject);
router.delete('/subjects/:id', deleteSubject);

// Teacher routes
router.post('/teachers', createTeacher);
router.get('/teachers', getTeachers);
router.put('/teachers/:id', updateTeacher);
router.delete('/teachers/:id', deleteTeacher);

// Student routes
router.post('/students', createStudent);
router.get('/students', getStudents);
router.put('/students/:id', updateStudent);
router.delete('/students/:id', deleteStudent);

// Exam session routes
router.post('/exam-sessions', createExamSession);
router.get('/exam-sessions', getExamSessions);
router.delete('/exam-sessions/:id', deleteExamSession);

module.exports = router;