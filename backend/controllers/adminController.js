const db = require('../config/database');
const { createNotification } = require('../utils/notificationHelper');

// Course Management
const createCourse = async (req, res) => {
  try {
    const { name, code, duration_years } = req.body;
    const [result] = await db.execute(
      'INSERT INTO courses (name, code, duration_years) VALUES (?, ?, ?)',
      [name, code, duration_years]
    );
    res.status(201).json({ message: 'Course created successfully', id: result.insertId });
  } catch (error) {
    res.status(500).json({ message: 'Error creating course', error: error.message });
  }
};

const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, duration_years } = req.body;
    await db.execute(
      'UPDATE courses SET name = ?, code = ?, duration_years = ? WHERE id = ?',
      [name, code, duration_years, id]
    );
    res.json({ message: 'Course updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating course', error: error.message });
  }
};

const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;
    await db.execute('DELETE FROM courses WHERE id = ?', [id]);
    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting course', error: error.message });
  }
};

const getCourses = async (req, res) => {
  try {
    const [courses] = await db.execute('SELECT * FROM courses ORDER BY name');
    res.json(courses);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching courses', error: error.message });
  }
};

// Class Management
const createClass = async (req, res) => {
  try {
    const { name, course_id, semester, academic_year } = req.body;
    const [result] = await db.execute(
      'INSERT INTO classes (name, course_id, semester, academic_year) VALUES (?, ?, ?, ?)',
      [name, course_id, semester, academic_year]
    );
    res.status(201).json({ message: 'Class created successfully', id: result.insertId });
  } catch (error) {
    res.status(500).json({ message: 'Error creating class', error: error.message });
  }
};

const updateClass = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, course_id, semester, academic_year } = req.body;
    await db.execute(
      'UPDATE classes SET name = ?, course_id = ?, semester = ?, academic_year = ? WHERE id = ?',
      [name, course_id, semester, academic_year, id]
    );
    res.json({ message: 'Class updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating class', error: error.message });
  }
};

const deleteClass = async (req, res) => {
  try {
    const { id } = req.params;
    await db.execute('DELETE FROM classes WHERE id = ?', [id]);
    res.json({ message: 'Class deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting class', error: error.message });
  }
};

const getClasses = async (req, res) => {
  try {
    const [classes] = await db.execute(`
      SELECT c.*, co.name as course_name 
      FROM classes c 
      JOIN courses co ON c.course_id = co.id 
      ORDER BY c.name
    `);
    res.json(classes);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching classes', error: error.message });
  }
};

// Subject Management
const createSubject = async (req, res) => {
  try {
    const { name, code, credits, class_id } = req.body;
    const [result] = await db.execute(
      'INSERT INTO subjects (name, code, credits) VALUES (?, ?, ?)',
      [name, code, credits]
    );

    // If class_id is provided, map subject to class
    if (class_id) {
      await db.execute(
        'INSERT INTO class_subjects (class_id, subject_id) VALUES (?, ?)',
        [class_id, result.insertId]
      );
    }

    res.status(201).json({ message: 'Subject created successfully', id: result.insertId });
  } catch (error) {
    res.status(500).json({ message: 'Error creating subject', error: error.message });
  }
};

const updateSubject = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, credits } = req.body;
    await db.execute(
      'UPDATE subjects SET name = ?, code = ?, credits = ? WHERE id = ?',
      [name, code, credits, id]
    );
    res.json({ message: 'Subject updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating subject', error: error.message });
  }
};

const deleteSubject = async (req, res) => {
  try {
    const { id } = req.params;
    await db.execute('DELETE FROM subjects WHERE id = ?', [id]);
    res.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting subject', error: error.message });
  }
};

const getSubjects = async (req, res) => {
  try {
    const [subjects] = await db.execute(`
      SELECT s.*, GROUP_CONCAT(c.name) as class_names
      FROM subjects s
      LEFT JOIN class_subjects cs ON s.id = cs.subject_id
      LEFT JOIN classes c ON cs.class_id = c.id
      GROUP BY s.id, s.name, s.code, s.credits
      ORDER BY s.name
    `);
    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching subjects', error: error.message });
  }
};

