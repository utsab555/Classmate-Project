import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true
});

// Auth API calls
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  registerTeacher: (data) => api.post('/auth/register/teacher', data),
  registerStudent: (data) => api.post('/auth/register/student', data)
};

// Public API calls (no auth required)
export const publicAPI = {
  getCourses: () => api.get('/public/courses'),
  getClasses: () => api.get('/public/classes')
};

// Admin API calls
export const adminAPI = {
  getDashboardStats: () => api.get('/admin/dashboard/stats'),
  
  // Registration management
  getPendingRegistrations: () => api.get('/admin/pending-registrations'),
  approveUser: (id) => api.put(`/admin/approve-user/${id}`),
  rejectUser: (id) => api.delete(`/admin/reject-user/${id}`),
  
  // Courses
  getCourses: () => api.get('/admin/courses'),
  createCourse: (data) => api.post('/admin/courses', data),
  updateCourse: (id, data) => api.put(`/admin/courses/${id}`, data),
  deleteCourse: (id) => api.delete(`/admin/courses/${id}`),
  
  // Classes
  getClasses: () => api.get('/admin/classes'),
  createClass: (data) => api.post('/admin/classes', data),
  updateClass: (id, data) => api.put(`/admin/classes/${id}`, data),
  deleteClass: (id) => api.delete(`/admin/classes/${id}`),
  
  // Subjects
  getSubjects: () => api.get('/admin/subjects'),
  createSubject: (data) => api.post('/admin/subjects', data),
  updateSubject: (id, data) => api.put(`/admin/subjects/${id}`, data),
  deleteSubject: (id) => api.delete(`/admin/subjects/${id}`),
  
  // Teachers
  getTeachers: () => api.get('/admin/teachers'),
  createTeacher: (data) => api.post('/admin/teachers', data),
  updateTeacher: (id, data) => api.put(`/admin/teachers/${id}`, data),
  deleteTeacher: (id) => api.delete(`/admin/teachers/${id}`),
  
  // Students
  getStudents: () => api.get('/admin/students'),
  createStudent: (data) => api.post('/admin/students', data),
  updateStudent: (id, data) => api.put(`/admin/students/${id}`, data),
  deleteStudent: (id) => api.delete(`/admin/students/${id}`),
  
  // Announcements
  getAnnouncements: () => api.get('/admin/announcements'),
  createAnnouncement: (data) => api.post('/admin/announcements', data),
  deleteAnnouncement: (id) => api.delete(`/admin/announcements/${id}`),
  markAnnouncementRead: (id) => api.put(`/admin/announcements/${id}/read`),
  
  // Exam Sessions
  getExamSessions: () => api.get('/admin/exam-sessions'),
  createExamSession: (data) => api.post('/admin/exam-sessions', data),
  deleteExamSession: (id) => api.delete(`/admin/exam-sessions/${id}`)
};

// Teacher API calls
export const teacherAPI = {
  getMyStudents: () => api.get('/teacher/students'),
  getStudentPerformance: (studentId) => api.get(`/teacher/students/${studentId}/performance`),
  getClassSubjects: () => api.get('/teacher/subjects'),
  
  // Attendance
  markAttendance: (data) => api.post('/teacher/attendance', data),
  getAttendance: (params) => api.get('/teacher/attendance', { params }),
  
  // Exams
  createExam: (data) => api.post('/teacher/exams', data),
  getExams: () => api.get('/teacher/exams'),
  updateExam: (id, data) => api.put(`/teacher/exams/${id}`, data),
  deleteExam: (id) => api.delete(`/teacher/exams/${id}`),
  getExamSubjectMaxMarks: (params) => api.get('/teacher/exam-subject-marks', { params }),
  enterMarks: (data) => api.post('/teacher/marks', data),
  
  // Assignments
  createAssignment: (formData) => api.post('/teacher/assignments', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getAssignments: () => api.get('/teacher/assignments'),
  getAssignmentSubmissions: (assignmentId) => api.get(`/teacher/assignments/${assignmentId}/submissions`),
  deleteAssignment: (assignmentId) => api.delete(`/teacher/assignments/${assignmentId}`),
  approveSubmission: (submissionId) => api.put(`/teacher/submissions/${submissionId}/approve`),
  rejectSubmission: (submissionId) => api.put(`/teacher/submissions/${submissionId}/reject`),
  
  // Performance
  getClassPerformance: (params) => api.get('/teacher/performance', { params }),
  
  // Exam Sessions
  getExamSessions: () => api.get('/teacher/exam-sessions'),
  getExamSessionSubjects: (sessionId) => api.get(`/teacher/exam-sessions/${sessionId}/subjects`),
  enterExamSessionMarks: (data) => api.post('/teacher/exam-session-marks', data),
  getExamSessionMarks: (params) => api.get('/teacher/exam-session-marks', { params }),
  
  // Announcements
  getAnnouncements: () => api.get('/teacher/announcements'),
  createAnnouncement: (data) => api.post('/teacher/announcements', data),
  markAnnouncementRead: (id) => api.put(`/teacher/announcements/${id}/read`)
};

// Student API calls
export const studentAPI = {
  getMyMarks: () => api.get('/student/marks'),
  getMyExams: () => api.get('/student/exams'),
  getExamResults: (examId) => api.get(`/student/exams/${examId}/results`),
  getMyAttendance: () => api.get('/student/attendance'),
  getMyPerformance: (params) => api.get('/student/performance', { params }),
  getResultSheet: (params) => api.get('/student/result-sheet', { params }),
  
  // Assignments
  getMyAssignments: () => api.get('/student/assignments'),
  submitAssignment: (formData) => api.post('/student/assignments/submit', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Attendance
  getMyAttendance: () => api.get('/student/attendance'),
  getMyAttendanceDetails: (subjectId) => api.get(`/student/attendance/${subjectId}/details`),
  
  // Announcements
  getAnnouncements: () => api.get('/student/announcements'),
  markAnnouncementRead: (id) => api.put(`/student/announcements/${id}/read`)
};

// Notification API calls
export const notificationAPI = {
  getNotifications: () => api.get('/notifications'),
  markNotificationRead: (id) => api.put(`/notifications/${id}/read`),
  markAllNotificationsRead: () => api.put('/notifications/mark-all-read'),
  deleteNotification: (id) => api.delete(`/notifications/${id}`)
};

export default api;