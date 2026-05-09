import React, { useState, useEffect } from 'react';
import { Layout, Card, Button, Input, Select, Table, Toast, FileUpload } from '../components/UI';
import { teacherAPI, notificationAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import StudentPerformanceDetail from '../components/StudentPerformanceDetail';
import playNotificationSound from '../utils/notificationSound';

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [examSessions, setExamSessions] = useState([]);
  const [selectedExamSession, setSelectedExamSession] = useState(null);
  const [examSessionSubjects, setExamSessionSubjects] = useState([]);
  const [examSessionMarksData, setExamSessionMarksData] = useState([]);
  const [examSessionMarksForm, setExamSessionMarksForm] = useState({
    exam_session_id: '', subject_id: ''
  });
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [toast, setToast] = useState(null);
  const [editingExam, setEditingExam] = useState(null);
  const [marksData, setMarksData] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationCountRef = React.useRef(0);

  // Form states
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [attendanceData, setAttendanceData] = useState([]);
  
  const [examForm, setExamForm] = useState({
    name: '', semester: 6, exam_date: '', total_marks: 100, subjects: []
  });
  
  const [assignmentForm, setAssignmentForm] = useState({
    title: '', description: '', subject_id: '', due_date: '', file: null
  });
  
  const [marksForm, setMarksForm] = useState({
    exam_id: '', subject_id: ''
  });
  
  const [announcementForm, setAnnouncementForm] = useState({ title: '', content: '' });

  useEffect(() => {
    loadTeacherData();
  }, []);

  // Poll for new notifications every 15 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await notificationAPI.getNotifications();
        const newNotifications = res.data;
        const newUnreadCount = newNotifications.filter(n => !n.is_read).length;
        if (newUnreadCount > notificationCountRef.current) {
          playNotificationSound();
        }
        notificationCountRef.current = newUnreadCount;
        setNotifications(newNotifications);
      } catch (e) {}
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const loadTeacherData = async () => {
    try {
      const [studentsRes, subjectsRes, assignmentsRes, announcementsRes, examSessionsRes, notificationsRes] = await Promise.all([
        teacherAPI.getMyStudents(),
        teacherAPI.getClassSubjects(),
        teacherAPI.getAssignments(),
        teacherAPI.getAnnouncements(),
        teacherAPI.getExamSessions(),
        notificationAPI.getNotifications()
      ]);

      setStudents(studentsRes.data);
      setSubjects(subjectsRes.data);
      setAssignments(assignmentsRes.data);
      setAnnouncements(announcementsRes.data);
      setExamSessions(examSessionsRes.data);
      setNotifications(notificationsRes.data);
      notificationCountRef.current = notificationsRes.data.filter(n => !n.is_read).length;
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load teacher data' });
    } finally {
      setLoading(false);
    }
  };

  const loadAttendance = async () => {
    if (!selectedSubject || !attendanceDate) return;
    
    try {
      const response = await teacherAPI.getAttendance({
        date: attendanceDate,
        subject_id: selectedSubject
      });
      
      // Get the class_id for the selected subject
      const selectedSubjectData = subjects.find(s => s.id == selectedSubject);
      if (!selectedSubjectData) return;
      
      // Filter students to only show those from the same class as the selected subject
      const classStudents = students.filter(student => student.class_name === selectedSubjectData.class_name);
      
      // Initialize attendance data for students from the correct class only
      const attendanceMap = {};
      response.data.forEach(record => {
        attendanceMap[record.student_id] = record.status;
      });

      const initialAttendance = classStudents.map(student => ({
        student_id: student.id,
        student_name: student.full_name,
        roll_number: student.roll_number,
        status: attendanceMap[student.id] || 'absent'
      }));

      setAttendanceData(initialAttendance);
    } catch (error) {
      // If no attendance found, initialize with students from the correct class only
      const selectedSubjectData = subjects.find(s => s.id == selectedSubject);
      if (!selectedSubjectData) return;
      
      const classStudents = students.filter(student => student.class_name === selectedSubjectData.class_name);
      
      const initialAttendance = classStudents.map(student => ({
        student_id: student.id,
        student_name: student.full_name,
        roll_number: student.roll_number,
        status: 'absent'
      }));
      setAttendanceData(initialAttendance);
    }
  };

  const handleMarkAttendance = async () => {
    try {
      const attendanceRecords = attendanceData.map(record => ({
        student_id: record.student_id,
        subject_id: selectedSubject,
        date: attendanceDate,
        status: record.status
      }));

      await teacherAPI.markAttendance({ attendanceData: attendanceRecords });
      setToast({ type: 'success', message: 'Attendance marked successfully' });
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark attendance' });
    }
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      const examData = {
        ...examForm,
        subjects: subjects.map(subject => ({
          subject_id: subject.id,
          max_marks: examForm.total_marks // Use the total_marks from form instead of hardcoded 100
        }))
      };

      if (editingExam) {
        await teacherAPI.updateExam(editingExam.id, examForm);
        setToast({ type: 'success', message: 'Exam updated successfully' });
        setEditingExam(null);
      } else {
        await teacherAPI.createExam(examData);
        setToast({ type: 'success', message: 'Exam created successfully' });
      }
      
      setExamForm({ name: '', semester: 6, exam_date: '', total_marks: 100, subjects: [] });
      loadTeacherData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to save exam' });
    }
  };

  const handleEditExam = (exam) => {
    setExamForm({
      name: exam.name,
      semester: exam.semester,
      exam_date: exam.exam_date,
      total_marks: exam.total_marks
    });
    setEditingExam(exam);
  };

  const handleDeleteExam = async (examId) => {
    if (!window.confirm('Are you sure you want to delete this exam?')) return;
    
    try {
      await teacherAPI.deleteExam(examId);
      setToast({ type: 'success', message: 'Exam deleted successfully' });
      loadTeacherData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to delete exam' });
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('title', assignmentForm.title);
      formData.append('description', assignmentForm.description);
      formData.append('subject_id', assignmentForm.subject_id);
      formData.append('due_date', assignmentForm.due_date);
      formData.append('max_marks', assignmentForm.max_marks);
      if (assignmentForm.file) {
        formData.append('file', assignmentForm.file);
      }

      await teacherAPI.createAssignment(formData);
      setToast({ type: 'success', message: 'Assignment created successfully' });
      setAssignmentForm({ title: '', description: '', subject_id: '', due_date: '', file: null });
      loadTeacherData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to create assignment' });
    }
  };

  const handleViewSubmissions = async (assignment) => {
    try {
      setSelectedAssignment(assignment);
      const response = await teacherAPI.getAssignmentSubmissions(assignment.id);
      setSubmissions(response.data);
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load submissions' });
    }
  };

  const handleDownloadFile = async (filePath) => {
    if (filePath) {
      try {
        // Extract just the filename from the full path
        const filename = filePath.replace(/\\/g, '/').split('/').pop();
        const response = await fetch(`/api/download/${filename}`, {
          method: 'GET',
          credentials: 'include'
        });
        
        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        } else {
          setToast({ type: 'error', message: 'Failed to download file' });
        }
      } catch (error) {
        setToast({ type: 'error', message: 'Error downloading file' });
      }
    }
  };

  const loadExamSessionSubjects = async () => {
    if (!examSessionMarksForm.exam_session_id) return;
    
    try {
      const response = await teacherAPI.getExamSessionSubjects(examSessionMarksForm.exam_session_id);
      setExamSessionSubjects(response.data);
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load exam session subjects' });
    }
  };

  const loadExamSessionMarksData = async () => {
    if (!examSessionMarksForm.exam_session_id || !examSessionMarksForm.subject_id) return;
    
    try {
      const subjectData = examSessionSubjects.find(s => s.subject_id === examSessionMarksForm.subject_id);
      const maxMarks = subjectData?.max_marks || 100;

      // Only show students from the class this exam session belongs to
      const selectedSession = examSessions.find(s => s.id == examSessionMarksForm.exam_session_id);
      const sessionStudents = students.filter(s => s.class_name === selectedSession?.class_name);
      
      // Fetch existing marks for this exam session and subject
      const existingMarksResponse = await teacherAPI.getExamSessionMarks({
        exam_session_id: examSessionMarksForm.exam_session_id,
        subject_id: examSessionMarksForm.subject_id
      });
      
      const existingMarksMap = {};
      if (existingMarksResponse.data) {
        existingMarksResponse.data.forEach(mark => {
          existingMarksMap[mark.student_id] = mark.marks_obtained;
        });
      }
      
      const initialMarks = sessionStudents.map(student => ({
        student_id: student.id,
        student_name: student.full_name,
        roll_number: student.roll_number,
        exam_session_id: examSessionMarksForm.exam_session_id,
        subject_id: examSessionMarksForm.subject_id,
        marks_obtained: existingMarksMap[student.id] || '',
        max_marks: maxMarks
      }));
      setExamSessionMarksData(initialMarks);
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load marks data' });
    }
  };

  const handleEnterExamSessionMarks = async () => {
    try {
      const validMarks = examSessionMarksData.filter(mark => mark.marks_obtained !== '');
      if (validMarks.length === 0) {
        setToast({ type: 'error', message: 'Please enter marks for at least one student' });
        return;
      }

      await teacherAPI.enterExamSessionMarks({ marksData: validMarks });
      setToast({ type: 'success', message: 'Marks entered successfully' });
      setExamSessionMarksData([]);
      setExamSessionMarksForm({ exam_session_id: '', subject_id: '' });
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to enter marks' });
    }
  };

  const loadMarksData = async () => {
    if (!marksForm.exam_id || !marksForm.subject_id) return;
    
    try {
      // Fetch the correct max marks for this exam and subject
      const maxMarksResponse = await teacherAPI.getExamSubjectMaxMarks({
        exam_id: marksForm.exam_id,
        subject_id: marksForm.subject_id
      });
      
      const maxMarks = maxMarksResponse.data.max_marks;
      
      const initialMarks = students.map(student => ({
        student_id: student.id,
        student_name: student.full_name,
        roll_number: student.roll_number,
        exam_id: marksForm.exam_id,
        subject_id: marksForm.subject_id,
        marks_obtained: '',
        max_marks: maxMarks
      }));
      setMarksData(initialMarks);
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load marks data' });
    }
  };

  const handleEnterMarks = async () => {
    try {
      const validMarks = marksData.filter(mark => mark.marks_obtained !== '');
      if (validMarks.length === 0) {
        setToast({ type: 'error', message: 'Please enter marks for at least one student' });
        return;
      }

      await teacherAPI.enterMarks({ marksData: validMarks });
      setToast({ type: 'success', message: 'Marks entered successfully' });
      setMarksData([]);
      setMarksForm({ exam_id: '', subject_id: '' });
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to enter marks' });
    }
  };

  const loadClassPerformance = async () => {
    try {
      const response = await teacherAPI.getClassPerformance({ semester: 6 });
      setPerformance(response.data);
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load performance data' });
    }
  };

  useEffect(() => {
    if (activeTab === 'performance') {
      loadClassPerformance();
    }
  }, [activeTab]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (selectedSubject && attendanceDate && students.length > 0) {
      loadAttendance();
    }
  }, [selectedSubject, attendanceDate, students]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (examSessionMarksForm.exam_session_id) {
      loadExamSessionSubjects();
    }
  }, [examSessionMarksForm.exam_session_id]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (examSessionMarksForm.exam_session_id && examSessionMarksForm.subject_id && students.length > 0) {
      loadExamSessionMarksData();
    }
  }, [examSessionMarksForm.exam_session_id, examSessionMarksForm.subject_id, students, examSessionSubjects]);

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await teacherAPI.createAnnouncement(announcementForm);
      setToast({ type: 'success', message: 'Announcement created successfully' });
      setAnnouncementForm({ title: '', content: '' });
      loadTeacherData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to create announcement' });
    }
  };

  const handleApproveSubmission = async (submissionId) => {
    try {
      await teacherAPI.approveSubmission(submissionId);
      setToast({ type: 'success', message: 'Submission approved successfully' });
      if (selectedAssignment) {
        const response = await teacherAPI.getAssignmentSubmissions(selectedAssignment.id);
        setSubmissions(response.data);
      }
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to approve submission' });
    }
  };

  const handleRejectSubmission = async (submissionId) => {
    if (!window.confirm('Are you sure you want to reject this submission?')) return;
    
    try {
      await teacherAPI.rejectSubmission(submissionId);
      setToast({ type: 'success', message: 'Submission rejected successfully' });
      if (selectedAssignment) {
        const response = await teacherAPI.getAssignmentSubmissions(selectedAssignment.id);
        setSubmissions(response.data);
      }
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to reject submission' });
    }
  };

  const handleDeleteAssignment = async (assignmentId) => {
    if (!window.confirm('Are you sure you want to delete this assignment? This will also delete all submissions.')) return;
    
    try {
      await teacherAPI.deleteAssignment(assignmentId);
      setToast({ type: 'success', message: 'Assignment deleted successfully' });
      loadTeacherData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to delete assignment' });
    }
  };

  const handleMarkNotificationRead = async (notificationId, type) => {
    try {
      await notificationAPI.markNotificationRead(notificationId);
      setShowNotifications(false);
      if (type === 'assignment_submitted') setActiveTab('assignments');
      if (type === 'announcement') setActiveTab('announcements');
      loadTeacherData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark notification as read' });
    }
  };

  const handleMarkAnnouncementRead = async (announcementId) => {
    try {
      await teacherAPI.markAnnouncementRead(announcementId);
      loadTeacherData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark announcement as read' });
    }
  };

  const handleMarkAllAnnouncementsRead = async () => {
    try {
      await Promise.all(
        announcements.filter(a => !a.is_read).map(a => teacherAPI.markAnnouncementRead(a.id))
      );
      setToast({ type: 'success', message: 'All announcements marked as read' });
      loadTeacherData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark all as read' });
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    try {
      await notificationAPI.deleteNotification(notificationId);
      loadTeacherData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to delete notification' });
    }
  };

  const unreadNotificationCount = notifications.filter(n => !n.is_read).length;

  const renderDashboard = () => {
    const currentDate = new Date();
    const upcomingExams = examSessions.filter(session => new Date(session.exam_date) > currentDate).slice(0, 3);
    const recentAssignments = assignments.slice(0, 3);
    
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
        {/* Left Column */}
        <div>
          {/* Welcome Section */}
          <Card style={{ 
            background: 'linear-gradient(135deg, #e67e22 0%, #d35400 100%)', 
            color: 'white', 
            marginBottom: '2rem' 
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '2rem' }}>Welcome, {user?.user?.full_name || 'Teacher'}! </h2>
                <p style={{ margin: '0.5rem 0 0 0', opacity: 0.9 }}>
                  Ready to inspire minds today?
                </p>
              </div>
              <div style={{ fontSize: '4rem', opacity: 0.3 }}></div>
            </div>
          </Card>

          {/* Quick Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #3498db, #2980b9)', color: 'white' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{students.length}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>My Students</p>
            </Card>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #27ae60, #229954)', color: 'white' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{examSessions.length}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Exam Sessions</p>
            </Card>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #9b59b6, #8e44ad)', color: 'white' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{assignments.length}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Assignments</p>
            </Card>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #e74c3c, #c0392b)', color: 'white' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{subjects.length}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Subjects</p>
            </Card>
          </div>

          {/* Upcoming Exam Sessions */}
          <Card title=" Upcoming Exam Sessions" style={{ marginBottom: '2rem' }}>
            {upcomingExams.length > 0 ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {upcomingExams.map((session) => (
                  <div key={session.id} style={{
                    padding: '1rem',
                    backgroundColor: '#e8f4fd',
                    borderRadius: '8px',
                    borderLeft: '4px solid #3498db'
                  }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50' }}>{session.name}</h4>
                    <p style={{ margin: 0, color: '#7f8c8d' }}>
                       {new Date(session.exam_date).toLocaleDateString()} |  {session.class_name}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#7f8c8d', fontStyle: 'italic' }}>No upcoming exam sessions</p>
            )}
          </Card>

          {/* Recent Assignments */}
          <Card title=" Recent Assignments">
            {recentAssignments.length > 0 ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {recentAssignments.map((assignment) => (
                  <div key={assignment.id} style={{
                    padding: '1rem',
                    backgroundColor: '#f0f8e8',
                    borderRadius: '8px',
                    borderLeft: '4px solid #27ae60'
                  }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50' }}>{assignment.title}</h4>
                    <p style={{ margin: 0, color: '#7f8c8d' }}>
                       Due: {new Date(assignment.due_date).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#7f8c8d', fontStyle: 'italic' }}>No assignments yet</p>
            )}
          </Card>
        </div>

        {/* Right Column */}
        <div>
          {/* Create Announcement */}
          <Card title=" Create Announcement" style={{ marginBottom: '2rem' }}>
            <form onSubmit={handleCreateAnnouncement}>
              <Input
                label="Title"
                value={announcementForm.title}
                onChange={(e) => setAnnouncementForm({...announcementForm, title: e.target.value})}
                required
              />
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.5rem', 
                  fontWeight: '500',
                  color: '#2c3e50'
                }}>
                  Content <span style={{ color: '#e74c3c' }}>*</span>
                </label>
                <textarea
                  value={announcementForm.content}
                  onChange={(e) => setAnnouncementForm({...announcementForm, content: e.target.value})}
                  placeholder="Share something with everyone..."
                  rows={4}
                  required
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '1rem',
                    resize: 'vertical'
                  }}
                />
              </div>
              <Button type="submit" style={{ width: '100%' }}>Post Announcement</Button>
            </form>
          </Card>

          {/* Recent Announcements */}
          <Card title=" Recent Announcements" style={{ marginBottom: '2rem' }}>
            {announcements.slice(0, 3).map((announcement) => (
              <div key={announcement.id} style={{
                padding: '0.75rem',
                marginBottom: '0.75rem',
                backgroundColor: '#f8f9fa',
                borderRadius: '6px',
                borderLeft: '3px solid #e67e22'
              }}>
                <h5 style={{ margin: '0 0 0.25rem 0', color: '#2c3e50' }}>{announcement.title}</h5>
                <p style={{ 
                  margin: '0 0 0.25rem 0', 
                  fontSize: '0.85rem', 
                  color: '#495057',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {announcement.content}
                </p>
                <small style={{ color: '#6c757d' }}>By {announcement.created_by_name}</small>
              </div>
            ))}
            {announcements.length === 0 && (
              <p style={{ textAlign: 'center', color: '#7f8c8d', fontStyle: 'italic' }}>No announcements yet</p>
            )}
          </Card>

          {/* Quick Actions */}
          <Card title=" Quick Actions">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <Button 
                onClick={() => setActiveTab('attendance')}
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
              >
                 Mark Attendance
              </Button>
              <Button 
                onClick={() => setActiveTab('assignments')}
                variant="warning"
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
              >
                 New Assignment
              </Button>
              <Button 
                onClick={() => setActiveTab('exam-marks')}
                variant="secondary"
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
              >
                 Enter Exam Marks
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const renderStudents = () => {
    if (selectedStudent) {
      return (
        <StudentPerformanceDetail 
          studentId={selectedStudent} 
          onBack={() => setSelectedStudent(null)} 
        />
      );
    }

    // Group students by class
    const studentsByClass = students.reduce((acc, student) => {
      const className = student.class_name;
      if (!acc[className]) {
        acc[className] = [];
      }
      acc[className].push(student);
      return acc;
    }, {});

    return (
      <div>
        {Object.keys(studentsByClass).length === 0 ? (
          <Card title="My Students">
            <p style={{ textAlign: 'center', color: '#7f8c8d', padding: '2rem' }}>
              No students found. You may not be assigned to teach any subjects yet.
            </p>
          </Card>
        ) : (
          Object.entries(studentsByClass).map(([className, classStudents]) => (
            <Card key={className} title={`${className} (${classStudents.length} students)`} style={{ marginBottom: '1rem' }}>
              <Table
                headers={['Roll Number', 'Name', 'Email', 'Phone', 'Actions']}
                data={classStudents}
                renderRow={(student) => (
                  <>
                    <td style={{ padding: '1rem' }}>{student.roll_number}</td>
                    <td style={{ padding: '1rem' }}>{student.full_name}</td>
                    <td style={{ padding: '1rem' }}>{student.email}</td>
                    <td style={{ padding: '1rem' }}>{student.phone}</td>
                    <td style={{ padding: '1rem' }}>
                      <Button 
                        onClick={() => setSelectedStudent(student.id)}
                        variant="primary"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                      >
                         View Performance
                      </Button>
                    </td>
                  </>
                )}
              />
            </Card>
          ))
        )}
      </div>
    );
  };

  const renderAttendance = () => (
    <div>
      <Card title="Mark Attendance">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <Input
            label="Date"
            type="date"
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
          />
          <Select
            label="Subject"
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            options={subjects.map(s => ({ value: s.id, label: s.name }))}
          />
          <div style={{ display: 'flex', alignItems: 'end' }}>
            <Button onClick={handleMarkAttendance} disabled={!selectedSubject || attendanceData.length === 0}>
              Save Attendance
            </Button>
          </div>
        </div>
      </Card>

      {attendanceData.length > 0 && (
        <Card title="Student Attendance">
          <Table
            headers={['Roll Number', 'Student Name', 'Status']}
            data={attendanceData}
            renderRow={(record, index) => (
              <>
                <td style={{ padding: '1rem' }}>{record.roll_number}</td>
                <td style={{ padding: '1rem' }}>{record.student_name}</td>
                <td style={{ padding: '1rem' }}>
                  <Select
                    value={record.status}
                    onChange={(e) => {
                      const newData = [...attendanceData];
                      newData[index].status = e.target.value;
                      setAttendanceData(newData);
                    }}
                    options={[
                      { value: 'present', label: 'Present' },
                      { value: 'absent', label: 'Absent' }
                    ]}
                  />
                </td>
              </>
            )}
          />
        </Card>
      )}
    </div>
  );

  const renderExams = () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
      <Card title="Create New Exam">
        <form onSubmit={handleCreateExam}>
          <Input
            label="Exam Name"
            value={examForm.name}
            onChange={(e) => setExamForm({...examForm, name: e.target.value})}
            required
          />
          <Input
            label="Semester"
            type="number"
            value={examForm.semester}
            onChange={(e) => setExamForm({...examForm, semester: parseInt(e.target.value)})}
            required
          />
          <Input
            label="Exam Date"
            type="date"
            value={examForm.exam_date}
            onChange={(e) => setExamForm({...examForm, exam_date: e.target.value})}
            required
          />
          <Input
            label="Total Marks"
            type="number"
            value={examForm.total_marks}
            onChange={(e) => setExamForm({...examForm, total_marks: parseInt(e.target.value)})}
            required
          />
          <div style={{ display: 'flex', gap: '1rem' }}>
            <Button type="submit">{editingExam ? 'Update' : 'Create'} Exam</Button>
            {editingExam && (
              <Button 
                type="button" 
                onClick={() => {
                  setEditingExam(null);
                  setExamForm({ name: '', semester: 6, exam_date: '', total_marks: 100, subjects: [] });
                }}
                variant="secondary"
              >
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Card>
      
      <Card title="All Exams">
        <Table
          headers={['Name', 'Date', 'Semester', 'Total Marks', 'Actions']}
          data={exams}
          renderRow={(exam) => (
            <>
              <td style={{ padding: '1rem' }}>{exam.name}</td>
              <td style={{ padding: '1rem' }}>{new Date(exam.exam_date).toLocaleDateString()}</td>
              <td style={{ padding: '1rem' }}>{exam.semester}</td>
              <td style={{ padding: '1rem' }}>{exam.total_marks}</td>
              <td style={{ padding: '1rem' }}>
                <Button 
                  onClick={() => handleEditExam(exam)}
                  variant="warning"
                  style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                >
                  Edit
                </Button>
                <Button 
                  onClick={() => handleDeleteExam(exam.id)}
                  variant="danger"
                  style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                >
                  Delete
                </Button>
              </td>
            </>
          )}
        />
      </Card>
    </div>
  );

  const renderAssignments = () => (
    <div>
      {selectedAssignment ? (
        <div>
          <Card title={`Assignment Details`}>
            <div style={{ marginBottom: '1rem' }}>
              <Button 
                onClick={() => {
                  setSelectedAssignment(null);
                  setSubmissions([]);
                }}
                variant="secondary"
              >
                 Back to Assignments
              </Button>
            </div>
            
            <div style={{ 
              padding: '1.5rem', 
              backgroundColor: '#f8f9fa', 
              borderRadius: '8px', 
              marginBottom: '2rem',
              border: '1px solid #dee2e6'
            }}>
              <h3 style={{ margin: '0 0 1rem 0', color: '#2c3e50' }}>{selectedAssignment.title}</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <strong>Subject:</strong> {selectedAssignment.subject_name}
                </div>
                <div>
                  <strong>Due Date:</strong> {new Date(selectedAssignment.due_date).toLocaleDateString()}
                </div>
                <div>
                  <strong>Created:</strong> {new Date(selectedAssignment.created_at).toLocaleDateString()}
                </div>
              </div>
              {selectedAssignment.description && (
                <div style={{ marginBottom: '1rem' }}>
                  <strong>Description:</strong>
                  <p style={{ margin: '0.5rem 0 0 0', color: '#495057' }}>{selectedAssignment.description}</p>
                </div>
              )}
              {selectedAssignment.attachment_path && (
                <div>
                  <strong>Attachment:</strong>
                  <Button 
                    onClick={() => handleDownloadFile(selectedAssignment.attachment_path)}
                    variant="primary"
                    style={{ marginLeft: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                  >
                     Download File
                  </Button>
                </div>
              )}
            </div>
          </Card>
          
          <Card title={`Student Submissions (${submissions.length})`}>
            
            {submissions.length > 0 ? (
              <Table
                headers={['Roll Number', 'Student Name', 'Submitted At', 'Submission Text', 'Attachment', 'Status', 'Actions']}
                data={submissions}
                renderRow={(submission) => (
                  <>
                    <td style={{ padding: '1rem' }}>{submission.roll_number}</td>
                    <td style={{ padding: '1rem' }}>{submission.student_name}</td>
                    <td style={{ padding: '1rem' }}>
                      {new Date(submission.submitted_at).toLocaleString()}
                    </td>
                    <td style={{ padding: '1rem', maxWidth: '200px' }}>
                      {submission.submission_text || 'No text submitted'}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {submission.attachment_path ? (
                        <Button 
                          onClick={() => handleDownloadFile(submission.attachment_path)}
                          variant="primary"
                          style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                        >
                           Download
                        </Button>
                      ) : (
                        <span style={{ color: '#95a5a6', fontSize: '0.9rem' }}>No File</span>
                      )}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.8rem',
                        backgroundColor: 
                          submission.status === 'approved' ? '#d4edda' :
                          submission.status === 'rejected' ? '#f8d7da' : '#fff3cd',
                        color: 
                          submission.status === 'approved' ? '#155724' :
                          submission.status === 'rejected' ? '#721c24' : '#856404'
                      }}>
                        {submission.status === 'approved' ? 'Approved' :
                         submission.status === 'rejected' ? 'Rejected' : 'Pending'}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {submission.status === 'pending' && (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <Button 
                            onClick={() => handleApproveSubmission(submission.id)}
                            variant="success"
                            style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                          >
                             Approve
                          </Button>
                          <Button 
                            onClick={() => handleRejectSubmission(submission.id)}
                            variant="danger"
                            style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                          >
                             Reject
                          </Button>
                        </div>
                      )}
                      {submission.status !== 'pending' && submission.reviewed_by_name && (
                        <small style={{ color: '#6c757d' }}>
                          By: {submission.reviewed_by_name}
                        </small>
                      )}
                    </td>
                  </>
                )}
              />
            ) : (
              <p>No submissions yet for this assignment.</p>
            )}
          </Card>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
          <Card title="Create New Assignment">
            <form onSubmit={handleCreateAssignment}>
              <Input
                label="Title"
                value={assignmentForm.title}
                onChange={(e) => setAssignmentForm({...assignmentForm, title: e.target.value})}
                required
              />
              <Input
                label="Description"
                value={assignmentForm.description}
                onChange={(e) => setAssignmentForm({...assignmentForm, description: e.target.value})}
              />
              <Select
                label="Subject"
                value={assignmentForm.subject_id}
                onChange={(e) => setAssignmentForm({...assignmentForm, subject_id: e.target.value})}
                options={subjects.map(s => ({ value: s.id, label: s.name }))}
                required
              />
              <Input
                label="Due Date"
                type="date"
                value={assignmentForm.due_date}
                onChange={(e) => setAssignmentForm({...assignmentForm, due_date: e.target.value})}
                required
              />
              <FileUpload
                label="Upload File (Optional)"
                onChange={(e) => setAssignmentForm({...assignmentForm, file: e.target.files[0]})}
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
              />
              <Button type="submit">Create Assignment</Button>
            </form>
          </Card>
          
          <Card title="All Assignments">
            <Table
              headers={['Title', 'Subject', 'Due Date', 'Actions']}
              data={assignments}
              renderRow={(assignment) => (
                <>
                  <td style={{ padding: '1rem' }}>{assignment.title}</td>
                  <td style={{ padding: '1rem' }}>{assignment.subject_name}</td>
                  <td style={{ padding: '1rem' }}>{new Date(assignment.due_date).toLocaleDateString()}</td>
                  <td style={{ padding: '1rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <Button 
                        onClick={() => handleViewSubmissions(assignment)}
                        variant="primary"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                      >
                        View Submissions
                      </Button>
                      <Button 
                        onClick={() => handleDeleteAssignment(assignment.id)}
                        variant="danger"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </>
              )}
            />
          </Card>
        </div>
      )}
    </div>
  );

  const renderExamSessionMarks = () => (
    <div>
      <Card title="Enter Exam Session Marks">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <Select
            label="Select Exam Session"
            value={examSessionMarksForm.exam_session_id}
            onChange={(e) => setExamSessionMarksForm({...examSessionMarksForm, exam_session_id: e.target.value, subject_id: ''})}
            options={examSessions.map(session => ({ value: session.id, label: `${session.name}  ${session.class_name} (${new Date(session.exam_date).toLocaleDateString()})` }))}
          />
          <Select
            label="Select Subject"
            value={examSessionMarksForm.subject_id}
            onChange={(e) => setExamSessionMarksForm({...examSessionMarksForm, subject_id: e.target.value})}
            options={examSessionSubjects.map(subject => ({ value: subject.subject_id, label: subject.subject_name }))}
            disabled={!examSessionMarksForm.exam_session_id}
          />
          <div style={{ display: 'flex', alignItems: 'end' }}>
            <Button onClick={handleEnterExamSessionMarks} disabled={examSessionMarksData.length === 0}>
              Save Marks
            </Button>
          </div>
        </div>
      </Card>

      {examSessionMarksData.length > 0 && (
        <Card title="Student Marks Entry">
          <Table
            headers={['Roll Number', 'Student Name', 'Marks Obtained', 'Max Marks']}
            data={examSessionMarksData}
            renderRow={(record, index) => (
              <>
                <td style={{ padding: '1rem' }}>{record.roll_number}</td>
                <td style={{ padding: '1rem' }}>{record.student_name}</td>
                <td style={{ padding: '1rem' }}>
                  <Input
                    type="number"
                    min="0"
                    max={record.max_marks}
                    value={record.marks_obtained}
                    onChange={(e) => {
                      const newData = [...examSessionMarksData];
                      newData[index].marks_obtained = e.target.value;
                      setExamSessionMarksData(newData);
                    }}
                    placeholder="Enter marks"
                  />
                </td>
                <td style={{ padding: '1rem' }}>
                  <span style={{ fontWeight: 'bold' }}>{record.max_marks}</span>
                </td>
              </>
            )}
          />
        </Card>
      )}
    </div>
  );

  const renderPerformance = () => (
    <Card title="Class Performance Analytics">
      {performance.length > 0 ? (
        <Table
          headers={['Roll Number', 'Student Name', 'Attendance %', 'Assignment %', 'Exam %', 'Overall Score', 'Category']}
          data={performance}
          renderRow={(perf) => (
            <>
              <td style={{ padding: '1rem' }}>{perf.roll_number}</td>
              <td style={{ padding: '1rem' }}>{perf.student_name}</td>
              <td style={{ padding: '1rem' }}>{perf.attendancePercentage}%</td>
              <td style={{ padding: '1rem' }}>{perf.assignmentCompletionPercentage}%</td>
              <td style={{ padding: '1rem' }}>{perf.examAveragePercentage}%</td>
              <td style={{ padding: '1rem' }}>{perf.overallScore}%</td>
              <td style={{ 
                padding: '1rem',
                color: perf.performanceCategory === 'Excellent' ? '#27ae60' :
                       perf.performanceCategory === 'Good' ? '#3498db' :
                       perf.performanceCategory === 'Average' ? '#f39c12' : '#e74c3c'
              }}>
                <strong>{perf.performanceCategory}</strong>
              </td>
            </>
          )}
        />
      ) : (
        <p>No performance data available. Please ensure students have attendance, assignments, and exam records.</p>
      )}
    </Card>
  );

  const renderAnnouncements = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ margin: 0, color: '#2c3e50' }}> All Announcements</h3>
        {announcements.some(a => !a.is_read) && (
          <Button onClick={handleMarkAllAnnouncementsRead} variant="secondary">
             Mark All as Read
          </Button>
        )}
      </div>
      <Card>
        {announcements.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#7f8c8d', fontStyle: 'italic', padding: '2rem' }}>No announcements yet</p>
        ) : (
          <div style={{ display: 'grid', gap: '1rem' }}>
            {announcements.map((announcement) => (
              <div
                key={announcement.id}
                onClick={() => handleMarkAnnouncementRead(announcement.id)}
                style={{
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #dee2e6',
                  backgroundColor: announcement.is_read ? 'white' : '#fff8e8',
                  borderLeft: `4px solid ${announcement.is_read ? '#dee2e6' : '#e67e22'}`,
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50', fontWeight: announcement.is_read ? 'normal' : 'bold' }}>
                    {announcement.title}
                  </h4>
                  {!announcement.is_read && (
                    <span style={{ fontSize: '0.7rem', backgroundColor: '#e67e22', color: 'white', padding: '0.2rem 0.5rem', borderRadius: '10px', whiteSpace: 'nowrap' }}>New</span>
                  )}
                </div>
                <p style={{ margin: '0 0 0.5rem 0', color: '#495057' }}>{announcement.content}</p>
                <small style={{ color: '#6c757d' }}>By {announcement.created_by_name}  {new Date(announcement.created_at).toLocaleString()}</small>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', component: renderDashboard },
    { id: 'students', label: 'My Students', component: renderStudents },
    { id: 'attendance', label: 'Attendance', component: renderAttendance },
    { id: 'exam-marks', label: 'Exam Marks', component: renderExamSessionMarks },
    { id: 'assignments', label: 'Assignments', component: renderAssignments },
    { id: 'performance', label: 'Performance', component: renderPerformance },
    { id: 'announcements', label: 'Announcements', component: renderAnnouncements }
  ];

  return (
    <Layout title="Teacher Dashboard">
      <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          {tabs.map(tab => (
            <Button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              variant={activeTab === tab.id ? 'primary' : 'secondary'}
              style={{ marginRight: '0.5rem', marginBottom: '0.5rem' }}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        
        <div style={{ position: 'relative' }}>
          <Button
            onClick={() => setShowNotifications(!showNotifications)}
            variant={unreadNotificationCount > 0 ? 'warning' : 'secondary'}
            style={{ position: 'relative' }}
          >
             Notifications
            {unreadNotificationCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-5px',
                right: '-5px',
                backgroundColor: '#e74c3c',
                color: 'white',
                borderRadius: '50%',
                width: '20px',
                height: '20px',
                fontSize: '0.7rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {unreadNotificationCount}
              </span>
            )}
          </Button>
          
          {showNotifications && (
            <div style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              width: '400px',
              maxHeight: '500px',
              overflowY: 'auto',
              backgroundColor: 'white',
              border: '1px solid #ddd',
              borderRadius: '8px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              zIndex: 1000,
              marginTop: '0.5rem'
            }}>
              <div style={{ padding: '1rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0 }}>Notifications</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {notifications.some(n => !n.is_read) && (
                    <button
                      onClick={async () => { await notificationAPI.markAllNotificationsRead(); const res = await notificationAPI.getNotifications(); setNotifications(res.data); notificationCountRef.current = 0; }}
                      style={{ background: 'none', border: '1px solid #3498db', borderRadius: '4px', padding: '0.25rem 0.5rem', fontSize: '0.75rem', cursor: 'pointer', color: '#3498db' }}
                    >Mark all read</button>
                  )}
                  <button
                    onClick={() => setShowNotifications(false)}
                    style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#6c757d' }}
                  ></button>
                </div>
              </div>
              {notifications.length === 0 ? (
                <div style={{ padding: '1rem', textAlign: 'center', color: '#7f8c8d' }}>
                  No notifications
                </div>
              ) : (
                notifications.map((notification) => (
                  <div key={notification.id} style={{
                    padding: '1rem',
                    borderBottom: '1px solid #eee',
                    backgroundColor: notification.is_read ? 'white' : '#f8f9fa',
                    position: 'relative'
                  }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteNotification(notification.id);
                      }}
                      style={{
                        position: 'absolute',
                        top: '0.5rem',
                        right: '0.5rem',
                        background: 'none',
                        border: 'none',
                        fontSize: '1.2rem',
                        cursor: 'pointer',
                        color: '#6c757d',
                        padding: '0.25rem'
                      }}
                      title="Delete notification"
                    >
                      
                    </button>
                    <div
                      onClick={() => handleMarkNotificationRead(notification.id, notification.type)}
                      style={{ cursor: 'pointer', paddingRight: '2rem' }}
                    >
                      <h5 style={{ 
                        margin: '0 0 0.5rem 0', 
                        fontWeight: notification.is_read ? 'normal' : 'bold',
                        color: '#2c3e50' 
                      }}>
                        {notification.title}
                      </h5>
                      <p style={{ 
                        margin: '0 0 0.5rem 0', 
                        fontSize: '0.9rem', 
                        color: '#495057',
                        fontWeight: notification.is_read ? 'normal' : '500'
                      }}>
                        {notification.message}
                      </p>
                      <small style={{ color: '#6c757d' }}>
                        {new Date(notification.created_at).toLocaleString()}
                      </small>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {tabs.find(tab => tab.id === activeTab)?.component()}
      
      {toast && (
        <Toast 
          type={toast.type} 
          message={toast.message} 
          onClose={() => setToast(null)} 
        />
      )}
    </Layout>
  );
};

export default TeacherDashboard;