const db = require('../config/database');

/**
 * PERFORMANCE CALCULATION ALGORITHM
 *
 * Uses a Credit-Weighted GPA model:
 *
 * 1. Each subject contributes to the score proportional to its credit hours.
 * 2. Exam marks are converted to a Grade Point (0-4 scale) per subject.
 * 3. Assignment score adds a bonus (up to 5 points) to the final score.
 * 4. Attendance below 75% applies a penalty deduction.
 * 5. Final score is mapped to a performance category.
 *
 * Formula:
 *   Credit-Weighted Score = SUM(subject_percentage * credits) / SUM(credits)
 *   Assignment Bonus      = (approvedSubmissions / totalAssignments) * 5
 *   Attendance Penalty    = attendance < 75% ? (75 - attendance%) * 0.5 : 0
 *   Overall Score         = Credit-Weighted Score + Assignment Bonus - Attendance Penalty
 *
 * Grade Point Scale:
 *   90-100 => A+ (4.0)
 *   80-89  => A  (3.7)
 *   70-79  => B+ (3.3)
 *   60-69  => B  (3.0)
 *   50-59  => C  (2.0)
 *   <50    => F  (0.0)
 */

const toGradePoint = (percentage) => {
  if (percentage >= 90) return 4.0;
  if (percentage >= 80) return 3.7;
  if (percentage >= 70) return 3.3;
  if (percentage >= 60) return 3.0;
  if (percentage >= 50) return 2.0;
  return 0.0;
};

const toGradeLetter = (percentage) => {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  return 'F';
};

const calculatePerformanceScore = async (studentId, semester) => {
  try {
    // Step 1: Get per-subject exam marks with credit hours
    const [subjectMarks] = await db.execute(`
      SELECT
        s.id as subject_id,
        s.name as subject_name,
        s.credits,
        AVG((m.marks_obtained / m.max_marks) * 100) as subject_percentage
      FROM marks m
      JOIN subjects s ON m.subject_id = s.id
      JOIN exam_sessions es ON m.exam_session_id = es.id
      JOIN classes c ON es.class_id = c.id
      WHERE m.student_id = ? AND c.semester = ?
      GROUP BY s.id, s.name, s.credits
    `, [studentId, semester]);

    // Step 2: Credit-weighted score calculation
    let totalWeightedScore = 0;
    let totalCredits = 0;
    let gpa = 0;

    if (subjectMarks.length > 0) {
      for (const subject of subjectMarks) {
        const credits = subject.credits || 3;
        const pct = parseFloat(subject.subject_percentage) || 0;
        totalWeightedScore += pct * credits;
        totalCredits += credits;
        gpa += toGradePoint(pct) * credits;
      }
    }

    const examAveragePercentage = totalCredits > 0
      ? totalWeightedScore / totalCredits
      : 0;

    const gpaScore = totalCredits > 0
      ? Math.round((gpa / totalCredits) * 100) / 100
      : 0;

    // Step 3: Attendance percentage
    const [attendanceData] = await db.execute(`
      SELECT
        COUNT(*) as total_classes,
        SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_classes
      FROM attendance a
      JOIN students s ON a.student_id = s.id
      JOIN classes c ON s.class_id = c.id
      WHERE a.student_id = ? AND c.semester = ?
    `, [studentId, semester]);

    const attendancePercentage = attendanceData[0].total_classes > 0
      ? (attendanceData[0].present_classes / attendanceData[0].total_classes) * 100
      : 0;

    // Step 4: Assignment completion (only approved submissions count)
    const [assignmentData] = await db.execute(`
      SELECT
        COUNT(DISTINCT a.id) as total_assignments,
        COUNT(DISTINCT asub.id) as completed_assignments
      FROM assignments a
      JOIN students s ON s.class_id = a.class_id
      LEFT JOIN assignment_submissions asub
        ON a.id = asub.assignment_id AND asub.student_id = s.id AND asub.status = 'approved'
      WHERE s.id = ?
    `, [studentId]);

    const assignmentCompletionPercentage = assignmentData[0].total_assignments > 0
      ? (assignmentData[0].completed_assignments / assignmentData[0].total_assignments) * 100
      : 0;

    // Step 5: Apply assignment bonus (max +5 points)
    const assignmentBonus = (assignmentCompletionPercentage / 100) * 5;

    // Step 6: Apply attendance penalty if below 75%
    const attendancePenalty = attendancePercentage < 75
      ? (75 - attendancePercentage) * 0.5
      : 0;

    // Step 7: Final overall score
    const rawScore = examAveragePercentage + assignmentBonus - attendancePenalty;
    const overallScore = Math.min(100, Math.max(0, rawScore));

    // Step 8: Performance category
    let performanceCategory;
    if (overallScore >= 85) {
      performanceCategory = 'Excellent';
    } else if (overallScore >= 70) {
      performanceCategory = 'Good';
    } else if (overallScore >= 50) {
      performanceCategory = 'Average';
    } else {
      performanceCategory = 'At Risk';
    }

    // Persist to performance_scores table
    await db.execute(`
      INSERT INTO performance_scores
      (student_id, semester, attendance_percentage, assignment_completion_percentage,
       exam_average_percentage, overall_score, performance_category)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
      attendance_percentage = VALUES(attendance_percentage),
      assignment_completion_percentage = VALUES(assignment_completion_percentage),
      exam_average_percentage = VALUES(exam_average_percentage),
      overall_score = VALUES(overall_score),
      performance_category = VALUES(performance_category),
      calculated_at = CURRENT_TIMESTAMP
    `, [studentId, semester, attendancePercentage, assignmentCompletionPercentage,
        examAveragePercentage, overallScore, performanceCategory]);

    return {
      attendancePercentage:            Math.round(attendancePercentage * 100) / 100,
      assignmentCompletionPercentage:  Math.round(assignmentCompletionPercentage * 100) / 100,
      examAveragePercentage:           Math.round(examAveragePercentage * 100) / 100,
      overallScore:                    Math.round(overallScore * 100) / 100,
      gpa:                             gpaScore,
      gradeLetter:                     toGradeLetter(overallScore),
      performanceCategory,
      subjectBreakdown: subjectMarks.map(s => ({
        subject: s.subject_name,
        credits: s.credits,
        percentage: Math.round(s.subject_percentage * 100) / 100,
        grade: toGradeLetter(s.subject_percentage),
        gradePoint: toGradePoint(s.subject_percentage)
      }))
    };
  } catch (error) {
    console.error('Error calculating performance score:', error);
    throw error;
  }
};