// Teacher Management
const createTeacher = async (req, res) => {
  try {
    const { username, password, email, full_name, class_id, phone, address, qualification, subject_ids } = req.body;

    // Password is required for creating new teacher
    if (!password || password.trim() === '') {
      return res.status(400).json({ message: 'Password is required for new teacher' });
    }

    // Check if username already exists
    const [existingUser] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    const [userResult] = await db.execute(
      'INSERT INTO users (username, password, role, email, full_name) VALUES (?, ?, ?, ?, ?)',
      [username, password, 'teacher', email, full_name]
    );

    const [teacherResult] = await db.execute(
      'INSERT INTO teachers (user_id, class_id, phone, address, qualification) VALUES (?, ?, ?, ?, ?)',
      [userResult.insertId, class_id, phone, address, qualification]
    );

    // Assign subjects to teacher
    if (subject_ids && subject_ids.length > 0) {
      for (const subject_id of subject_ids) {
        await db.execute(
          'UPDATE class_subjects SET teacher_id = ? WHERE class_id = ? AND subject_id = ?',
          [teacherResult.insertId, class_id, subject_id]
        );
      }
    }

    res.status(201).json({ message: 'Teacher created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error creating teacher', error: error.message });
  }
};

const updateTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, full_name, class_id, phone, address, qualification, password, subject_ids } = req.body;

    const [teacher] = await db.execute('SELECT user_id FROM teachers WHERE id = ?', [id]);

    // Update user info - only update password if provided
    if (password && password.trim() !== '') {
      await db.execute(
        'UPDATE users SET email = ?, full_name = ?, password = ? WHERE id = ?',
        [email, full_name, password, teacher[0].user_id]
      );
    } else {
      await db.execute(
        'UPDATE users SET email = ?, full_name = ? WHERE id = ?',
        [email, full_name, teacher[0].user_id]
      );
    }

    await db.execute(
      'UPDATE teachers SET class_id = ?, phone = ?, address = ?, qualification = ? WHERE id = ?',
      [class_id, phone, address, qualification, id]
    );

    // Update subject assignments for the selected class only
    // Remove existing assignments for this teacher in this specific class
    await db.execute('UPDATE class_subjects SET teacher_id = NULL WHERE teacher_id = ? AND class_id = ?', [id, class_id]);

    // Assign new subjects for this class
    if (subject_ids && subject_ids.length > 0) {
      for (const subject_id of subject_ids) {
        await db.execute(
          'UPDATE class_subjects SET teacher_id = ? WHERE class_id = ? AND subject_id = ?',
          [id, class_id, subject_id]
        );
      }
    }

    res.json({ message: 'Teacher updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating teacher', error: error.message });
  }
};

const deleteTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    const [teacher] = await db.execute('SELECT user_id FROM teachers WHERE id = ?', [id]);
    await db.execute('DELETE FROM users WHERE id = ?', [teacher[0].user_id]);
    res.json({ message: 'Teacher deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting teacher', error: error.message });
  }
};

const getTeachers = async (req, res) => {
  try {
    const [teachers] = await db.execute(`
      SELECT t.*, u.username, u.email, u.full_name, u.password, c.name as class_name
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      LEFT JOIN classes c ON t.class_id = c.id
      ORDER BY u.full_name
    `);

    // Get all subject assignments for each teacher across all classes
    const teachersWithSubjects = await Promise.all(teachers.map(async (teacher) => {
      const [assignments] = await db.execute(`
        SELECT cs.class_id, cs.subject_id, c.name as class_name, s.name as subject_name, s.id as subject_id
        FROM class_subjects cs
        JOIN classes c ON cs.class_id = c.id
        JOIN subjects s ON cs.subject_id = s.id
        WHERE cs.teacher_id = ?
      `, [teacher.id]);

      // Get all unique classes where teacher is assigned
      const assignedClasses = [...new Set(assignments.map(a => a.class_name))];
      const classDisplay = assignedClasses.length > 0 ? assignedClasses.join(', ') : (teacher.class_name || 'Not Assigned');

      // Group subjects by class for display
      const subjectsByClass = assignments.reduce((acc, assignment) => {
        const key = `${assignment.class_name}`;
        if (!acc[key]) acc[key] = [];
        acc[key].push(assignment.subject_name);
        return acc;
      }, {});

      // Create display string
      const subjectDisplay = Object.entries(subjectsByClass)
        .map(([className, subjects]) => `${className}: ${subjects.join(', ')}`)
        .join(' | ');

      // Get subject_ids for the primary class (for editing)
      const primaryClassSubjects = assignments
        .filter(a => a.class_id === teacher.class_id)
        .map(a => a.subject_id);

      return {
        ...teacher,
        class_name: classDisplay,
        subject_names: subjectDisplay || 'No Subjects',
        subject_ids: primaryClassSubjects,
        all_assignments: assignments
      };
    }));

    res.json(teachersWithSubjects);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching teachers', error: error.message });
  }
};

