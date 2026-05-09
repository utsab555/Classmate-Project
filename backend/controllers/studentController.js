const db = require('../config/database');
const { calculatePerformanceScore } = require('../utils/performanceCalculator');
const { createNotificationForSubjectTeacher } = require('../utils/notificationHelper');

// Get student's marks
const getMyMarks = async (req, res) => {
  try {
    const [student] = await db.execute('SELECT id, class_id FROM students WHERE user_id = ?', [req.user.id]);
    
    if (!student[0]) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    const [marks] = await db.execute(`
      SELECT m.*, es.name as exam_name, es.exam_date, s.name as subject_name, s.code as subject_code
      FROM marks m
      JOIN exam_sessions es ON m.exam_session_id = es.id
      JOIN subjects s ON m.subject_id = s.id
      WHERE m.student_id = ?
      ORDER BY es.exam_date DESC, s.name
    `, [student[0].id]);

    res.json(marks);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching marks', error: error.message });
  }
};

// Get exam session results
const getExamResults = async (req, res) => {
  try {
    const { exam_id } = req.params;
    const [student] = await db.execute(`
      SELECT s.id, s.roll_number, u.full_name as student_name, c.name as class_name
      FROM students s
      JOIN users u ON s.user_id = u.id
      JOIN classes c ON s.class_id = c.id
      WHERE s.user_id = ?
    `, [req.user.id]);

    const [results] = await db.execute(`
      SELECT 
        m.*,
        s.name as subject_name,
        s.code as subject_code,
        es.name as exam_name,
        es.exam_date,
        ess.pass_marks
      FROM marks m
      JOIN subjects s ON m.subject_id = s.id
      JOIN exam_sessions es ON m.exam_session_id = es.id
      JOIN exam_session_subjects ess ON es.id = ess.exam_session_id AND s.id = ess.subject_id
      WHERE m.student_id = ? AND m.exam_session_id = ?
      ORDER BY s.name
    `, [student[0].id, exam_id]);

    // Calculate totals
    const totalMarksObtained = results.reduce((sum, mark) => sum + parseFloat(mark.marks_obtained), 0);
    const totalMaxMarks = results.reduce((sum, mark) => sum + parseFloat(mark.max_marks), 0);
    const percentage = totalMaxMarks > 0 ? (totalMarksObtained / totalMaxMarks) * 100 : 0;

    res.json({
      exam_info: results[0] ? {
        exam_name: results[0].exam_name,
        exam_date: results[0].exam_date,
        class_name: student[0].class_name
      } : null,
      student_info: {
        student_name: student[0].student_name,
        roll_number: student[0].roll_number,
        class_name: student[0].class_name
      },
      subjects: results,
      summary: {
        total_marks_obtained: totalMarksObtained,
        total_max_marks: totalMaxMarks,
        percentage: Math.round(percentage * 100) / 100
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam results', error: error.message });
  }
};

// Get student's exam sessions
const getMyExams = async (req, res) => {
  try {
    const [student] = await db.execute('SELECT class_id FROM students WHERE user_id = ?', [req.user.id]);

    const [examSessions] = await db.execute(`
      SELECT es.*, c.name as class_name, c.semester
      FROM exam_sessions es
      JOIN classes c ON es.class_id = c.id
      WHERE es.class_id = ?
      ORDER BY es.exam_date DESC
    `, [student[0].class_id]);

    res.json(examSessions);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam sessions', error: error.message });
  }
};

// Get student's assignments
const getMyAssignments = async (req, res) => {
  try {
    const [student] = await db.execute('SELECT id, class_id FROM students WHERE user_id = ?', [req.user.id]);

    const [assignments] = await db.execute(`
      SELECT 
        a.*,
        s.name as subject_name,
        asub.submission_text,
        asub.marks_obtained as submission_marks,
        asub.submitted_at,
        asub.graded_at,
        asub.status as submission_status
      FROM assignments a
      JOIN subjects s ON a.subject_id = s.id
      LEFT JOIN assignment_submissions asub ON a.id = asub.assignment_id AND asub.student_id = ?
      WHERE a.class_id = ?
      ORDER BY a.due_date DESC
    `, [student[0].id, student[0].class_id]);

    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching assignments', error: error.message });
  }
};

// Submit assignment
const submitAssignment = async (req, res) => {
  try {
    const { assignment_id, submission_text } = req.body;
    const [student] = await db.execute('SELECT id FROM students WHERE user_id = ?', [req.user.id]);

    const attachment_path = req.file ? req.file.path : null;

    // Get assignment details for notification
    const [assignment] = await db.execute(
      'SELECT title, subject_id FROM assignments WHERE id = ?',
      [assignment_id]
    );

    // Check if there's an existing submission
    const [existingSubmission] = await db.execute(
      'SELECT id, status FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?',
      [assignment_id, student[0].id]
    );

    if (existingSubmission.length > 0) {
      // Update existing submission (allows resubmission for rejected assignments)
      await db.execute(`
        UPDATE assignment_submissions 
        SET submission_text = ?, attachment_path = ?, submitted_at = CURRENT_TIMESTAMP, status = 'pending', reviewed_at = NULL, reviewed_by = NULL
        WHERE assignment_id = ? AND student_id = ?
      `, [submission_text, attachment_path, assignment_id, student[0].id]);
    } else {
      // Create new submission
      await db.execute(`
        INSERT INTO assignment_submissions (assignment_id, student_id, submission_text, attachment_path, status)
        VALUES (?, ?, ?, ?, 'pending')
      `, [assignment_id, student[0].id, submission_text, attachment_path]);
    }

    // Create notification for subject teacher only
    const isResubmission = existingSubmission.length > 0;
    const notificationTitle = isResubmission ? 'Assignment Resubmitted' : 'New Assignment Submission';
    const notificationMessage = `${req.user.full_name} has ${isResubmission ? 'resubmitted' : 'submitted'} assignment: ${assignment[0].title}`;
    
    await createNotificationForSubjectTeacher(
      student[0].id,
      assignment[0].subject_id,
      notificationTitle,
      notificationMessage,
      'assignment_submitted'
    );

    res.json({ message: 'Assignment submitted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting assignment', error: error.message });
  }
};

// Get attendance summary
const getMyAttendance = async (req, res) => {
  try {
    const [student] = await db.execute('SELECT id FROM students WHERE user_id = ?', [req.user.id]);

    const [attendance] = await db.execute(`
      SELECT 
        s.name as subject_name,
        s.code as subject_code,
        s.id as subject_id,
        COUNT(*) as total_classes,
        SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_classes,
        COALESCE(ROUND((SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 2), 0) as attendance_percentage
      FROM attendance a
      JOIN subjects s ON a.subject_id = s.id
      WHERE a.student_id = ?
      GROUP BY s.id, s.name, s.code
      ORDER BY s.name
    `, [student[0].id]);

    res.json(attendance);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching attendance', error: error.message });
  }
};

// Get detailed attendance records for a subject
const getMyAttendanceDetails = async (req, res) => {
  try {
    const { subject_id } = req.params;
    const [student] = await db.execute('SELECT id FROM students WHERE user_id = ?', [req.user.id]);

    const [attendanceDetails] = await db.execute(`
      SELECT 
        a.date,
        a.status,
        s.name as subject_name
      FROM attendance a
      JOIN subjects s ON a.subject_id = s.id
      WHERE a.student_id = ? AND a.subject_id = ?
      ORDER BY a.date DESC
    `, [student[0].id, subject_id]);

    res.json(attendanceDetails);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching attendance details', error: error.message });
  }
};

// Get performance score
const getMyPerformance = async (req, res) => {
  try {
    const { semester } = req.query;
    const [student] = await db.execute('SELECT id FROM students WHERE user_id = ?', [req.user.id]);

    const performance = await calculatePerformanceScore(student[0].id, semester || 6);
    
    // Get stored performance data
    const [storedPerformance] = await db.execute(
      'SELECT * FROM performance_scores WHERE student_id = ? AND semester = ?',
      [student[0].id, semester || 6]
    );

    res.json({
      current_calculation: performance,
      stored_data: storedPerformance[0] || null
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching performance', error: error.message });
  }
};

// Generate result sheet data
const getResultSheet = async (req, res) => {
  try {
    const { semester } = req.query;
    const [student] = await db.execute(`
      SELECT s.*, u.full_name, u.email, c.name as class_name, c.semester, co.name as course_name
      FROM students s
      JOIN users u ON s.user_id = u.id
      JOIN classes c ON s.class_id = c.id
      JOIN courses co ON c.course_id = co.id
      WHERE s.user_id = ?
    `, [req.user.id]);

    if (!student[0]) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    // Get all marks for the semester
    const [marks] = await db.execute(`
      SELECT 
        m.*,
        s.name as subject_name,
        s.code as subject_code,
        s.credits,
        es.name as exam_name,
        es.exam_date
      FROM marks m
      JOIN subjects s ON m.subject_id = s.id
      JOIN exam_sessions es ON m.exam_session_id = es.id
      JOIN classes c ON es.class_id = c.id
      WHERE m.student_id = ? AND c.semester = ?
      ORDER BY es.exam_date, s.name
    `, [student[0].id, semester || student[0].semester]);

    // Get performance data
    const performance = await calculatePerformanceScore(student[0].id, semester || student[0].semester);

    res.json({
      student_info: student[0],
      marks: marks,
      performance: performance
    });
  } catch (error) {
    res.status(500).json({ message: 'Error generating result sheet', error: error.message });
  }
};

// Get announcements (students can only view)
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
};