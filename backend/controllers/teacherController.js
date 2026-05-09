const db = require('../config/database');
const { calculatePerformanceScore, calculateAllStudentsPerformance, calculateTeacherStudentsPerformance } = require('../utils/performanceCalculator');
const { createNotificationForStudents, createNotification } = require('../utils/notificationHelper');

// Get teacher's class students
const getMyStudents = async (req, res) => {
  try {
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    
    if (!teacher[0]) {
      return res.status(404).json({ message: 'Teacher profile not found' });
    }

    // Get all students from classes where teacher teaches subjects
    const [students] = await db.execute(`
      SELECT DISTINCT s.*, u.full_name, u.email, c.name as class_name, c.semester
      FROM students s
      JOIN users u ON s.user_id = u.id
      JOIN classes c ON s.class_id = c.id
      JOIN class_subjects cs ON c.id = cs.class_id
      WHERE cs.teacher_id = ?
      ORDER BY c.name, s.roll_number
    `, [teacher[0].id]);

    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching students', error: error.message });
  }
};

// Attendance Management
const markAttendance = async (req, res) => {
  try {
    const { attendanceData } = req.body; // Array of {student_id, subject_id, date, status}
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Verify teacher is assigned to the subject
    for (const record of attendanceData) {
      const [assignment] = await db.execute(
        'SELECT id FROM class_subjects WHERE subject_id = ? AND teacher_id = ?',
        [record.subject_id, teacher[0].id]
      );
      
      if (assignment.length === 0) {
        return res.status(403).json({ message: 'Not authorized to mark attendance for this subject' });
      }
    }

    for (const record of attendanceData) {
      await db.execute(`
        INSERT INTO attendance (student_id, subject_id, date, status, marked_by)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE status = VALUES(status), marked_by = VALUES(marked_by)
      `, [record.student_id, record.subject_id, record.date, record.status, teacher[0].id]);
    }

    res.json({ message: 'Attendance marked successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error marking attendance', error: error.message });
  }
};

const getAttendance = async (req, res) => {
  try {
    const { date, subject_id } = req.query;
    const [teacher] = await db.execute('SELECT class_id FROM teachers WHERE user_id = ?', [req.user.id]);

    const [attendance] = await db.execute(`
      SELECT a.*, s.roll_number, u.full_name, sub.name as subject_name
      FROM attendance a
      JOIN students s ON a.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN subjects sub ON a.subject_id = sub.id
      WHERE s.class_id = ? AND a.date = ? AND a.subject_id = ?
      ORDER BY s.roll_number
    `, [teacher[0].class_id, date, subject_id]);

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching attendance', error: error.message });
  }
};

// Exam Management
const createExam = async (req, res) => {
  try {
    const { name, semester, exam_date, total_marks, subjects } = req.body;
    const [teacher] = await db.execute('SELECT class_id FROM teachers WHERE user_id = ?', [req.user.id]);

    const [examResult] = await db.execute(
      'INSERT INTO exams (name, class_id, semester, exam_date, total_marks, created_by) VALUES (?, ?, ?, ?, ?, ?)',
      [name, teacher[0].class_id, semester, exam_date, total_marks, req.user.id]
    );

    // Add subjects to exam
    for (const subject of subjects) {
      await db.execute(
        'INSERT INTO exam_subjects (exam_id, subject_id, max_marks) VALUES (?, ?, ?)',
        [examResult.insertId, subject.subject_id, subject.max_marks]
      );
    }

    res.status(201).json({ message: 'Exam created successfully', id: examResult.insertId });
  } catch (error) {
    res.status(500).json({ message: 'Error creating exam', error: error.message });
  }
};

const updateExam = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, semester, exam_date, total_marks } = req.body;
    
    await db.execute(
      'UPDATE exams SET name = ?, semester = ?, exam_date = ?, total_marks = ? WHERE id = ?',
      [name, semester, exam_date, total_marks, id]
    );
    
    res.json({ message: 'Exam updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating exam', error: error.message });
  }
};

