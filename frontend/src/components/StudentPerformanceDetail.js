import React, { useState, useEffect } from 'react';
import { Card, Button, Loading, Toast } from './UI';
import { teacherAPI } from '../utils/api';

const StudentPerformanceDetail = ({ studentId, onBack }) => {
  const [loading, setLoading] = useState(true);
  const [performanceData, setPerformanceData] = useState(null);
  const [toast, setToast] = useState(null);


  useEffect(() => {
    loadStudentPerformance();
  }, [studentId]);

  const loadStudentPerformance = async () => {
    try {
      const response = await teacherAPI.getStudentPerformance(studentId);
      setPerformanceData(response.data);
    } catch (error) {
      setToast({ type: 'error', message: 'Failed to load student performance' });
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loading />;
  if (!performanceData) return <div>No data available</div>;

  const { student, attendance, examMarks, assignments, summary } = performanceData;

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <Button onClick={onBack} variant="secondary">← Back to Students</Button>
      </div>

      {/* Student Info Header */}
      <Card style={{
        background: 'linear-gradient(135deg, #3498db 0%, #2980b9 100%)',
        color: 'white',
        marginBottom: '2rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '2rem' }}>{student.full_name}</h2>
            <p style={{ margin: '0.5rem 0 0 0', opacity: 0.9 }}>
              Roll: {student.roll_number} | Email: {student.email}
            </p>
          </div>
          <div style={{ fontSize: '4rem', opacity: 0.3 }}>👨‍🎓</div>
        </div>
      </Card>

      {/* Performance Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #27ae60, #229954)', color: 'white' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📅</div>
          <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{summary.attendancePercentage}%</h3>
          <p style={{ margin: 0, opacity: 0.9 }}>Attendance</p>
        </Card>
        <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #e74c3c, #c0392b)', color: 'white' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📝</div>
          <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{summary.examAverage}%</h3>
          <p style={{ margin: 0, opacity: 0.9 }}>Exam Average</p>
        </Card>
        <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #9b59b6, #8e44ad)', color: 'white' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📚</div>
          <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{summary.assignmentPercentage}%</h3>
          <p style={{ margin: 0, opacity: 0.9 }}>Assignments</p>
        </Card>
        <Card style={{ textAlign: 'center', background: 'linear-gradient(135deg, #f39c12, #e67e22)', color: 'white' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📊</div>
          <h3 style={{ color: 'white', fontSize: '2rem', margin: '0 0 0.5rem 0' }}>{summary.submittedAssignments}/{summary.totalAssignments}</h3>
          <p style={{ margin: 0, opacity: 0.9 }}>Submitted</p>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        {/* Left Column */}
        <div>
          {/* Attendance Details */}
          <Card title="📅 Attendance by Subject" style={{ marginBottom: '2rem' }}>
            {attendance.length > 0 ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {attendance.map((att, index) => (
                  <div key={index} style={{
                    padding: '1rem',
                    backgroundColor: '#e8f5e8',
                    borderRadius: '8px',
                    borderLeft: '4px solid #27ae60'
                  }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50' }}>{att.subject_name}</h4>
                    <p style={{ margin: 0, color: '#7f8c8d' }}>
                      Present: {att.present_count}/{att.total_classes} classes
                      ({Math.round((att.present_count / att.total_classes) * 100)}%)
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#7f8c8d', fontStyle: 'italic' }}>No attendance records</p>
            )}
          </Card>

          {/* Exam Performance */}
          <Card title="📝 Exam Performance">
            {examMarks.length > 0 ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {examMarks.map((exam, index) => (
                  <div key={index} style={{
                    padding: '1rem',
                    backgroundColor: exam.percentage >= 75 ? '#e8f4fd' : exam.percentage >= 50 ? '#fff3cd' : '#f8d7da',
                    borderRadius: '8px',
                    borderLeft: `4px solid ${exam.percentage >= 75 ? '#3498db' : exam.percentage >= 50 ? '#f39c12' : '#e74c3c'}`
                  }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50' }}>{exam.exam_name}</h4>
                    <p style={{ margin: '0 0 0.25rem 0', color: '#495057' }}>
                      Subject: {exam.subject_name}
                    </p>
                    <p style={{ margin: '0 0 0.25rem 0', color: '#495057' }}>
                      Score: {exam.marks_obtained}/{exam.max_marks} ({exam.percentage}%)
                    </p>
                    <small style={{ color: '#6c757d' }}>
                      Date: {new Date(exam.exam_date).toLocaleDateString()}
                    </small>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#7f8c8d', fontStyle: 'italic' }}>No exam records</p>
            )}
          </Card>
        </div>

        {/* Right Column */}
        <div>
          {/* Assignment Status */}
          <Card title="📚 Assignment Status">
            {assignments.length > 0 ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {assignments.map((assignment, index) => (
                  <div key={index} style={{
                    padding: '1rem',
                    backgroundColor: assignment.status === 'Graded' ? '#e8f5e8' :
                      assignment.status === 'Submitted' ? '#fff3cd' : '#f8d7da',
                    borderRadius: '8px',
                    borderLeft: `4px solid ${assignment.status === 'Graded' ? '#27ae60' :
                      assignment.status === 'Submitted' ? '#f39c12' : '#e74c3c'}`
                  }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50' }}>{assignment.title}</h4>
                    <p style={{ margin: '0 0 0.25rem 0', color: '#495057' }}>
                      Subject: {assignment.subject_name}
                    </p>
                    <p style={{ margin: '0 0 0.25rem 0', color: '#495057' }}>
                      Status: <span style={{
                        fontWeight: 'bold',
                        color: assignment.status === 'Graded' ? '#27ae60' :
                          assignment.status === 'Submitted' ? '#f39c12' : '#e74c3c'
                      }}>
                        {assignment.status}
                      </span>
                    </p>
                    {assignment.marks_obtained !== null && (
                      <p style={{ margin: '0 0 0.25rem 0', color: '#495057' }}>
                        Marks: {assignment.marks_obtained}/{assignment.max_marks}
                      </p>
                    )}
                    <small style={{ color: '#6c757d' }}>
                      Due: {new Date(assignment.due_date).toLocaleDateString()}
                      {assignment.submitted_at && (
                        <> | Submitted: {new Date(assignment.submitted_at).toLocaleDateString()}</>
                      )}
                    </small>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#7f8c8d', fontStyle: 'italic' }}>No assignments</p>
            )}
          </Card>
        </div>
      </div>

      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default StudentPerformanceDetail;