// Student Management
const createStudent = async (req, res) => {
  try {
    const { username, password, email, full_name, class_id, roll_number, phone, address, parent_contact } = req.body;

    // Password is required for creating new student
    if (!password || password.trim() === '') {
      return res.status(400).json({ message: 'Password is required for new student' });
    }

    // Check if username already exists
    const [existingUser] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    const [userResult] = await db.execute(
      'INSERT INTO users (username, password, role, email, full_name) VALUES (?, ?, ?, ?, ?)',
      [username, password, 'student', email, full_name]
    );

    await db.execute(
      'INSERT INTO students (user_id, class_id, roll_number, phone, address, parent_contact) VALUES (?, ?, ?, ?, ?, ?)',
      [userResult.insertId, class_id, roll_number, phone, address, parent_contact]
    );

    res.status(201).json({ message: 'Student created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error creating student', error: error.message });
  }
};

const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const { email, full_name, class_id, roll_number, phone, address, parent_contact, password } = req.body;

    const [student] = await db.execute('SELECT user_id FROM students WHERE id = ?', [id]);

    // Update user info - only update password if provided
    if (password && password.trim() !== '') {
      await db.execute(
        'UPDATE users SET email = ?, full_name = ?, password = ? WHERE id = ?',
        [email, full_name, password, student[0].user_id]
      );
    } else {
      await db.execute(
        'UPDATE users SET email = ?, full_name = ? WHERE id = ?',
        [email, full_name, student[0].user_id]
      );
    }

    await db.execute(
      'UPDATE students SET class_id = ?, roll_number = ?, phone = ?, address = ?, parent_contact = ? WHERE id = ?',
      [class_id, roll_number, phone, address, parent_contact, id]
    );

    res.json({ message: 'Student updated successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating student', error: error.message });
  }
};

const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const [student] = await db.execute('SELECT user_id FROM students WHERE id = ?', [id]);
    await db.execute('DELETE FROM users WHERE id = ?', [student[0].user_id]);
    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting student', error: error.message });
  }
};

const getStudents = async (req, res) => {
  try {
    const [students] = await db.execute(`
      SELECT s.*, u.username, u.email, u.full_name, u.password, c.name as class_name
      FROM students s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN classes c ON s.class_id = c.id
      ORDER BY s.roll_number
    `);
    res.json(students);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching students', error: error.message });
  }
};

