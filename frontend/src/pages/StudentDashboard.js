import React, { useState, useEffect } from 'react';
import { Layout, Card, Button, Table, Loading, Toast, Textarea, FileUpload } from '../components/UI';
import { studentAPI, notificationAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import playNotificationSound from '../utils/notificationSound';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [marks, setMarks] = useState([]);
  const [exams, setExams] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [performance, setPerformance] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [selectedExamSession, setSelectedExamSession] = useState(null);
  const [examResults, setExamResults] = useState(null);
  const [studentInfo, setStudentInfo] = useState(null);
  const [toast, setToast] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissionForm, setSubmissionForm] = useState({ submission_text: '', file: null });
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const notificationCountRef = React.useRef(0);
  const [selectedSubjectAttendance, setSelectedSubjectAttendance] = useState(null);
  const [attendanceDetails, setAttendanceDetails] = useState([]);

  useEffect(() => {
    loadStudentData();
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

  const loadStudentData = async () => {
    try {
      const [marksRes, examsRes, assignmentsRes, attendanceRes, performanceRes, announcementsRes, notificationsRes] = await Promise.all([
        studentAPI.getMyMarks(),
        studentAPI.getMyExams(),
        studentAPI.getMyAssignments(),
        studentAPI.getMyAttendance(),
        studentAPI.getMyPerformance({ semester: 6 }),
        studentAPI.getAnnouncements(),
        notificationAPI.getNotifications()
      ]);

      setMarks(marksRes.data);
      setExams(examsRes.data);
      setAssignments(assignmentsRes.data);
      setAttendance(attendanceRes.data);
      setPerformance(performanceRes.data);
      setAnnouncements(announcementsRes.data);
      setNotifications(notificationsRes.data);
      notificationCountRef.current = notificationsRes.data.filter(n => !n.is_read).length;
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load student data' });
    } finally {
      setLoading(false);
    }
  };

  const handleMarkNotificationRead = async (notificationId, type) => {
    try {
      await notificationAPI.markNotificationRead(notificationId);
      setShowNotifications(false);
      // Redirect to relevant tab based on notification type
      if (type === 'assignment_created' || type === 'assignment_approved' || type === 'assignment_rejected') {
        setActiveTab('assignments');
      } else if (type === 'exam_marks') {
        setActiveTab('marks');
      } else if (type === 'announcement') {
        setActiveTab('announcements');
      }
      loadStudentData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark notification as read' });
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    try {
      await notificationAPI.deleteNotification(notificationId);
      loadStudentData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to delete notification' });
    }
  };

  const handleMarkAllAnnouncementsRead = async () => {
    try {
      await Promise.all(
        announcements.filter(a => !a.is_read).map(a => studentAPI.markAnnouncementRead(a.id))
      );
      setToast({ type: 'success', message: 'All announcements marked as read' });
      loadStudentData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark all as read' });
    }
  };

  const handleMarkAsRead = async (announcementId) => {
    try {
      await studentAPI.markAnnouncementRead(announcementId);
      loadStudentData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark announcement as read' });
    }
  };

  const handleViewAttendanceDetails = async (subjectId, subjectName) => {
    try {
      const response = await studentAPI.getMyAttendanceDetails(subjectId);
      setAttendanceDetails(response.data);
      setSelectedSubjectAttendance(subjectName);
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load attendance details' });
    }
  };

  const unreadNotificationCount = notifications.filter(n => !n.is_read).length;
  const unreadCount = announcements.filter(a => !a.is_read).length;

  const loadExamResults = async (examSessionId) => {
    try {
      const examResponse = await studentAPI.getExamResults(examSessionId);
      setExamResults(examResponse.data);
      setStudentInfo(examResponse.data.student_info);
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load exam results' });
    }
  };

  const handlePrintResult = () => {
    window.print();
  };

  const handleSubmissionChange = (e) => {
    const { name, value } = e.target;
    setSubmissionForm(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    setSubmissionForm(prev => ({ ...prev, file: e.target.files[0] }));
  };

  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('assignment_id', selectedAssignment.id);
      formData.append('submission_text', submissionForm.submission_text);
      if (submissionForm.file) {
        formData.append('file', submissionForm.file);
      }

      await studentAPI.submitAssignment(formData);
      setToast({ type: 'success', message: 'Assignment submitted successfully' });
      setSelectedAssignment(null);
      setSubmissionForm({ submission_text: '', file: null });
      loadStudentData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to submit assignment' });
    }
  };

  if (loading) return <Layout title="Student Dashboard"><Loading /></Layout>;

  const renderProfile = () => {
    const currentDate = new Date();
    const upcomingExams = exams.filter(exam => new Date(exam.exam_date) > currentDate).slice(0, 3);
    const pendingAssignments = assignments.filter(a => !a.submitted_at).slice(0, 3);
    const avgAttendance = performance?.current_calculation?.attendancePercentage || 0;
    
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
        {/* Left Column */}
        <div>
          {/* Welcome Section */}
          <Card style={{ 
            background: 'linear-gradient(135deg, #9b59b6 0%, #8e44ad 100%)', 
            color: 'white', 
            marginBottom: '2rem' 
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '2rem' }}>Hello, {user?.user?.full_name || 'Student'}! </h2>
                <p style={{ margin: '0.5rem 0 0 0', opacity: 0.9 }}>
                  Keep up the great work in your studies!
                </p>
              </div>
              <div style={{ fontSize: '4rem', opacity: 0.3 }}></div>
            </div>
          </Card>

          {/* Academic Overview */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #3498db, #2980b9)', color: 'white' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{exams.length}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Total Exams</p>
            </Card>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #27ae60, #229954)', color: 'white' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{assignments.filter(a => a.submission_status === 'approved').length}/{assignments.length}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Assignments Submitted</p>
            </Card>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #e67e22, #d35400)', color: 'white' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{avgAttendance}%</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Attendance</p>
            </Card>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #e74c3c, #c0392b)', color: 'white' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ 
                color: 'white', 
                fontSize: '1.2rem', 
                margin: '0 0 0.5rem 0' 
              }}>
                {performance?.current_calculation?.performanceCategory || 'N/A'}
              </h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Performance</p>
            </Card>
          </div>

          {/* Performance Breakdown */}
          {performance?.current_calculation && (
            <Card title=" Performance Breakdown" style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: '#e8f4fd', borderRadius: '8px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}></div>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#3498db' }}>Attendance</h4>
                  <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold', color: '#2c3e50' }}>
                    {performance.current_calculation.attendancePercentage}%
                  </p>
                </div>
                <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: '#e8f5e8', borderRadius: '8px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}></div>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#27ae60' }}>Assignments</h4>
                  <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold', color: '#2c3e50' }}>
                    {performance.current_calculation.assignmentCompletionPercentage}%
                  </p>
                </div>
                <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: '#fef9e7', borderRadius: '8px' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}></div>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#f39c12' }}>Exams</h4>
                  <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold', color: '#2c3e50' }}>
                    {performance.current_calculation.examAveragePercentage}%
                  </p>
                </div>
              </div>
              <div style={{ 
                textAlign: 'center', 
                padding: '1rem', 
                backgroundColor: '#f8f9fa', 
                borderRadius: '8px',
                marginTop: '1rem'
              }}>
                <h3 style={{ margin: 0, color: '#2c3e50' }}>
                  Overall Score: {performance.current_calculation.overallScore}%
                </h3>
              </div>
            </Card>
          )}

          {/* Upcoming Exams */}
          <Card title=" Upcoming Exams" style={{ marginBottom: '2rem' }}>
            {upcomingExams.length > 0 ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {upcomingExams.map((exam) => (
                  <div key={exam.id} style={{
                    padding: '1rem',
                    backgroundColor: '#e8f4fd',
                    borderRadius: '8px',
                    borderLeft: '4px solid #3498db'
                  }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50' }}>{exam.name}</h4>
                    <p style={{ margin: 0, color: '#7f8c8d' }}>
                       {new Date(exam.exam_date).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#7f8c8d', fontStyle: 'italic' }}>No upcoming exams</p>
            )}
          </Card>
        </div>

        {/* Right Column */}
        <div>
          {/* Pending Assignments */}
          <Card title=" Pending Assignments" style={{ marginBottom: '2rem' }}>
            {pendingAssignments.length > 0 ? (
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {pendingAssignments.map((assignment) => (
                  <div key={assignment.id} style={{
                    padding: '0.75rem',
                    backgroundColor: '#fef9e7',
                    borderRadius: '6px',
                    borderLeft: '3px solid #f39c12'
                  }}>
                    <h5 style={{ margin: '0 0 0.25rem 0', color: '#2c3e50' }}>{assignment.title}</h5>
                    <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.85rem', color: '#7f8c8d' }}>
                      Due: {new Date(assignment.due_date).toLocaleDateString()}
                    </p>
                    <Button 
                      onClick={() => setActiveTab('assignments')}
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}
                    >
                      Submit Now
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#7f8c8d', fontStyle: 'italic' }}>All caught up! </p>
            )}
          </Card>

          {/* Recent Announcements */}
          <Card title=" Announcements" style={{ marginBottom: '2rem' }}>
            {announcements.slice(0, 4).map((announcement) => (
              <div key={announcement.id} style={{
                padding: '0.75rem',
                marginBottom: '0.75rem',
                backgroundColor: '#f8f9fa',
                borderRadius: '6px',
                borderLeft: '3px solid #9b59b6'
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
                onClick={() => setActiveTab('assignments')}
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
              >
                 View Assignments
              </Button>
              <Button 
                onClick={() => setActiveTab('marks')}
                variant="success"
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
              >
                 View Exam Results
              </Button>
              <Button 
                onClick={() => setActiveTab('attendance')}
                variant="warning"
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
              >
                 View Attendance
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const renderMyExams = () => {
    if (selectedExamSession) {
      return (
        <div>
          <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Button 
              onClick={() => {
                setSelectedExamSession(null);
                setExamResults(null);
                setStudentInfo(null);
              }}
              variant="secondary"
            >
               Back to Exam Sessions
            </Button>
            <Button 
              onClick={handlePrintResult}
              variant="success"
            >
               Print Result
            </Button>
          </div>
          
          {examResults && (
            <div>
              {/* Print Styles */}
              <style>{`
                @media print {
                  body * { visibility: hidden; }
                  .print-area, .print-area * { visibility: visible; }
                  .print-area { 
                    position: absolute; 
                    left: 0; 
                    top: 0; 
                    width: 100%; 
                    padding: 20px;
                    font-size: 12px;
                  }
                  .no-print { display: none !important; }
                  .print-header { 
                    text-align: center; 
                    border-bottom: 2px solid #000; 
                    padding-bottom: 10px; 
                    margin-bottom: 20px;
                  }
                  .print-table { 
                    width: 100%; 
                    border-collapse: collapse; 
                    margin-top: 10px;
                  }
                  .print-table th, .print-table td { 
                    border: 1px solid #000; 
                    padding: 5px; 
                    text-align: left;
                  }
                  .print-table th { 
                    background-color: #f0f0f0; 
                    font-weight: bold;
                  }
                }
                @media screen {
                  .print-area { display: none; }
                }
              `}</style>
              
              <div className="print-area">
                {/* Print Header */}
                <div className="print-header">
                  <h1 style={{ margin: 0, fontSize: '24px' }}>ClassMate Institute</h1>
                  <h2 style={{ margin: '5px 0', fontSize: '18px' }}>Examination Result Sheet</h2>
                  <p style={{ margin: 0, fontSize: '14px' }}>Academic Session 2024</p>
                </div>

                {/* Student Information */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                  <div>
                    <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', borderBottom: '1px solid #ccc' }}>Student Information</h3>
                    <p style={{ margin: '5px 0' }}><strong>Name:</strong> {studentInfo?.student_name || 'N/A'}</p>
                    <p style={{ margin: '5px 0' }}><strong>Roll Number:</strong> {studentInfo?.roll_number || 'N/A'}</p>
                    <p style={{ margin: '5px 0' }}><strong>Class:</strong> {studentInfo?.class_name || 'N/A'}</p>
                  </div>
                  <div>
                    <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', borderBottom: '1px solid #ccc' }}>Exam Information</h3>
                    <p style={{ margin: '5px 0' }}><strong>Exam:</strong> {examResults.exam_info?.exam_name}</p>
                    <p style={{ margin: '5px 0' }}><strong>Date:</strong> {new Date(examResults.exam_info?.exam_date).toLocaleDateString()}</p>
                    <p style={{ margin: '5px 0' }}><strong>Total Marks:</strong> {examResults.summary.total_marks_obtained}/{examResults.summary.total_max_marks}</p>
                    <p style={{ margin: '5px 0' }}><strong>Percentage:</strong> {examResults.summary.percentage}%</p>
                  </div>
                </div>

                {/* Marks Table */}
                <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', borderBottom: '1px solid #ccc' }}>Subject-wise Performance</h3>
                <table className="print-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Max Marks</th>
                      <th>Pass Marks</th>
                      <th>Marks Obtained</th>
                      <th>Percentage</th>
                      <th>Grade</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {examResults.subjects.map((subject, index) => {
                      const percentage = Math.round((subject.marks_obtained / subject.max_marks) * 100);
                      const grade = percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B+' : percentage >= 60 ? 'B' : percentage >= 50 ? 'C' : 'F';
                      const isPassed = subject.marks_obtained >= subject.pass_marks;
                      
                      return (
                        <tr key={index}>
                          <td>{subject.subject_name}</td>
                          <td>{subject.max_marks}</td>
                          <td>{subject.pass_marks}</td>
                          <td>{subject.marks_obtained}</td>
                          <td>{percentage}%</td>
                          <td>{grade}</td>
                          <td>{isPassed ? 'Pass' : 'Fail'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Summary */}
                <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div>
                    <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', borderBottom: '1px solid #ccc' }}>Result Summary</h3>
                    <p style={{ margin: '5px 0' }}><strong>Overall Percentage:</strong> {examResults.summary.percentage}%</p>
                    <p style={{ margin: '5px 0' }}><strong>Overall Grade:</strong> {
                      examResults.summary.percentage >= 90 ? 'A+' : 
                      examResults.summary.percentage >= 80 ? 'A' : 
                      examResults.summary.percentage >= 70 ? 'B+' : 
                      examResults.summary.percentage >= 60 ? 'B' : 
                      examResults.summary.percentage >= 50 ? 'C' : 'F'
                    }</p>
                    <p style={{ margin: '5px 0' }}><strong>Result:</strong> {
                      examResults.subjects.every(s => s.marks_obtained >= s.pass_marks) ? 'PASS' : 'FAIL'
                    }</p>
                  </div>
                  <div>
                    <h3 style={{ margin: '0 0 10px 0', fontSize: '16px', borderBottom: '1px solid #ccc' }}>Remarks</h3>
                    <p style={{ margin: '5px 0', fontSize: '12px' }}>Generated on: {new Date().toLocaleDateString()}</p>
                    <p style={{ margin: '5px 0', fontSize: '12px' }}>ClassMate Student Management System</p>
                  </div>
                </div>
              </div>

              {/* Screen View */}
              <div className="no-print">
                <Card title={`Results: ${examResults.exam_info?.exam_name}`}>
                  <div style={{ marginBottom: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
                    <h4 style={{ margin: '0 0 1rem 0', color: '#2c3e50' }}>Exam Summary</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                      <div>
                        <strong>Total Marks:</strong> {examResults.summary.total_marks_obtained}/{examResults.summary.total_max_marks}
                      </div>
                      <div>
                        <strong>Percentage:</strong> 
                        <span style={{
                          color: examResults.summary.percentage >= 75 ? '#27ae60' : 
                                 examResults.summary.percentage >= 50 ? '#f39c12' : '#e74c3c',
                          fontWeight: 'bold',
                          marginLeft: '0.5rem'
                        }}>
                          {examResults.summary.percentage}%
                        </span>
                      </div>
                      <div>
                        <strong>Date:</strong> {new Date(examResults.exam_info?.exam_date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  
                  <Table
                    headers={['Subject', 'Marks Obtained', 'Max Marks', 'Pass Marks', 'Percentage', 'Grade', 'Status']}
                    data={examResults.subjects}
                    renderRow={(subject) => {
                      const percentage = Math.round((subject.marks_obtained / subject.max_marks) * 100);
                      const grade = percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B+' : percentage >= 60 ? 'B' : percentage >= 50 ? 'C' : 'F';
                      const isPassed = subject.marks_obtained >= subject.pass_marks;
                      
                      return (
                        <>
                          <td style={{ padding: '1rem' }}>{subject.subject_name}</td>
                          <td style={{ padding: '1rem' }}>{subject.marks_obtained}</td>
                          <td style={{ padding: '1rem' }}>{subject.max_marks}</td>
                          <td style={{ padding: '1rem' }}>{subject.pass_marks}</td>
                          <td style={{ padding: '1rem' }}>
                            <span style={{
                              color: percentage >= 75 ? '#27ae60' : percentage >= 50 ? '#f39c12' : '#e74c3c',
                              fontWeight: 'bold'
                            }}>
                              {percentage}%
                            </span>
                          </td>
                          <td style={{ padding: '1rem' }}>
                            <span style={{
                              color: grade === 'A+' || grade === 'A' ? '#27ae60' : 
                                     grade === 'B+' || grade === 'B' ? '#3498db' : 
                                     grade === 'C' ? '#f39c12' : '#e74c3c',
                              fontWeight: 'bold'
                            }}>
                              {grade}
                            </span>
                          </td>
                          <td style={{ padding: '1rem' }}>
                            <span style={{
                              padding: '0.25rem 0.5rem',
                              borderRadius: '4px',
                              fontSize: '0.8rem',
                              backgroundColor: isPassed ? '#d4edda' : '#f8d7da',
                              color: isPassed ? '#155724' : '#721c24'
                            }}>
                              {isPassed ? 'Pass' : 'Fail'}
                            </span>
                          </td>
                        </>
                      );
                    }}
                  />
                </Card>
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <Card title="My Exam Sessions">
        <div style={{ display: 'grid', gap: '1rem' }}>
          {exams.map((examSession) => (
            <div key={examSession.id} style={{
              padding: '1.5rem',
              border: '1px solid #dee2e6',
              borderRadius: '8px',
              backgroundColor: '#f8f9fa',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              ':hover': { backgroundColor: '#e9ecef' }
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50' }}>{examSession.name}</h4>
                  <p style={{ margin: '0 0 0.5rem 0', color: '#6c757d' }}>
                     {new Date(examSession.exam_date).toLocaleDateString()} |  {examSession.class_name}
                  </p>
                </div>
                <Button 
                  onClick={() => {
                    setSelectedExamSession(examSession.id);
                    loadExamResults(examSession.id);
                  }}
                  variant="primary"
                >
                  View Results
                </Button>
              </div>
            </div>
          ))}
          {exams.length === 0 && (
            <p style={{ textAlign: 'center', color: '#7f8c8d', fontStyle: 'italic', padding: '2rem' }}>
              No exam sessions available
            </p>
          )}
        </div>
      </Card>
    );
  };

  const renderExams = () => (
    <Card title="My Exams">
      <Table
        headers={['Exam Name', 'Date', 'Semester', 'Total Marks', 'Status']}
        data={exams}
        renderRow={(exam) => {
          const examMarks = marks.filter(mark => mark.exam_id === exam.id);
          const hasMarks = examMarks.length > 0;
          
          return (
            <>
              <td style={{ padding: '1rem' }}>{exam.name}</td>
              <td style={{ padding: '1rem' }}>
                {new Date(exam.exam_date).toLocaleDateString()}
              </td>
              <td style={{ padding: '1rem' }}>{exam.semester}</td>
              <td style={{ padding: '1rem' }}>{exam.total_marks}</td>
              <td style={{ padding: '1rem' }}>
                <span style={{
                  padding: '0.25rem 0.5rem',
                  borderRadius: '4px',
                  fontSize: '0.8rem',
                  backgroundColor: hasMarks ? '#d4edda' : '#fff3cd',
                  color: hasMarks ? '#155724' : '#856404'
                }}>
                  {hasMarks ? 'Completed' : 'Pending'}
                </span>
              </td>
            </>
          );
        }}
      />
    </Card>
  );

  const renderAssignments = () => (
    <div>
      <Card title="My Assignments">
        <Table
          headers={['Title', 'Subject', 'Due Date', 'Status', 'Action']}
          data={assignments}
          renderRow={(assignment) => {
            const canSubmit = !assignment.submitted_at || assignment.submission_status === 'rejected';
            
            let status = 'Not Submitted';
            let statusColor = '#f8d7da';
            let textColor = '#721c24';
            
            if (assignment.submission_status === 'approved') {
              status = 'Approved';
              statusColor = '#d4edda';
              textColor = '#155724';
            } else if (assignment.submission_status === 'rejected') {
              status = 'Rejected';
              statusColor = '#f8d7da';
              textColor = '#721c24';
            } else if (assignment.submission_status === 'pending') {
              status = 'Pending Review';
              statusColor = '#fff3cd';
              textColor = '#856404';
            }
            
            return (
              <>
                <td style={{ padding: '1rem' }}>{assignment.title}</td>
                <td style={{ padding: '1rem' }}>{assignment.subject_name}</td>
                <td style={{ padding: '1rem' }}>
                  {new Date(assignment.due_date).toLocaleDateString()}
                </td>
                <td style={{ padding: '1rem' }}>
                  <span style={{
                    padding: '0.25rem 0.5rem',
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    backgroundColor: statusColor,
                    color: textColor
                  }}>
                    {status}
                  </span>
                </td>
                <td style={{ padding: '1rem' }}>
                  {canSubmit && (
                    <Button 
                      onClick={() => setSelectedAssignment(assignment)}
                      variant={assignment.submission_status === 'rejected' ? 'warning' : 'primary'}
                      style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    >
                      {assignment.submission_status === 'rejected' ? 'Resubmit' : 'Submit'}
                    </Button>
                  )}
                </td>
              </>
            );
          }}
        />
      </Card>

      {/* Assignment Submission Modal */}
      {selectedAssignment && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <Card title={`Submit: ${selectedAssignment.title}`} style={{ width: '500px', maxWidth: '90vw' }}>
            <form onSubmit={handleSubmitAssignment}>
              <Textarea
                label="Submission Text"
                name="submission_text"
                value={submissionForm.submission_text}
                onChange={handleSubmissionChange}
                placeholder="Enter your assignment submission text..."
                rows={6}
              />
              
              <FileUpload
                label="Upload File (Optional)"
                onChange={handleFileChange}
                accept=".pdf,.doc,.docx,.txt,.zip"
              />
              
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <Button 
                  type="button" 
                  onClick={() => {
                    setSelectedAssignment(null);
                    setSubmissionForm({ submission_text: '', file: null });
                  }}
                  variant="secondary"
                >
                  Cancel
                </Button>
                <Button type="submit" variant="success">
                  Submit Assignment
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );

  const renderAttendance = () => {
    if (selectedSubjectAttendance) {
      return (
        <div>
          <Card title={`Attendance Details: ${selectedSubjectAttendance}`}>
            <div style={{ marginBottom: '1rem' }}>
              <Button 
                onClick={() => {
                  setSelectedSubjectAttendance(null);
                  setAttendanceDetails([]);
                }}
                variant="secondary"
              >
                 Back to Attendance Summary
              </Button>
            </div>
            
            {attendanceDetails.length > 0 ? (
              <Table
                headers={['Date', 'Status']}
                data={attendanceDetails}
                renderRow={(record) => (
                  <>
                    <td style={{ padding: '1rem' }}>{new Date(record.date).toLocaleDateString()}</td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.8rem',
                        backgroundColor: record.status === 'present' ? '#d4edda' : '#f8d7da',
                        color: record.status === 'present' ? '#155724' : '#721c24'
                      }}>
                        {record.status === 'present' ? 'Present' : 'Absent'}
                      </span>
                    </td>
                  </>
                )}
              />
            ) : (
              <p style={{ textAlign: 'center', color: '#7f8c8d', padding: '2rem' }}>
                No attendance records found for this subject.
              </p>
            )}
          </Card>
        </div>
      );
    }

    return (
      <Card title="My Attendance">
        <Table
          headers={['Subject', 'Total Classes', 'Present', 'Attendance %', 'Actions']}
          data={attendance}
          renderRow={(att) => (
            <>
              <td style={{ padding: '1rem' }}>{att.subject_name}</td>
              <td style={{ padding: '1rem' }}>{att.total_classes}</td>
              <td style={{ padding: '1rem' }}>{att.present_classes}</td>
              <td style={{ padding: '1rem' }}>
                <span style={{
                  color: (att.attendance_percentage || 0) >= 75 ? '#27ae60' : 
                         (att.attendance_percentage || 0) >= 50 ? '#f39c12' : '#e74c3c',
                  fontWeight: 'bold'
                }}>
                  {att.attendance_percentage || 0}%
                </span>
              </td>
              <td style={{ padding: '1rem' }}>
                <Button 
                  onClick={() => handleViewAttendanceDetails(att.subject_id, att.subject_name)}
                  variant="primary"
                  style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                >
                  See Details
                </Button>
              </td>
            </>
          )}
        />
      </Card>
    );
  };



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
                onClick={() => handleMarkAsRead(announcement.id)}
                style={{
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #dee2e6',
                  backgroundColor: announcement.is_read ? 'white' : '#f0f4ff',
                  borderLeft: `4px solid ${announcement.is_read ? '#dee2e6' : '#9b59b6'}`,
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50', fontWeight: announcement.is_read ? 'normal' : 'bold' }}>
                    {announcement.title}
                  </h4>
                  {!announcement.is_read && (
                    <span style={{ fontSize: '0.7rem', backgroundColor: '#9b59b6', color: 'white', padding: '0.2rem 0.5rem', borderRadius: '10px', whiteSpace: 'nowrap' }}>New</span>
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
    { id: 'profile', label: 'Dashboard', component: renderProfile },
    { id: 'marks', label: 'My Exams', component: renderMyExams },
    { id: 'assignments', label: 'Assignments', component: renderAssignments },
    { id: 'attendance', label: 'Attendance', component: renderAttendance },
    { id: 'announcements', label: 'Announcements', component: renderAnnouncements }
  ];

  return (
    <Layout title="Student Dashboard">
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

export default StudentDashboard;