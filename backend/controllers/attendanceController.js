const { pool } = require('../config/db');

// Helper to validate YYYY-MM-DD date format and calendar validity
function isValidDate(dateString) {
  if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false;
  }
  const date = new Date(`${dateString}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateString;
}

// GET /api/attendance?date=YYYY-MM-DD
async function getAttendance(req, res) {
  try {
    const { date } = req.query;

    if (!date || !isValidDate(date)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid date in YYYY-MM-DD format.',
      });
    }

    const sql = `
      SELECT
        s.id,
        s.student_name AS studentName,
        s.student_code AS studentCode,
        COALESCE(a.status, 'Absent') AS status
      FROM students s
      LEFT JOIN attendance a
        ON s.id = a.student_id AND a.attendance_date = ?
      ORDER BY s.id ASC
    `;

    const [rows] = await pool.query(sql, [date]);

    const totalStudents = rows.length;
    const totalPresent = rows.filter((student) => student.status === 'Present').length;
    const totalAbsent = totalStudents - totalPresent;
    const percentage =
      totalStudents === 0 ? 0 : Number(((totalPresent / totalStudents) * 100).toFixed(2));

    return res.status(200).json({
      success: true,
      summary: {
        totalStudents,
        totalPresent,
        totalAbsent,
        percentage,
      },
      students: rows,
    });
  } catch (error) {
    console.error('Error fetching attendance:', error.message || error.code || error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance.',
    });
  }
}

// PATCH /api/attendance/:studentId
async function updateAttendance(req, res) {
  try {
    const studentId = Number(req.params.studentId);
    const { status, date } = req.body;

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student ID.',
      });
    }

    if (status !== 'Present' && status !== 'Absent') {
      return res.status(400).json({
        success: false,
        message: 'Status must be either "Present" or "Absent".',
      });
    }

    if (!date || !isValidDate(date)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid date in YYYY-MM-DD format.',
      });
    }

    // Verify that the student exists
    const [students] = await pool.query('SELECT id FROM students WHERE id = ?', [studentId]);
    if (students.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.',
      });
    }

    // Insert new record or update existing one for the same student and date
    const sql = `
      INSERT INTO attendance (student_id, attendance_date, status)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE status = VALUES(status)
    `;

    await pool.query(sql, [studentId, date, status]);

    return res.status(200).json({
      success: true,
      message: 'Attendance updated successfully.',
      attendance: {
        studentId,
        date,
        status,
      },
    });
  } catch (error) {
    console.error('Error updating attendance:', error.message || error.code || error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update attendance.',
    });
  }
}

module.exports = {
  getAttendance,
  updateAttendance,
};