const deleteExam = async (req, res) => {
  try {
    const { id } = req.params;
    await db.execute('DELETE FROM exams WHERE id = ?', [id]);
    res.json({ message: 'Exam deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting exam', error: error.message });
  }
};

const getExams = async (req, res) => {
  try {
    const [teacher] = await db.execute('SELECT class_id FROM teachers WHERE user_id = ?', [req.user.id]);

    const [exams] = await db.execute(`
      SELECT e.*, c.name as class_name
      FROM exams e
      JOIN classes c ON e.class_id = c.id
      WHERE e.class_id = ?
      ORDER BY e.exam_date DESC
    `, [teacher[0].class_id]);

    res.json(exams);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exams', error: error.message });
  }
};

// Get exam subject max marks
const getExamSubjectMaxMarks = async (req, res) => {
  try {
    const { exam_id, subject_id } = req.query;
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);
    
    // Verify teacher is assigned to the subject
    const [assignment] = await db.execute(
      'SELECT id FROM class_subjects WHERE subject_id = ? AND teacher_id = ?',
      [subject_id, teacher[0].id]
    );
    
    if (assignment.length === 0) {
      return res.status(403).json({ message: 'Not authorized to access this subject' });
    }
    
    const [result] = await db.execute(`
      SELECT max_marks FROM exam_subjects 
      WHERE exam_id = ? AND subject_id = ?
    `, [exam_id, subject_id]);
    
    if (result.length === 0) {
      return res.status(404).json({ message: 'Exam subject not found' });
    }
    
    res.json({ max_marks: result[0].max_marks });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching max marks', error: error.message });
  }
};

// Marks Management
const enterMarks = async (req, res) => {
  try {
    const { marksData } = req.body; // Array of {student_id, exam_id, subject_id, marks_obtained, max_marks}
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Verify teacher is assigned to all subjects in the marks data
    for (const mark of marksData) {
      const [assignment] = await db.execute(
        'SELECT id FROM class_subjects WHERE subject_id = ? AND teacher_id = ?',
        [mark.subject_id, teacher[0].id]
      );
      
      if (assignment.length === 0) {
        return res.status(403).json({ message: 'Not authorized to enter marks for this subject' });
      }
    }

    for (const mark of marksData) {
      await db.execute(`
        INSERT INTO marks (student_id, exam_id, subject_id, marks_obtained, max_marks, entered_by)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
        marks_obtained = VALUES(marks_obtained),
        max_marks = VALUES(max_marks),
        entered_by = VALUES(entered_by)
      `, [mark.student_id, mark.exam_id, mark.subject_id, mark.marks_obtained, mark.max_marks, teacher[0].id]);
    }

    res.json({ message: 'Marks entered successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error entering marks', error: error.message });
  }
};

