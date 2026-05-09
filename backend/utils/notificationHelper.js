const db = require('../config/database');

const createNotification = async (userId, title, message, type) => {
  try {
    await db.execute(
      'INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)',
      [userId, title, message, type]
    );
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

const createNotificationForTeachers = async (studentId, title, message, type) => {
  try {
    // Get teachers who teach subjects to this student's class
    const [teachers] = await db.execute(`
      SELECT DISTINCT t.user_id
      FROM teachers t
      JOIN class_subjects cs ON t.id = cs.teacher_id
      JOIN students s ON cs.class_id = s.class_id
      WHERE s.id = ?
    `, [studentId]);

    for (const teacher of teachers) {
      await createNotification(teacher.user_id, title, message, type);
    }
  } catch (error) {
    console.error('Error creating notifications for teachers:', error);
  }
};

const createNotificationForSubjectTeacher = async (studentId, subjectId, title, message, type) => {
  try {
    // Get only the teacher who teaches this specific subject to this student's class
    const [teachers] = await db.execute(`
      SELECT DISTINCT t.user_id
      FROM teachers t
      JOIN class_subjects cs ON t.id = cs.teacher_id
      JOIN students s ON cs.class_id = s.class_id
      WHERE s.id = ? AND cs.subject_id = ?
    `, [studentId, subjectId]);

    for (const teacher of teachers) {
      await createNotification(teacher.user_id, title, message, type);
    }
  } catch (error) {
    console.error('Error creating notification for subject teacher:', error);
  }
};

const createNotificationForStudents = async (teacherId, title, message, type, classId = null) => {
  try {
    let students;
    if (classId) {
      // Notify students in specific class
      [students] = await db.execute(`
        SELECT s.user_id
        FROM students s
        WHERE s.class_id = ?
      `, [classId]);
    } else {
      // Notify all students taught by this teacher
      [students] = await db.execute(`
        SELECT DISTINCT s.user_id
        FROM students s
        JOIN class_subjects cs ON s.class_id = cs.class_id
        JOIN teachers t ON cs.teacher_id = t.id
        WHERE t.user_id = ?
      `, [teacherId]);
    }

    for (const student of students) {
      await createNotification(student.user_id, title, message, type);
    }
  } catch (error) {
    console.error('Error creating notifications for students:', error);
  }
};

module.exports = {
  createNotification,
  createNotificationForTeachers,
  createNotificationForStudents,
  createNotificationForSubjectTeacher
};