const calculateAllStudentsPerformance = async (classId, semester) => {
  try {
    const [students] = await db.execute(
      'SELECT id FROM students WHERE class_id = ?',
      [classId]
    );

    const results = [];
    for (const student of students) {
      const performance = await calculatePerformanceScore(student.id, semester);
      results.push({ studentId: student.id, ...performance });
    }
    return results;
  } catch (error) {
    console.error('Error calculating all students performance:', error);
    throw error;
  }
};

const calculateTeacherStudentsPerformance = async (teacherId, semester) => {
  try {
    const [students] = await db.execute(`
      SELECT DISTINCT s.id
      FROM students s
      JOIN classes c ON s.class_id = c.id
      JOIN class_subjects cs ON c.id = cs.class_id
      WHERE cs.teacher_id = ?
    `, [teacherId]);

    const results = [];
    for (const student of students) {
      const performance = await calculateTeacherSpecificPerformance(student.id, teacherId, semester);
      results.push({ studentId: student.id, ...performance });
    }
    return results;
  } catch (error) {
    console.error('Error calculating teacher students performance:', error);
    throw error;
  }
};

const calculateTeacherSpecificPerformance = async (studentId, teacherId, semester) => {
  try {
    // Per-subject marks scoped to teacher's subjects only
    const [subjectMarks] = await db.execute(`
      SELECT
        s.id as subject_id,
        s.name as subject_name,
        s.credits,
        AVG((m.marks_obtained / m.max_marks) * 100) as subject_percentage
      FROM marks m
      JOIN subjects s ON m.subject_id = s.id
      JOIN class_subjects cs ON s.id = cs.subject_id AND cs.teacher_id = ?
      WHERE m.student_id = ?
      GROUP BY s.id, s.name, s.credits
    `, [teacherId, studentId]);

    let totalWeightedScore = 0;
    let totalCredits = 0;
    let gpa = 0;

    for (const subject of subjectMarks) {
      const credits = subject.credits || 3;
      const pct = parseFloat(subject.subject_percentage) || 0;
      totalWeightedScore += pct * credits;
      totalCredits += credits;
      gpa += toGradePoint(pct) * credits;
    }

    const examAveragePercentage = totalCredits > 0 ? totalWeightedScore / totalCredits : 0;
    const gpaScore = totalCredits > 0 ? Math.round((gpa / totalCredits) * 100) / 100 : 0;

    // Attendance scoped to teacher's subjects
    const [attendanceData] = await db.execute(`
      SELECT
        COUNT(*) as total_classes,
        SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_classes
      FROM attendance a
      JOIN subjects sub ON a.subject_id = sub.id
      JOIN class_subjects cs ON sub.id = cs.subject_id AND cs.teacher_id = ?
      WHERE a.student_id = ?
    `, [teacherId, studentId]);

    const attendancePercentage = attendanceData[0].total_classes > 0
      ? (attendanceData[0].present_classes / attendanceData[0].total_classes) * 100
      : 0;

    // Assignments scoped to teacher's subjects
    const [assignmentData] = await db.execute(`
      SELECT
        COUNT(DISTINCT a.id) as total_assignments,
        COUNT(DISTINCT asub.id) as completed_assignments
      FROM assignments a
      JOIN subjects sub ON a.subject_id = sub.id
      JOIN class_subjects cs ON sub.id = cs.subject_id AND cs.teacher_id = ?
      LEFT JOIN assignment_submissions asub
        ON a.id = asub.assignment_id AND asub.student_id = ? AND asub.status = 'approved'
      WHERE a.class_id IN (
        SELECT DISTINCT c.id FROM classes c
        JOIN class_subjects cs2 ON c.id = cs2.class_id WHERE cs2.teacher_id = ?
      )
    `, [teacherId, studentId, teacherId]);

    const assignmentCompletionPercentage = assignmentData[0].total_assignments > 0
      ? (assignmentData[0].completed_assignments / assignmentData[0].total_assignments) * 100
      : 0;

    const assignmentBonus = (assignmentCompletionPercentage / 100) * 5;
    const attendancePenalty = attendancePercentage < 75
      ? (75 - attendancePercentage) * 0.5
      : 0;

    const rawScore = examAveragePercentage + assignmentBonus - attendancePenalty;
    const overallScore = Math.min(100, Math.max(0, rawScore));

    let performanceCategory;
    if (overallScore >= 85)      performanceCategory = 'Excellent';
    else if (overallScore >= 70) performanceCategory = 'Good';
    else if (overallScore >= 50) performanceCategory = 'Average';
    else                         performanceCategory = 'At Risk';

    return {
      attendancePercentage:           Math.round(attendancePercentage * 100) / 100,
      assignmentCompletionPercentage: Math.round(assignmentCompletionPercentage * 100) / 100,
      examAveragePercentage:          Math.round(examAveragePercentage * 100) / 100,
      overallScore:                   Math.round(overallScore * 100) / 100,
      gpa:                            gpaScore,
      gradeLetter:                    toGradeLetter(overallScore),
      performanceCategory,
      subjectBreakdown: subjectMarks.map(s => ({
        subject: s.subject_name,
        credits: s.credits,
        percentage: Math.round(s.subject_percentage * 100) / 100,
        grade: toGradeLetter(s.subject_percentage),
        gradePoint: toGradePoint(s.subject_percentage)
      }))
    };
  } catch (error) {
    console.error('Error calculating teacher-specific performance:', error);
    throw error;
  }
};

module.exports = {
  calculatePerformanceScore,
  calculateAllStudentsPerformance,
  calculateTeacherStudentsPerformance
};