// Assignment Management
const createAssignment = async (req, res) => {
  try {
    const { title, description, subject_id, due_date } = req.body;
    const [teacher] = await db.execute('SELECT id, class_id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Verify teacher is assigned to the subject
    const [assignment] = await db.execute(
      'SELECT cs.class_id FROM class_subjects cs WHERE cs.subject_id = ? AND cs.teacher_id = ?',
      [subject_id, teacher[0].id]
    );
    
    if (assignment.length === 0) {
      return res.status(403).json({ message: 'Not authorized to create assignments for this subject' });
    }

    const attachment_path = req.file ? req.file.path : null;
    const class_id = assignment[0].class_id;

    const [result] = await db.execute(
      'INSERT INTO assignments (title, description, class_id, subject_id, due_date, attachment_path, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [title, description, class_id, subject_id, due_date, attachment_path, teacher[0].id]
    );

    // Create notification for students
    await createNotificationForStudents(
      req.user.id,
      'New Assignment',
      `New assignment posted: ${title}. Due: ${new Date(due_date).toLocaleDateString()}`,
      'assignment_created',
      class_id
    );

    res.status(201).json({ message: 'Assignment created successfully', id: result.insertId });
  } catch (error) {
    res.status(500).json({ message: 'Error creating assignment', error: error.message });
  }
};

const getAssignments = async (req, res) => {
  try {
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    const [assignments] = await db.execute(`
      SELECT a.*, s.name as subject_name, c.name as class_name
      FROM assignments a
      JOIN subjects s ON a.subject_id = s.id
      JOIN classes c ON a.class_id = c.id
      JOIN class_subjects cs ON a.subject_id = cs.subject_id AND a.class_id = cs.class_id AND cs.teacher_id = ?
      ORDER BY a.due_date DESC
    `, [teacher[0].id]);

    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching assignments', error: error.message });
  }
};

// Get assignment submissions
const getAssignmentSubmissions = async (req, res) => {
  try {
    const { assignment_id } = req.params;
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Verify teacher teaches the subject of this assignment
    const [assignment] = await db.execute(`
      SELECT a.id FROM assignments a
      JOIN class_subjects cs ON a.subject_id = cs.subject_id AND a.class_id = cs.class_id
      WHERE a.id = ? AND cs.teacher_id = ?
    `, [assignment_id, teacher[0].id]);
    
    if (assignment.length === 0) {
      return res.status(403).json({ message: 'Not authorized to view this assignment' });
    }

    const [submissions] = await db.execute(`
      SELECT 
        asub.*, 
        s.roll_number, 
        u.full_name as student_name,
        a.title as assignment_title,
        t.user_id as reviewed_by_user_id,
        tu.full_name as reviewed_by_name
      FROM assignment_submissions asub
      JOIN students s ON asub.student_id = s.id
      JOIN users u ON s.user_id = u.id
      JOIN assignments a ON asub.assignment_id = a.id
      LEFT JOIN teachers t ON asub.reviewed_by = t.id
      LEFT JOIN users tu ON t.user_id = tu.id
      WHERE asub.assignment_id = ?
      ORDER BY asub.submitted_at DESC
    `, [assignment_id]);

    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching submissions', error: error.message });
  }
};

// Approve submission
const approveSubmission = async (req, res) => {
  try {
    const { submission_id } = req.params;
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Get submission details for notification
    const [submission] = await db.execute(`
      SELECT asub.student_id, a.title, s.user_id as student_user_id
      FROM assignment_submissions asub
      JOIN assignments a ON asub.assignment_id = a.id
      JOIN students s ON asub.student_id = s.id
      WHERE asub.id = ?
    `, [submission_id]);

    await db.execute(`
      UPDATE assignment_submissions 
      SET status = 'approved', reviewed_at = CURRENT_TIMESTAMP, reviewed_by = ?
      WHERE id = ?
    `, [teacher[0].id, submission_id]);

    // Create notification for student
    if (submission.length > 0) {
      await createNotification(
        submission[0].student_user_id,
        'Assignment Approved',
        `Your assignment "${submission[0].title}" has been approved by ${req.user.full_name}`,
        'assignment_approved'
      );
    }

    res.json({ message: 'Submission approved successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error approving submission', error: error.message });
  }
};

// Reject submission
const rejectSubmission = async (req, res) => {
  try {
    const { submission_id } = req.params;
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Get submission details for notification
    const [submission] = await db.execute(`
      SELECT asub.student_id, a.title, s.user_id as student_user_id
      FROM assignment_submissions asub
      JOIN assignments a ON asub.assignment_id = a.id
      JOIN students s ON asub.student_id = s.id
      WHERE asub.id = ?
    `, [submission_id]);

    await db.execute(`
      UPDATE assignment_submissions 
      SET status = 'rejected', reviewed_at = CURRENT_TIMESTAMP, reviewed_by = ?
      WHERE id = ?
    `, [teacher[0].id, submission_id]);

    // Create notification for student
    if (submission.length > 0) {
      await createNotification(
        submission[0].student_user_id,
        'Assignment Rejected',
        `Your assignment "${submission[0].title}" has been rejected by ${req.user.full_name}. You can resubmit.`,
        'assignment_rejected'
      );
    }

    res.json({ message: 'Submission rejected successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error rejecting submission', error: error.message });
  }
};

// Delete assignment
const deleteAssignment = async (req, res) => {
  try {
    const { assignment_id } = req.params;
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Verify teacher teaches the subject of this assignment
    const [assignment] = await db.execute(`
      SELECT a.id FROM assignments a
      JOIN class_subjects cs ON a.subject_id = cs.subject_id AND a.class_id = cs.class_id
      WHERE a.id = ? AND cs.teacher_id = ?
    `, [assignment_id, teacher[0].id]);
    
    if (assignment.length === 0) {
      return res.status(403).json({ message: 'Not authorized to delete this assignment' });
    }

    await db.execute('DELETE FROM assignments WHERE id = ?', [assignment_id]);
    res.json({ message: 'Assignment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting assignment', error: error.message });
  }
};

// Performance Analytics
const getClassPerformance = async (req, res) => {
  try {
    const { semester } = req.query;
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    const performance = await calculateTeacherStudentsPerformance(teacher[0].id, semester);
    
    // Get student details
    const [students] = await db.execute(`
      SELECT DISTINCT s.id, s.roll_number, u.full_name
      FROM students s
      JOIN users u ON s.user_id = u.id
      JOIN classes c ON s.class_id = c.id
      JOIN class_subjects cs ON c.id = cs.class_id
      WHERE cs.teacher_id = ?
    `, [teacher[0].id]);

    const result = performance.map(perf => {
      const student = students.find(s => s.id === perf.studentId);
      return {
        ...perf,
        student_name: student?.full_name,
        roll_number: student?.roll_number
      };
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching class performance', error: error.message });
  }
};

// Get exam sessions for teacher's class
const getExamSessions = async (req, res) => {
  try {
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Get exam sessions for ALL classes the teacher teaches in
    const [sessions] = await db.execute(`
      SELECT DISTINCT es.*, c.name as class_name
      FROM exam_sessions es
      JOIN classes c ON es.class_id = c.id
      JOIN class_subjects cs ON es.class_id = cs.class_id
      WHERE cs.teacher_id = ?
      ORDER BY es.exam_date DESC
    `, [teacher[0].id]);

    res.json(sessions);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam sessions', error: error.message });
  }
};

// Get exam session subjects for marks entry
const getExamSessionSubjects = async (req, res) => {
  try {
    const { exam_session_id } = req.params;
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Check if exam session exists for any class the teacher teaches in
    const [examSession] = await db.execute(`
      SELECT es.* FROM exam_sessions es
      JOIN class_subjects cs ON es.class_id = cs.class_id
      WHERE es.id = ? AND cs.teacher_id = ?
    `, [exam_session_id, teacher[0].id]);

    if (examSession.length === 0) {
      return res.status(404).json({ message: 'Exam session not found for your class' });
    }

    // Get subjects that teacher teaches AND are in this exam session
    const [subjects] = await db.execute(`
      SELECT ess.exam_session_id, ess.subject_id, ess.max_marks, s.name as subject_name
      FROM exam_session_subjects ess
      JOIN subjects s ON ess.subject_id = s.id
      WHERE ess.exam_session_id = ?
      AND ess.subject_id IN (
        SELECT cs.subject_id FROM class_subjects cs
        WHERE cs.teacher_id = ? AND cs.class_id = (
          SELECT class_id FROM exam_sessions WHERE id = ?
        )
      )
    `, [exam_session_id, teacher[0].id, exam_session_id]);

    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam session subjects', error: error.message });
  }
};

// Enter marks for exam session
const enterExamSessionMarks = async (req, res) => {
  try {
    const { marksData } = req.body; // Array of {student_id, exam_session_id, subject_id, marks_obtained, max_marks}
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Verify teacher is assigned to the subject
    for (const mark of marksData) {
      const [assignment] = await db.execute(
        'SELECT id FROM class_subjects WHERE subject_id = ? AND teacher_id = ?',
        [mark.subject_id, teacher[0].id]
      );
      
      if (assignment.length === 0) {
        return res.status(403).json({ message: 'Not authorized to enter marks for this subject' });
      }
    }

    for (const mark of marksData) {
      await db.execute(`
        INSERT INTO marks (student_id, exam_session_id, subject_id, marks_obtained, max_marks, entered_by)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        marks_obtained = VALUES(marks_obtained),
        max_marks = VALUES(max_marks),
        entered_by = VALUES(entered_by)
      `, [mark.student_id, mark.exam_session_id, mark.subject_id, mark.marks_obtained, mark.max_marks, teacher[0].id]);
    }

    res.json({ message: 'Marks entered successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error entering marks', error: error.message });
  }
};

// Get class subjects
const getClassSubjects = async (req, res) => {
  try {
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Get all subjects that teacher teaches across all classes
    const [subjects] = await db.execute(`
      SELECT DISTINCT s.*, cs.id as class_subject_id, c.name as class_name
      FROM subjects s
      JOIN class_subjects cs ON s.id = cs.subject_id
      JOIN classes c ON cs.class_id = c.id
      WHERE cs.teacher_id = ?
      ORDER BY c.name, s.name
    `, [teacher[0].id]);

    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching class subjects', error: error.message });
  }
};
// Get detailed student performance
const getStudentPerformance = async (req, res) => {
  try {
    const { student_id } = req.params;
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Verify student is in a class where teacher teaches subjects
    const [student] = await db.execute(`
      SELECT DISTINCT s.*, u.full_name, u.email, c.name as class_name
      FROM students s
      JOIN users u ON s.user_id = u.id
      JOIN classes c ON s.class_id = c.id
      JOIN class_subjects cs ON c.id = cs.class_id
      WHERE s.id = ? AND cs.teacher_id = ?
    `, [student_id, teacher[0].id]);

    if (student.length === 0) {
      return res.status(404).json({ message: 'Student not found in your classes' });
    }

    // Get attendance data - only for subjects teacher teaches
    const [attendance] = await db.execute(`
      SELECT 
        COUNT(*) as total_classes,
        SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_count,
        sub.name as subject_name
      FROM attendance a
      JOIN subjects sub ON a.subject_id = sub.id
      JOIN class_subjects cs ON sub.id = cs.subject_id AND cs.teacher_id = ?
      WHERE a.student_id = ?
      GROUP BY a.subject_id
    `, [teacher[0].id, student_id]);

    // Get exam marks - only for subjects teacher teaches
    const [examMarks] = await db.execute(`
      SELECT 
        es.name as exam_name,
        es.exam_date,
        sub.name as subject_name,
        m.marks_obtained,
        m.max_marks,
        ROUND((m.marks_obtained / m.max_marks) * 100, 2) as percentage
      FROM marks m
      JOIN exam_sessions es ON m.exam_session_id = es.id
      JOIN subjects sub ON m.subject_id = sub.id
      JOIN class_subjects cs ON sub.id = cs.subject_id AND cs.teacher_id = ?
      WHERE m.student_id = ?
      ORDER BY es.exam_date DESC
    `, [teacher[0].id, student_id]);

    // Get assignment submissions - only for subjects teacher teaches
    const [assignments] = await db.execute(`
      SELECT 
        a.title,
        a.due_date,
        sub.name as subject_name,
        asub.submitted_at,
        asub.status as submission_status,
        CASE 
          WHEN asub.id IS NULL THEN 'Not Submitted'
          WHEN asub.status = 'approved' THEN 'Approved'
          WHEN asub.status = 'rejected' THEN 'Rejected'
          WHEN asub.status = 'pending' THEN 'Pending'
          ELSE 'Submitted'
        END as status
      FROM assignments a
      JOIN subjects sub ON a.subject_id = sub.id
      JOIN class_subjects cs ON sub.id = cs.subject_id AND cs.teacher_id = ?
      LEFT JOIN assignment_submissions asub ON a.id = asub.assignment_id AND asub.student_id = ?
      WHERE a.class_id = ?
      ORDER BY a.due_date DESC
    `, [teacher[0].id, student_id, student[0].class_id]);

    // Calculate overall performance
    const attendancePercentage = attendance.length > 0 
      ? Math.round((attendance.reduce((sum, att) => sum + (att.present_count / att.total_classes), 0) / attendance.length) * 100)
      : 0;

    const examAverage = examMarks.length > 0
      ? Math.round(examMarks.reduce((sum, mark) => sum + parseFloat(mark.percentage), 0) / examMarks.length)
      : 0;

    const submittedAssignments = assignments.filter(a => a.submission_status === 'approved').length;
    const assignmentPercentage = assignments.length > 0 ? Math.round((submittedAssignments / assignments.length) * 100) : 0;

    res.json({
      student: student[0],
      attendance,
      examMarks,
      assignments,
      summary: {
        attendancePercentage,
        examAverage,
        assignmentPercentage,
        totalAssignments: assignments.length,
        submittedAssignments
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching student performance', error: error.message });
  }
};

// Announcement Management
const createAnnouncement = async (req, res) => {
  try {
    const { title, content } = req.body;
    const created_by = req.user.id;
    
    await db.execute(
      'INSERT INTO announcements (title, content, created_by) VALUES (?, ?, ?)',
      [title, content, created_by]
    );
    
    // Notify all approved users + admin except the poster
    const [users] = await db.execute(
      "SELECT id FROM users WHERE (approved = true OR role = 'admin') AND id != ?",
      [req.user.id]
    );
    for (const user of users) {
      await createNotification(
        user.id,
        'New Announcement',
        `${req.user.full_name} posted: ${title}`,
        'announcement'
      );
    }
    
    res.status(201).json({ message: 'Announcement created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error creating announcement', error: error.message });
  }
};

const getAnnouncements = async (req, res) => {
  try {
    const [announcements] = await db.execute(`
      SELECT a.*, u.full_name as created_by_name, u.role as created_by_role,
             ar.read_at IS NOT NULL as is_read
      FROM announcements a
      JOIN users u ON a.created_by = u.id
      LEFT JOIN announcement_reads ar ON a.id = ar.announcement_id AND ar.user_id = ?
      ORDER BY a.created_at DESC
    `, [req.user.id]);
    res.json(announcements);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching announcements', error: error.message });
  }
};

// Mark announcement as read
const markAnnouncementRead = async (req, res) => {
  try {
    const { id } = req.params;
    await db.execute(
      'INSERT IGNORE INTO announcement_reads (announcement_id, user_id) VALUES (?, ?)',
      [id, req.user.id]
    );
    res.json({ message: 'Announcement marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Error marking announcement as read', error: error.message });
  }
};

module.exports = {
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
  getClassPerformance,
  getClassSubjects,
  getStudentPerformance,
  getExamSessions,
  getExamSessionSubjects,
  enterExamSessionMarks,
  createAnnouncement,
  getAnnouncements,
  markAnnouncementRead
};

// Get existing marks for exam session and subject
const getExamSessionMarks = async (req, res) => {
  try {
    const { exam_session_id, subject_id } = req.query;
    const [teacher] = await db.execute('SELECT id FROM teachers WHERE user_id = ?', [req.user.id]);

    // Verify teacher is assigned to the subject
    const [assignment] = await db.execute(
      'SELECT id FROM class_subjects WHERE subject_id = ? AND teacher_id = ?',
      [subject_id, teacher[0].id]
    );
    
    if (assignment.length === 0) {
      return res.status(403).json({ message: 'Not authorized to view marks for this subject' });
    }

    const [marks] = await db.execute(`
      SELECT m.student_id, m.marks_obtained, m.max_marks
      FROM marks m
      WHERE m.exam_session_id = ? AND m.subject_id = ?
    `, [exam_session_id, subject_id]);

    res.json(marks);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching existing marks', error: error.message });
  }
};

module.exports = {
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
  getClassPerformance,
  getClassSubjects,
  getStudentPerformance,
  getExamSessions,
  getExamSessionSubjects,
  enterExamSessionMarks,
  getExamSessionMarks,
  approveSubmission,
  rejectSubmission,
  deleteAssignment,
  createAnnouncement,
  getAnnouncements,
  markAnnouncementRead
};