// Dashboard Stats
const getDashboardStats = async (req, res) => {
  try {
    const [courseCount] = await db.execute('SELECT COUNT(*) as count FROM courses');
    const [classCount] = await db.execute('SELECT COUNT(*) as count FROM classes');
    const [teacherCount] = await db.execute('SELECT COUNT(*) as count FROM teachers');
    const [studentCount] = await db.execute('SELECT COUNT(*) as count FROM students');

    res.json({
      courses: courseCount[0].count,
      classes: classCount[0].count,
      teachers: teacherCount[0].count,
      students: studentCount[0].count
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching dashboard stats', error: error.message });
  }
};

// Get pending registrations
const getPendingRegistrations = async (req, res) => {
  try {
    const [pendingUsers] = await db.execute(`
      SELECT u.*, 
             CASE 
               WHEN u.role = 'teacher' THEN t.phone
               WHEN u.role = 'student' THEN s.phone
             END as phone,
             CASE 
               WHEN u.role = 'teacher' THEN t.qualification
               WHEN u.role = 'student' THEN s.roll_number
             END as additional_info,
             CASE 
               WHEN u.role = 'student' THEN c.name
               ELSE NULL
             END as class_name,
             CASE 
               WHEN u.role = 'student' THEN co.name
               ELSE NULL
             END as course_name
      FROM users u
      LEFT JOIN teachers t ON u.id = t.user_id AND u.role = 'teacher'
      LEFT JOIN students s ON u.id = s.user_id AND u.role = 'student'
      LEFT JOIN classes c ON s.class_id = c.id AND u.role = 'student'
      LEFT JOIN courses co ON c.course_id = co.id AND u.role = 'student'
      WHERE u.approved = false AND u.role != 'admin'
      ORDER BY u.created_at DESC
    `);
    res.json(pendingUsers);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching pending registrations', error: error.message });
  }
};

// Approve user registration
const approveUser = async (req, res) => {
  try {
    const { id } = req.params;
    await db.execute('UPDATE users SET approved = true WHERE id = ?', [id]);
    res.json({ message: 'User approved successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error approving user', error: error.message });
  }
};

// Reject user registration
const rejectUser = async (req, res) => {
  try {
    const { id } = req.params;
    // Delete user and related records
    await db.execute('DELETE FROM users WHERE id = ?', [id]);
    res.json({ message: 'User registration rejected' });
  } catch (error) {
    res.status(500).json({ message: 'Error rejecting user', error: error.message });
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

    // Notify all approved teachers and students
    const [users] = await db.execute(
      "SELECT id FROM users WHERE role IN ('teacher', 'student') AND approved = true"
    );
    for (const user of users) {
      await createNotification(
        user.id,
        'New Announcement',
        `Admin posted: ${title}`,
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

const deleteAnnouncement = async (req, res) => {
  try {
    const { id } = req.params;
    await db.execute('DELETE FROM announcements WHERE id = ?', [id]);
    res.json({ message: 'Announcement deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting announcement', error: error.message });
  }
};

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

// Exam Session Management
const createExamSession = async (req, res) => {
  try {
    const { name, class_id, exam_date, subjects } = req.body;

    const [result] = await db.execute(
      'INSERT INTO exam_sessions (name, class_id, exam_date, created_by) VALUES (?, ?, ?, ?)',
      [name, class_id, exam_date, req.user.id]
    );

    // Add subjects with their marks to exam session
    for (const subject of subjects) {
      await db.execute(
        'INSERT INTO exam_session_subjects (exam_session_id, subject_id, max_marks, pass_marks) VALUES (?, ?, ?, ?)',
        [result.insertId, subject.subject_id, subject.max_marks, subject.pass_marks]
      );
    }

    res.status(201).json({ message: 'Exam session created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error creating exam session', error: error.message });
  }
};

const getExamSessions = async (req, res) => {
  try {
    const [sessions] = await db.execute(`
      SELECT es.*, c.name as class_name, c.semester
      FROM exam_sessions es
      JOIN classes c ON es.class_id = c.id
      ORDER BY es.exam_date DESC
    `);
    res.json(sessions);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching exam sessions', error: error.message });
  }
};

const deleteExamSession = async (req, res) => {
  try {
    const { id } = req.params;
    await db.execute('DELETE FROM exam_sessions WHERE id = ?', [id]);
    res.json({ message: 'Exam session deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting exam session', error: error.message });
  }
};

module.exports = {
  createCourse, getCourses, updateCourse, deleteCourse,
  createClass, getClasses, updateClass, deleteClass,
  createSubject, getSubjects, updateSubject, deleteSubject,
  createTeacher, getTeachers, updateTeacher, deleteTeacher,
  createStudent, getStudents, updateStudent, deleteStudent,
  getDashboardStats, getPendingRegistrations, approveUser, rejectUser,
  createAnnouncement, getAnnouncements, deleteAnnouncement, markAnnouncementRead,
  createExamSession, getExamSessions, deleteExamSession
};