import React, { useState, useEffect } from 'react';
import { Layout, Card, Button, Input, Select, Table, Loading, Toast, Badge, StatCard } from '../components/UI';
import { adminAPI, notificationAPI } from '../utils/api';
import playNotificationSound from '../utils/notificationSound';

const AdminDashboard = () => {
  const [stats, setStats] = useState({});
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [pendingRegistrations, setPendingRegistrations] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [examSessions, setExamSessions] = useState([]);
  const [examSessionForm, setExamSessionForm] = useState({
    name: '', class_id: '', exam_date: '', subjects: []
  });
  const [toast, setToast] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationCountRef = React.useRef(0);

  // Form states
  const [courseForm, setCourseForm] = useState({ name: '', code: '', duration_years: 3 });
  const [classForm, setClassForm] = useState({ name: '', course_id: '', academic_year: '2024' });
  const [subjectForm, setSubjectForm] = useState({ name: '', code: '', credits: 3, class_id: '' });
  const [teacherForm, setTeacherForm] = useState({
    username: '', password: '', email: '', full_name: '', class_id: '', 
    phone: '', address: '', qualification: '', subject_ids: []
  });
  const [studentForm, setStudentForm] = useState({
    username: '', password: '', email: '', full_name: '', class_id: '', 
    roll_number: '', phone: '', address: '', parent_contact: ''
  });
  const [announcementForm, setAnnouncementForm] = useState({ title: '', content: '' });

  useEffect(() => {
    loadDashboardData();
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

        const announcementsRes = await adminAPI.getAnnouncements();
        setAnnouncements(announcementsRes.data);
      } catch (e) {}
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsRes, coursesRes, classesRes, subjectsRes, teachersRes, studentsRes, pendingRes, announcementsRes, examSessionsRes] = await Promise.all([
        adminAPI.getDashboardStats(),
        adminAPI.getCourses(),
        adminAPI.getClasses(),
        adminAPI.getSubjects(),
        adminAPI.getTeachers(),
        adminAPI.getStudents(),
        adminAPI.getPendingRegistrations(),
        adminAPI.getAnnouncements(),
        adminAPI.getExamSessions()
      ]);

      setStats(statsRes.data);
      setCourses(coursesRes.data);
      setClasses(classesRes.data);
      setSubjects(subjectsRes.data);
      setTeachers(teachersRes.data);
      setStudents(studentsRes.data);
      setPendingRegistrations(pendingRes.data);
      setAnnouncements(announcementsRes.data);
      setExamSessions(examSessionsRes.data);

      const notificationsRes = await notificationAPI.getNotifications();
      setNotifications(notificationsRes.data);
      notificationCountRef.current = notificationsRes.data.filter(n => !n.is_read).length;
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load dashboard data' });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (type, item) => {
    // Set form data based on type
    if (type === 'course') {
      setCourseForm({ name: item.name, code: item.code, duration_years: item.duration_years });
      setEditingItem({ type, id: item.id });
    } else if (type === 'class') {
      setClassForm({ name: item.name, course_id: item.course_id, academic_year: item.academic_year });
      setEditingItem({ type, id: item.id });
    } else if (type === 'subject') {
      setSubjectForm({ name: item.name, code: item.code, credits: item.credits, class_id: item.class_id || '' });
      setEditingItem({ type, id: item.id });
    } else if (type === 'teacher') {
      setTeacherForm({ 
        username: item.username, password: item.password, email: item.email, full_name: item.full_name, 
        class_id: item.class_id, phone: item.phone, address: item.address, qualification: item.qualification,
        subject_ids: item.subject_ids || []
      });
      setEditingItem({ type, id: item.id });
    } else if (type === 'student') {
      setStudentForm({ 
        username: item.username, password: item.password, email: item.email, full_name: item.full_name, 
        class_id: item.class_id, roll_number: item.roll_number, phone: item.phone, 
        address: item.address, parent_contact: item.parent_contact 
      });
      setEditingItem({ type, id: item.id });
    }
  };

  const handleDelete = async (type, id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    
    try {
      if (type === 'course') await adminAPI.deleteCourse(id);
      else if (type === 'class') await adminAPI.deleteClass(id);
      else if (type === 'subject') await adminAPI.deleteSubject(id);
      else if (type === 'teacher') await adminAPI.deleteTeacher(id);
      else if (type === 'student') await adminAPI.deleteStudent(id);
      
      setToast({ type: 'success', message: `${type} deleted successfully` });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: `Failed to delete ${type}` });
    }
  };
  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      if (editingItem?.type === 'course') {
        await adminAPI.updateCourse(editingItem.id, courseForm);
        setToast({ type: 'success', message: 'Course updated successfully' });
        setEditingItem(null);
      } else {
        await adminAPI.createCourse(courseForm);
        setToast({ type: 'success', message: 'Course created successfully' });
      }
      setCourseForm({ name: '', code: '', duration_years: 3 });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to save course' });
    }
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    try {
      if (editingItem?.type === 'class') {
        await adminAPI.updateClass(editingItem.id, classForm);
        setToast({ type: 'success', message: 'Class updated successfully' });
        setEditingItem(null);
      } else {
        await adminAPI.createClass(classForm);
        setToast({ type: 'success', message: 'Class created successfully' });
      }
      setClassForm({ name: '', course_id: '', academic_year: '2024' });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to save class' });
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    try {
      if (editingItem?.type === 'subject') {
        await adminAPI.updateSubject(editingItem.id, subjectForm);
        setToast({ type: 'success', message: 'Subject updated successfully' });
        setEditingItem(null);
      } else {
        await adminAPI.createSubject(subjectForm);
        setToast({ type: 'success', message: 'Subject created successfully' });
      }
      setSubjectForm({ name: '', code: '', credits: 3, class_id: '' });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to save subject' });
    }
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    try {
      if (editingItem?.type === 'teacher') {
        await adminAPI.updateTeacher(editingItem.id, teacherForm);
        setToast({ type: 'success', message: 'Teacher updated successfully' });
        setEditingItem(null);
      } else {
        await adminAPI.createTeacher(teacherForm);
        setToast({ type: 'success', message: 'Teacher created successfully' });
      }
      setTeacherForm({
        username: '', password: '', email: '', full_name: '', class_id: '', 
        phone: '', address: '', qualification: '', subject_ids: []
      });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to save teacher' });
    }
  };

  const handleApproveUser = async (userId) => {
    try {
      await adminAPI.approveUser(userId);
      setToast({ type: 'success', message: 'User approved successfully' });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to approve user' });
    }
  };

  const handleRejectUser = async (userId) => {
    if (!window.confirm('Are you sure you want to reject this registration?')) return;
    
    try {
      await adminAPI.rejectUser(userId);
      setToast({ type: 'success', message: 'User registration rejected' });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to reject user' });
    }
  };

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.createAnnouncement(announcementForm);
      setToast({ type: 'success', message: 'Announcement created successfully' });
      setAnnouncementForm({ title: '', content: '' });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to create announcement' });
    }
  };

  const handleCreateExamSession = async (e) => {
    e.preventDefault();
    try {
      const selectedClass = classes.find(c => c.id === examSessionForm.class_id);
      const classSubjects = subjects.filter(s => 
        s.class_names && s.class_names.includes(selectedClass?.name)
      );
      
      const sessionData = {
        name: examSessionForm.name,
        class_id: examSessionForm.class_id,
        exam_date: examSessionForm.exam_date,
        subjects: examSessionForm.subjects
      };
      
      await adminAPI.createExamSession(sessionData);
      setToast({ type: 'success', message: 'Exam session created successfully' });
      setExamSessionForm({ name: '', class_id: '', exam_date: '', subjects: [] });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to create exam session' });
    }
  };

  const handleDeleteExamSession = async (id) => {
    if (!window.confirm('Are you sure you want to delete this exam session?')) return;
    
    try {
      await adminAPI.deleteExamSession(id);
      setToast({ type: 'success', message: 'Exam session deleted successfully' });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to delete exam session' });
    }
  };

  const renderExamSessions = () => {
    const selectedClass = classes.find(c => c.id == examSessionForm.class_id);
    const classSubjects = subjects.filter(s => {
      if (!s.class_names || !selectedClass) return false;
      const subjectClasses = s.class_names.split(',').map(name => name.trim());
      return subjectClasses.includes(selectedClass.name);
    });

    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
        <Card title="Create Exam Session">
          <form onSubmit={handleCreateExamSession}>
            <Input
              label="Exam Name"
              value={examSessionForm.name}
              onChange={(e) => setExamSessionForm({...examSessionForm, name: e.target.value})}
              required
            />
            <Select
              label="Class"
              value={examSessionForm.class_id}
              onChange={(e) => setExamSessionForm({...examSessionForm, class_id: e.target.value, subjects: []})}
              options={classes.map(c => ({ value: c.id, label: c.name }))}
              required
            />
            <Input
              label="Exam Date"
              type="date"
              value={examSessionForm.exam_date}
              onChange={(e) => setExamSessionForm({...examSessionForm, exam_date: e.target.value})}
              required
            />
            
            {examSessionForm.class_id && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', color: '#2c3e50' }}>
                  Subject Marks Configuration
                </label>
                <div style={{ border: '1px solid #ddd', borderRadius: '4px', padding: '1rem', maxHeight: '200px', overflowY: 'auto' }}>
                  {classSubjects.map((subject) => {
                    const subjectConfig = examSessionForm.subjects.find(s => s.subject_id === subject.id);
                    
                    return (
                      <div key={subject.id} style={{ marginBottom: '1rem', padding: '0.5rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
                        <h5 style={{ margin: '0 0 0.5rem 0' }}>{subject.name}</h5>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                          <Input
                            label="Max Marks"
                            type="number"
                            value={subjectConfig?.max_marks || ''}
                            onChange={(e) => {
                              const newSubjects = [...examSessionForm.subjects.filter(s => s.subject_id !== subject.id)];
                              newSubjects.push({
                                subject_id: subject.id,
                                max_marks: parseInt(e.target.value) || 0,
                                pass_marks: subjectConfig?.pass_marks || 40
                              });
                              setExamSessionForm({...examSessionForm, subjects: newSubjects});
                            }}
                            min="1"
                            placeholder="Enter max marks"
                            required
                          />
                          <Input
                            label="Pass Marks"
                            type="number"
                            value={subjectConfig?.pass_marks || ''}
                            onChange={(e) => {
                              const newSubjects = [...examSessionForm.subjects.filter(s => s.subject_id !== subject.id)];
                              newSubjects.push({
                                subject_id: subject.id,
                                max_marks: subjectConfig?.max_marks || 100,
                                pass_marks: parseInt(e.target.value) || 0
                              });
                              setExamSessionForm({...examSessionForm, subjects: newSubjects});
                            }}
                            min="1"
                            max={subjectConfig?.max_marks || 100}
                            placeholder="Enter pass marks"
                            required
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            <Button type="submit">Create Exam Session</Button>
          </form>
        </Card>
        
        <Card title="All Exam Sessions">
          <Table
            headers={['Name', 'Class', 'Date', 'Semester', 'Actions']}
            data={examSessions}
            renderRow={(session) => (
              <>
                <td style={{ padding: '1rem' }}>{session.name}</td>
                <td style={{ padding: '1rem' }}>{session.class_name}</td>
                <td style={{ padding: '1rem' }}>{new Date(session.exam_date).toLocaleDateString()}</td>
                <td style={{ padding: '1rem' }}>{session.semester}</td>
                <td style={{ padding: '1rem' }}>
                  <Button 
                    onClick={() => handleDeleteExamSession(session.id)}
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
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    try {
      if (editingItem?.type === 'student') {
        await adminAPI.updateStudent(editingItem.id, studentForm);
        setToast({ type: 'success', message: 'Student updated successfully' });
        setEditingItem(null);
      } else {
        await adminAPI.createStudent(studentForm);
        setToast({ type: 'success', message: 'Student created successfully' });
      }
      setStudentForm({
        username: '', password: '', email: '', full_name: '', class_id: '', 
        roll_number: '', phone: '', address: '', parent_contact: ''
      });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to save student' });
    }
  };

  if (loading) return <Layout title="Admin Dashboard"><Loading /></Layout>;

  const renderDashboard = () => {
    const currentDate = new Date();
    const currentMonth = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
    
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
        {/* Left Column - Main Content */}
        <div>
          {/* Welcome Section */}
          <Card style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
            color: 'white', 
            marginBottom: '2rem' 
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '2rem' }}>Welcome Back, Admin! </h2>
                <p style={{ margin: '0.5rem 0 0 0', opacity: 0.9 }}>
                  {currentDate.toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </p>
              </div>
              <div style={{ fontSize: '4rem', opacity: 0.3 }}></div>
            </div>
          </Card>

          {/* Statistics Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #3498db, #2980b9)', color: 'white' }}>
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2.5rem', margin: '0 0 0.5rem 0' }}>{stats.courses}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Total Courses</p>
            </Card>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #27ae60, #229954)', color: 'white' }}>
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2.5rem', margin: '0 0 0.5rem 0' }}>{stats.classes}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Active Classes</p>
            </Card>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #e67e22, #d35400)', color: 'white' }}>
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2.5rem', margin: '0 0 0.5rem 0' }}>{stats.teachers}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Teachers</p>
            </Card>
            <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #9b59b6, #8e44ad)', color: 'white' }}>
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}></div>
              <h3 style={{ color: 'white', fontSize: '2.5rem', margin: '0 0 0.5rem 0' }}>{stats.students}</h3>
              <p style={{ margin: 0, opacity: 0.9 }}>Students</p>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card title=" Recent Activity" style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
              <div style={{ padding: '1rem', backgroundColor: '#e8f5e8', borderRadius: '8px', borderLeft: '4px solid #27ae60' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', color: '#27ae60' }}> New Registrations</h4>
                <p style={{ margin: 0, color: '#2c3e50' }}>{pendingRegistrations.length} pending approvals</p>
              </div>
              <div style={{ padding: '1rem', backgroundColor: '#e8f4fd', borderRadius: '8px', borderLeft: '4px solid #3498db' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', color: '#3498db' }}> Announcements</h4>
                <p style={{ margin: 0, color: '#2c3e50' }}>{announcements.length} total announcements</p>
              </div>
              <div style={{ padding: '1rem', backgroundColor: '#fef9e7', borderRadius: '8px', borderLeft: '4px solid #f39c12' }}>
                <h4 style={{ margin: '0 0 0.5rem 0', color: '#f39c12' }}> System Status</h4>
                <p style={{ margin: 0, color: '#2c3e50' }}>All systems operational</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column - Sidebar */}
        <div>
          {/* Mini Calendar */}
          <Card title=" Calendar" style={{ marginBottom: '2rem' }}>
            <div style={{ textAlign: 'center' }}>
              <h3 style={{ color: '#3498db', margin: '0 0 1rem 0' }}>{currentMonth}</h3>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(7, 1fr)', 
                gap: '0.25rem',
                fontSize: '0.8rem'
              }}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(day => (
                  <div key={day} style={{ 
                    padding: '0.5rem', 
                    fontWeight: 'bold', 
                    color: '#7f8c8d' 
                  }}>{day}</div>
                ))}
                {Array.from({ length: 31 }, (_, i) => (
                  <div key={i + 1} style={{
                    padding: '0.5rem',
                    borderRadius: '4px',
                    backgroundColor: i + 1 === currentDate.getDate() ? '#3498db' : 'transparent',
                    color: i + 1 === currentDate.getDate() ? 'white' : '#2c3e50',
                    cursor: 'pointer'
                  }}>
                    {i + 1}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Recent Announcements */}
          <Card title=" Recent Announcements" style={{ marginBottom: '2rem' }}>
            {announcements.slice(0, 3).map((announcement) => (
              <div key={announcement.id} style={{
                padding: '0.75rem',
                marginBottom: '0.75rem',
                backgroundColor: '#f8f9fa',
                borderRadius: '6px',
                borderLeft: '3px solid #3498db'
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
                onClick={() => setActiveTab('announcements')}
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
              >
                 Create Announcement
              </Button>
              <Button 
                onClick={() => setActiveTab('students')}
                variant="warning"
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
              >
                 Review Registrations ({pendingRegistrations.filter(u => u.role === 'student').length})
              </Button>
              <Button 
                onClick={() => setActiveTab('teachers')}
                variant="success"
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
              >
                 Manage Teachers
              </Button>
              <Button 
                onClick={() => setActiveTab('students')}
                variant="secondary"
                style={{ justifyContent: 'flex-start', padding: '0.75rem' }}
              >
                 Manage Students
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const renderCourses = () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
      <Card title="Add New Course">
        <form onSubmit={handleCreateCourse}>
          <Input
            label="Course Name"
            value={courseForm.name}
            onChange={(e) => setCourseForm({...courseForm, name: e.target.value})}
            required
          />
          <Input
            label="Course Code"
            value={courseForm.code}
            onChange={(e) => setCourseForm({...courseForm, code: e.target.value})}
            required
          />
          <Input
            label="Duration (Years)"
            type="number"
            value={courseForm.duration_years}
            onChange={(e) => setCourseForm({...courseForm, duration_years: parseInt(e.target.value)})}
            required
          />
          <div style={{ display: 'flex', gap: '1rem' }}>
            <Button type="submit">{editingItem?.type === 'course' ? 'Update' : 'Create'} Course</Button>
            {editingItem?.type === 'course' && (
              <Button 
                type="button" 
                onClick={() => {
                  setEditingItem(null);
                  setCourseForm({ name: '', code: '', duration_years: 3 });
                }}
                variant="secondary"
              >
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Card>
      
      <Card title="All Courses">
        <Table
          headers={['Name', 'Code', 'Duration', 'Actions']}
          data={courses}
          renderRow={(course) => (
            <>
              <td style={{ padding: '1rem' }}>{course.name}</td>
              <td style={{ padding: '1rem' }}>{course.code}</td>
              <td style={{ padding: '1rem' }}>{course.duration_years} years</td>
              <td style={{ padding: '1rem' }}>
                <Button 
                  onClick={() => handleEdit('course', course)}
                  variant="warning"
                  style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                >
                  Edit
                </Button>
                <Button 
                  onClick={() => handleDelete('course', course.id)}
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

  const renderClasses = () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
      <Card title="Add New Class">
        <form onSubmit={handleCreateClass}>
          <Input
            label="Class Name"
            value={classForm.name}
            onChange={(e) => setClassForm({...classForm, name: e.target.value})}
            required
          />
          <Select
            label="Course"
            value={classForm.course_id}
            onChange={(e) => setClassForm({...classForm, course_id: e.target.value})}
            options={courses.map(c => ({ value: c.id, label: c.name }))}
            required
          />
          <Input
            label="Academic Year"
            value={classForm.academic_year}
            onChange={(e) => setClassForm({...classForm, academic_year: e.target.value})}
            required
          />
          <Button type="submit">{editingItem?.type === 'class' ? 'Update' : 'Create'} Class</Button>
        </form>
      </Card>
      
      <Card title="All Classes">
        <Table
          headers={['Name', 'Course', 'Academic Year', 'Actions']}
          data={classes}
          renderRow={(cls) => (
            <>
              <td style={{ padding: '1rem' }}>{cls.name}</td>
              <td style={{ padding: '1rem' }}>{cls.course_name}</td>
              <td style={{ padding: '1rem' }}>{cls.academic_year}</td>
              <td style={{ padding: '1rem' }}>
                <Button 
                  onClick={() => handleEdit('class', cls)}
                  variant="warning"
                  style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                >
                  Edit
                </Button>
                <Button 
                  onClick={() => handleDelete('class', cls.id)}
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

  const renderSubjects = () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
      <Card title="Add New Subject">
        <form onSubmit={handleCreateSubject}>
          <Input
            label="Subject Name"
            value={subjectForm.name}
            onChange={(e) => setSubjectForm({...subjectForm, name: e.target.value})}
            required
          />
          <Input
            label="Subject Code"
            value={subjectForm.code}
            onChange={(e) => setSubjectForm({...subjectForm, code: e.target.value})}
            required
          />
          <Input
            label="Credits"
            type="number"
            value={subjectForm.credits}
            onChange={(e) => setSubjectForm({...subjectForm, credits: parseInt(e.target.value)})}
            required
          />
          <Select
            label="Assign to Class"
            value={subjectForm.class_id}
            onChange={(e) => setSubjectForm({...subjectForm, class_id: e.target.value})}
            options={classes.map(c => ({ value: c.id, label: c.name }))}
            required
          />
          <Button type="submit">{editingItem?.type === 'subject' ? 'Update' : 'Create'} Subject</Button>
        </form>
      </Card>
      
      <Card title="All Subjects">
        <Table
          headers={['Name', 'Code', 'Credits', 'Classes', 'Actions']}
          data={subjects}
          renderRow={(subject) => (
            <>
              <td style={{ padding: '1rem' }}>{subject.name}</td>
              <td style={{ padding: '1rem' }}>{subject.code}</td>
              <td style={{ padding: '1rem' }}>{subject.credits}</td>
              <td style={{ padding: '1rem' }}>{subject.class_names || 'Not Assigned'}</td>
              <td style={{ padding: '1rem' }}>
                <Button 
                  onClick={() => handleEdit('subject', subject)}
                  variant="warning"
                  style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                >
                  Edit
                </Button>
                <Button 
                  onClick={() => handleDelete('subject', subject.id)}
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

  const renderTeachers = () => {
    // Show pending teacher registrations if there are any, otherwise show regular teachers
    const pendingTeachers = pendingRegistrations.filter(user => user.role === 'teacher');
    
    if (pendingTeachers.length > 0) {
      return (
        <div>
          <Card title={`Pending Teacher Registrations (${pendingTeachers.length})`} style={{ marginBottom: '2rem' }}>
            <Table
              headers={['Name', 'Username', 'Email', 'Qualification', 'Phone', 'Actions']}
              data={pendingTeachers}
              renderRow={(user) => (
                <>
                  <td style={{ padding: '1rem' }}>{user.full_name}</td>
                  <td style={{ padding: '1rem' }}>{user.username}</td>
                  <td style={{ padding: '1rem' }}>{user.email}</td>
                  <td style={{ padding: '1rem' }}>{user.additional_info || 'N/A'}</td>
                  <td style={{ padding: '1rem' }}>{user.phone || 'N/A'}</td>
                  <td style={{ padding: '1rem' }}>
                    <Button 
                      onClick={() => handleApproveUser(user.id)}
                      variant="success"
                      style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    >
                      Approve
                    </Button>
                    <Button 
                      onClick={() => handleRejectUser(user.id)}
                      variant="danger"
                      style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    >
                      Reject
                    </Button>
                  </td>
                </>
              )}
            />
          </Card>
          
          {/* Show existing teachers below pending registrations */}
          <Card title="Existing Teachers">
            <Table
              headers={['Name', 'Username', 'Email', 'Class', 'Subjects', 'Qualification', 'Actions']}
              data={teachers}
              renderRow={(teacher) => (
                <>
                  <td style={{ padding: '1rem' }}>{teacher.full_name}</td>
                  <td style={{ padding: '1rem' }}>{teacher.username}</td>
                  <td style={{ padding: '1rem' }}>{teacher.email}</td>
                  <td style={{ padding: '1rem' }}>{teacher.class_name || 'Not Assigned'}</td>
                  <td style={{ padding: '1rem' }}>{teacher.subject_names || 'No Subjects'}</td>
                  <td style={{ padding: '1rem' }}>{teacher.qualification}</td>
                  <td style={{ padding: '1rem' }}>
                    <Button 
                      onClick={() => handleEdit('teacher', teacher)}
                      variant="warning"
                      style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    >
                      Edit
                    </Button>
                    <Button 
                      onClick={() => handleDelete('teacher', teacher.id)}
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
    }
    
    // Regular teachers view when no pending registrations
    return (
      <div style={{ display: 'grid', gridTemplateColumns: editingItem?.type === 'teacher' ? '1fr 2fr' : '1fr', gap: '2rem' }}>
        {editingItem?.type === 'teacher' && (
          <Card title="Edit Teacher">
            <form onSubmit={handleCreateTeacher}>
              <Input
                label="Username"
                value={teacherForm.username}
                onChange={(e) => setTeacherForm({...teacherForm, username: e.target.value})}
                required
              />
              <Input
                label="Password"
                type="password"
                value={teacherForm.password}
                onChange={(e) => setTeacherForm({...teacherForm, password: e.target.value})}
                placeholder="Leave blank to keep current password"
              />
              <Input
                label="Full Name"
                value={teacherForm.full_name}
                onChange={(e) => setTeacherForm({...teacherForm, full_name: e.target.value})}
                required
              />
              <Input
                label="Email"
                type="email"
                value={teacherForm.email}
                onChange={(e) => setTeacherForm({...teacherForm, email: e.target.value})}
                required
              />
              <Select
                label="Assign to Class"
                value={teacherForm.class_id}
                onChange={(e) => setTeacherForm({
                  ...teacherForm, 
                  class_id: e.target.value,
                  subject_ids: []
                })}
                options={classes.map(c => ({ value: c.id, label: c.name }))}
              />
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '0.5rem', 
                  fontWeight: '500',
                  color: '#2c3e50'
                }}>
                  Assign Subjects
                </label>
                <div style={{ 
                  border: '1px solid #ddd', 
                  borderRadius: '4px', 
                  padding: '0.5rem',
                  maxHeight: '150px',
                  overflowY: 'auto'
                }}>
                  {teacherForm.class_id ? (
                    subjects
                      .filter(subject => {
                        const classSubjects = subject.class_names ? subject.class_names.split(',') : [];
                        const selectedClass = classes.find(c => c.id == teacherForm.class_id);
                        return selectedClass && classSubjects.includes(selectedClass.name);
                      })
                      .map(subject => {
                        // Check if subject is already assigned to another teacher
                        const isAssignedToOther = teachers.some(teacher => 
                          teacher.id !== editingItem?.id && 
                          teacher.subject_ids && 
                          teacher.subject_ids.includes(subject.id) &&
                          teacher.class_id == teacherForm.class_id
                        );
                        
                        const assignedTeacher = teachers.find(teacher => 
                          teacher.id !== editingItem?.id && 
                          teacher.subject_ids && 
                          teacher.subject_ids.includes(subject.id) &&
                          teacher.class_id == teacherForm.class_id
                        );
                        
                        return (
                          <label key={subject.id} style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            padding: '0.25rem',
                            cursor: isAssignedToOther ? 'not-allowed' : 'pointer',
                            opacity: isAssignedToOther ? 0.6 : 1
                          }}>
                            <input
                              type="checkbox"
                              checked={teacherForm.subject_ids.includes(subject.id)}
                              disabled={isAssignedToOther}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setTeacherForm({
                                    ...teacherForm, 
                                    subject_ids: [...teacherForm.subject_ids, subject.id]
                                  });
                                } else {
                                  setTeacherForm({
                                    ...teacherForm, 
                                    subject_ids: teacherForm.subject_ids.filter(id => id !== subject.id)
                                  });
                                }
                              }}
                              style={{ marginRight: '0.5rem' }}
                            />
                            <span>
                              {subject.name} ({subject.code})
                              {isAssignedToOther && (
                                <small style={{ color: '#e74c3c', marginLeft: '0.5rem' }}>
                                  - Assigned to {assignedTeacher?.full_name}
                                </small>
                              )}
                            </span>
                          </label>
                        );
                      })
                  ) : (
                    <p style={{ color: '#666', fontStyle: 'italic', margin: '0.5rem' }}>
                      Please select a class first to see available subjects
                    </p>
                  )}
                </div>
              </div>
              <Input
                label="Phone"
                value={teacherForm.phone}
                onChange={(e) => setTeacherForm({...teacherForm, phone: e.target.value})}
              />
              <Input
                label="Qualification"
                value={teacherForm.qualification}
                onChange={(e) => setTeacherForm({...teacherForm, qualification: e.target.value})}
              />
              <div style={{ display: 'flex', gap: '1rem' }}>
                <Button type="submit">Update Teacher</Button>
                <Button 
                  type="button" 
                  onClick={() => {
                    setEditingItem(null);
                    setTeacherForm({
                      username: '', password: '', email: '', full_name: '', class_id: '', 
                      phone: '', address: '', qualification: '', subject_ids: []
                    });
                  }}
                  variant="secondary"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}
        
        <Card title="All Teachers">
          <Table
            headers={['Name', 'Username', 'Email', 'Class', 'Subjects', 'Qualification', 'Actions']}
            data={teachers}
            renderRow={(teacher) => (
              <>
                <td style={{ padding: '1rem' }}>{teacher.full_name}</td>
                <td style={{ padding: '1rem' }}>{teacher.username}</td>
                <td style={{ padding: '1rem' }}>{teacher.email}</td>
                <td style={{ padding: '1rem' }}>{teacher.class_name || 'Not Assigned'}</td>
                <td style={{ padding: '1rem' }}>{teacher.subject_names || 'No Subjects'}</td>
                <td style={{ padding: '1rem' }}>{teacher.qualification}</td>
                <td style={{ padding: '1rem' }}>
                  <Button 
                    onClick={() => handleEdit('teacher', teacher)}
                    variant="warning"
                    style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                  >
                    Edit
                  </Button>
                  <Button 
                    onClick={() => handleDelete('teacher', teacher.id)}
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
  };

  const renderStudents = () => {
    // Show pending registrations if there are any, otherwise show regular students
    if (pendingRegistrations.length > 0) {
      return (
        <div>
          <Card title={`Pending Student Registrations (${pendingRegistrations.length})`} style={{ marginBottom: '2rem' }}>
            <Table
              headers={['Name', 'Username', 'Email', 'Course & Class', 'Roll Number', 'Phone', 'Actions']}
              data={pendingRegistrations.filter(user => user.role === 'student')}
              renderRow={(user) => (
                <>
                  <td style={{ padding: '1rem' }}>{user.full_name}</td>
                  <td style={{ padding: '1rem' }}>{user.username}</td>
                  <td style={{ padding: '1rem' }}>{user.email}</td>
                  <td style={{ padding: '1rem' }}>
                    {user.course_name && user.class_name 
                      ? `${user.course_name} - ${user.class_name}` 
                      : 'N/A'}
                  </td>
                  <td style={{ padding: '1rem' }}>{user.additional_info || 'N/A'}</td>
                  <td style={{ padding: '1rem' }}>{user.phone || 'N/A'}</td>
                  <td style={{ padding: '1rem' }}>
                    <Button 
                      onClick={() => handleApproveUser(user.id)}
                      variant="success"
                      style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    >
                      Approve
                    </Button>
                    <Button 
                      onClick={() => handleRejectUser(user.id)}
                      variant="danger"
                      style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    >
                      Reject
                    </Button>
                  </td>
                </>
              )}
            />
          </Card>
          
          {/* Show existing students below pending registrations */}
          <Card title="Existing Students">
            <Table
              headers={['Name', 'Roll Number', 'Email', 'Class', 'Phone', 'Actions']}
              data={students}
              renderRow={(student) => (
                <>
                  <td style={{ padding: '1rem' }}>{student.full_name}</td>
                  <td style={{ padding: '1rem' }}>{student.roll_number}</td>
                  <td style={{ padding: '1rem' }}>{student.email}</td>
                  <td style={{ padding: '1rem' }}>{student.class_name || 'Not Assigned'}</td>
                  <td style={{ padding: '1rem' }}>{student.phone}</td>
                  <td style={{ padding: '1rem' }}>
                    <Button 
                      onClick={() => handleEdit('student', student)}
                      variant="warning"
                      style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                    >
                      Edit
                    </Button>
                    <Button 
                      onClick={() => handleDelete('student', student.id)}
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
    }
    
    // Regular students view when no pending registrations
    return (
      <div style={{ display: 'grid', gridTemplateColumns: editingItem?.type === 'student' ? '1fr 2fr' : '1fr', gap: '2rem' }}>
        {editingItem?.type === 'student' && (
          <Card title="Edit Student">
            <form onSubmit={handleCreateStudent}>
              <Input
                label="Username"
                value={studentForm.username}
                onChange={(e) => setStudentForm({...studentForm, username: e.target.value})}
                required
              />
              <Input
                label="Password"
                type="password"
                value={studentForm.password}
                onChange={(e) => setStudentForm({...studentForm, password: e.target.value})}
                placeholder="Leave blank to keep current password"
              />
              <Input
                label="Full Name"
                value={studentForm.full_name}
                onChange={(e) => setStudentForm({...studentForm, full_name: e.target.value})}
                required
              />
              <Input
                label="Email"
                type="email"
                value={studentForm.email}
                onChange={(e) => setStudentForm({...studentForm, email: e.target.value})}
                required
              />
              <Select
                label="Assign to Class"
                value={studentForm.class_id}
                onChange={(e) => setStudentForm({...studentForm, class_id: e.target.value})}
                options={classes.map(c => ({ value: c.id, label: c.name }))}
                required
              />
              <Input
                label="Roll Number"
                value={studentForm.roll_number}
                onChange={(e) => setStudentForm({...studentForm, roll_number: e.target.value})}
                required
              />
              <Input
                label="Phone"
                value={studentForm.phone}
                onChange={(e) => setStudentForm({...studentForm, phone: e.target.value})}
              />
              <Input
                label="Parent Contact"
                value={studentForm.parent_contact}
                onChange={(e) => setStudentForm({...studentForm, parent_contact: e.target.value})}
              />
              <div style={{ display: 'flex', gap: '1rem' }}>
                <Button type="submit">Update Student</Button>
                <Button 
                  type="button" 
                  onClick={() => {
                    setEditingItem(null);
                    setStudentForm({
                      username: '', password: '', email: '', full_name: '', class_id: '', 
                      roll_number: '', phone: '', address: '', parent_contact: ''
                    });
                  }}
                  variant="secondary"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}
        
        <Card title="All Students">
          <Table
            headers={['Name', 'Roll Number', 'Email', 'Class', 'Phone', 'Actions']}
            data={students}
            renderRow={(student) => (
              <>
                <td style={{ padding: '1rem' }}>{student.full_name}</td>
                <td style={{ padding: '1rem' }}>{student.roll_number}</td>
                <td style={{ padding: '1rem' }}>{student.email}</td>
                <td style={{ padding: '1rem' }}>{student.class_name || 'Not Assigned'}</td>
                <td style={{ padding: '1rem' }}>{student.phone}</td>
                <td style={{ padding: '1rem' }}>
                  <Button 
                    onClick={() => handleEdit('student', student)}
                    variant="warning"
                    style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                  >
                    Edit
                  </Button>
                  <Button 
                    onClick={() => handleDelete('student', student.id)}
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
  };

  const renderPendingRegistrations = () => (
    <Card title="Pending Registrations">
      {pendingRegistrations.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#7f8c8d', padding: '2rem' }}>
          No pending registrations
        </p>
      ) : (
        <Table
          headers={['Name', 'Username', 'Email', 'Role', 'Course & Class', 'Additional Info', 'Phone', 'Actions']}
          data={pendingRegistrations}
          renderRow={(user) => (
            <>
              <td style={{ padding: '1rem' }}>{user.full_name}</td>
              <td style={{ padding: '1rem' }}>{user.username}</td>
              <td style={{ padding: '1rem' }}>{user.email}</td>
              <td style={{ padding: '1rem' }}>
                <span style={{
                  padding: '0.25rem 0.5rem',
                  borderRadius: '4px',
                  fontSize: '0.8rem',
                  backgroundColor: user.role === 'teacher' ? '#e67e22' : '#9b59b6',
                  color: 'white'
                }}>
                  {user.role.toUpperCase()}
                </span>
              </td>
              <td style={{ padding: '1rem' }}>
                {user.role === 'student' && user.course_name && user.class_name 
                  ? `${user.course_name} - ${user.class_name}` 
                  : 'N/A'}
              </td>
              <td style={{ padding: '1rem' }}>
                {user.role === 'teacher' ? user.additional_info : `Roll: ${user.additional_info}`}
              </td>
              <td style={{ padding: '1rem' }}>{user.phone || 'N/A'}</td>
              <td style={{ padding: '1rem' }}>
                <Button 
                  onClick={() => handleApproveUser(user.id)}
                  variant="success"
                  style={{ marginRight: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                >
                  Approve
                </Button>
                <Button 
                  onClick={() => handleRejectUser(user.id)}
                  variant="danger"
                  style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                >
                  Reject
                </Button>
              </td>
            </>
          )}
        />
      )}
    </Card>
  );

  const handleMarkAnnouncementRead = async (id) => {
    try {
      await adminAPI.markAnnouncementRead(id);
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark announcement as read' });
    }
  };

  const handleMarkAllAnnouncementsRead = async () => {
    try {
      await Promise.all(
        announcements.filter(a => !a.is_read).map(a => adminAPI.markAnnouncementRead(a.id))
      );
      setToast({ type: 'success', message: 'All announcements marked as read' });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark all as read' });
    }
  };

  const handleMarkNotificationRead = async (notificationId) => {
    try {
      await notificationAPI.markNotificationRead(notificationId);
      setShowNotifications(false);
      const res = await notificationAPI.getNotifications();
      setNotifications(res.data);
      notificationCountRef.current = res.data.filter(n => !n.is_read).length;
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to mark notification as read' });
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    try {
      await notificationAPI.deleteNotification(notificationId);
      const res = await notificationAPI.getNotifications();
      setNotifications(res.data);
      notificationCountRef.current = res.data.filter(n => !n.is_read).length;
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to delete notification' });
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    if (!window.confirm('Are you sure you want to delete this announcement?')) return;
    
    try {
      await adminAPI.deleteAnnouncement(id);
      setToast({ type: 'success', message: 'Announcement deleted successfully' });
      loadDashboardData();
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to delete announcement' });
    }
  };

  const renderAnnouncements = () => (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
      <Card title="Create Announcement">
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
              placeholder="Enter announcement content..."
              rows={6}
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
          <Button type="submit">Create Announcement</Button>
        </form>
      </Card>
      
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, color: '#2c3e50' }}>All Announcements</h3>
          {announcements.some(a => !a.is_read) && (
            <Button onClick={handleMarkAllAnnouncementsRead} variant="secondary">
              Mark All as Read
            </Button>
          )}
        </div>
        <Card>
          {announcements.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#7f8c8d', padding: '2rem' }}>
              No announcements yet
            </p>
          ) : (
            <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
              {announcements.map((announcement) => (
                <div
                  key={announcement.id}
                  onClick={() => handleMarkAnnouncementRead(announcement.id)}
                  style={{
                    border: '1px solid #dee2e6',
                    borderRadius: '8px',
                    padding: '1rem',
                    marginBottom: '1rem',
                    backgroundColor: announcement.is_read ? '#f8f9fa' : '#fff8e8',
                    borderLeft: `4px solid ${announcement.is_read ? '#dee2e6' : '#f39c12'}`,
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <h4 style={{ margin: 0, color: '#2c3e50', fontWeight: announcement.is_read ? 'normal' : 'bold' }}>
                      {announcement.title}
                    </h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {!announcement.is_read && (
                        <span style={{ fontSize: '0.7rem', backgroundColor: '#f39c12', color: 'white', padding: '0.2rem 0.5rem', borderRadius: '10px', whiteSpace: 'nowrap' }}>New</span>
                      )}
                      <Button 
                        onClick={(e) => { e.stopPropagation(); handleDeleteAnnouncement(announcement.id); }}
                        variant="danger"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                  <p style={{ margin: '0.5rem 0', color: '#495057' }}>{announcement.content}</p>
                  <div style={{ fontSize: '0.85rem', color: '#6c757d' }}>
                    <span>By: <strong>{announcement.created_by_name}</strong> ({announcement.created_by_role})</span>
                    <span style={{ marginLeft: '1rem' }}>
                      {new Date(announcement.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', component: renderDashboard },
    { id: 'announcements', label: 'Announcements', component: renderAnnouncements },
    { id: 'exam-sessions', label: 'Exam Sessions', component: renderExamSessions },
    { id: 'courses', label: 'Courses', component: renderCourses },
    { id: 'classes', label: 'Classes', component: renderClasses },
    { id: 'subjects', label: 'Subjects', component: renderSubjects },
    { id: 'teachers', label: pendingRegistrations.filter(u => u.role === 'teacher').length > 0 ? `Teachers (${pendingRegistrations.filter(u => u.role === 'teacher').length} pending)` : 'Teachers', component: renderTeachers },
    { id: 'students', label: pendingRegistrations.length > 0 ? `Students (${pendingRegistrations.filter(u => u.role === 'student').length} pending)` : 'Students', component: renderStudents }
  ];

  const unreadNotificationCount = notifications.filter(n => !n.is_read).length;

  return (
    <Layout title="Admin Dashboard">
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
                  >x</button>
                </div>
              </div>
              {notifications.length === 0 ? (
                <div style={{ padding: '1rem', textAlign: 'center', color: '#7f8c8d' }}>No notifications</div>
              ) : (
                notifications.map((notification) => (
                  <div key={notification.id} style={{
                    padding: '1rem',
                    borderBottom: '1px solid #eee',
                    backgroundColor: notification.is_read ? 'white' : '#f8f9fa',
                    position: 'relative'
                  }}>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteNotification(notification.id); }}
                      style={{
                        position: 'absolute', top: '0.5rem', right: '0.5rem',
                        background: 'none', border: 'none', fontSize: '1.2rem',
                        cursor: 'pointer', color: '#6c757d', padding: '0.25rem'
                      }}
                      title="Delete notification"
                    >x</button>
                    <div
                      onClick={() => handleMarkNotificationRead(notification.id)}
                      style={{ cursor: 'pointer', paddingRight: '2rem' }}
                    >
                      <h5 style={{ margin: '0 0 0.5rem 0', fontWeight: notification.is_read ? 'normal' : 'bold', color: '#2c3e50' }}>
                        {notification.title}
                      </h5>
                      <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#495057', fontWeight: notification.is_read ? 'normal' : '500' }}>
                        {notification.message}
                      </p>
                      <small style={{ color: '#6c757d' }}>{new Date(notification.created_at).toLocaleString()}</small>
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

export default AdminDashboard;