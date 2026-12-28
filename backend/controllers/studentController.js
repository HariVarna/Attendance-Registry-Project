const { pool } = require('../config/db');

// GET /api/students
async function getStudents(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, student_name, student_code FROM students ORDER BY id ASC'
    );
    return res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching students:', error.message || error.code || error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch students.',
    });
  }
}

// POST /api/students
async function addStudent(req, res) {
  try {
    const rawName = req.body.studentName;
    const rawCode = req.body.studentCode;

    const studentName = typeof rawName === 'string' ? rawName.trim() : '';
    const studentCode = typeof rawCode === 'string' ? rawCode.trim() : '';

    if (!studentName || !studentCode) {
      return res.status(400).json({
        success: false,
        message: 'Both studentName and studentCode are required.',
      });
    }

    if (studentName.length > 100 || studentCode.length > 30) {
      return res.status(400).json({
        success: false,
        message: 'studentName (max 100 chars) or studentCode (max 30 chars) is too long.',
      });
    }

    // Check for duplicate student code
    const [existing] = await pool.query(
      'SELECT id FROM students WHERE student_code = ?',
      [studentCode]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Student code already exists.',
      });
    }

    const [result] = await pool.query(
      'INSERT INTO students (student_name, student_code) VALUES (?, ?)',
      [studentName, studentCode]
    );

    return res.status(201).json({
      success: true,
      message: 'Student added successfully.',
      student: {
        id: result.insertId,
        studentName,
        studentCode,
      },
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Student code already exists.',
      });
    }

    console.error('Error adding student:', error.message || error.code || error);
    return res.status(500).json({
      success: false,
      message: 'Failed to add student.',
    });
  }
}

// DELETE /api/students/:studentId
async function deleteStudent(req, res) {
  let connection;

  try {
    const studentId = Number(req.params.studentId);

    if (!Number.isInteger(studentId) || studentId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student ID.',
      });
    }

    connection = await pool.getConnection();

    // Check whether the student exists
    const [students] = await connection.query(
      'SELECT id, student_name AS studentName, student_code AS studentCode FROM students WHERE id = ?',
      [studentId]
    );

    if (students.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Student not found.',
      });
    }

    // Use a transaction so attendance records and student record are deleted together
    await connection.beginTransaction();
    await connection.query('DELETE FROM attendance WHERE student_id = ?', [studentId]);
    await connection.query('DELETE FROM students WHERE id = ?', [studentId]);
    await connection.commit();

    return res.status(200).json({
      success: true,
      message: 'Student deleted successfully.',
      deletedStudent: students[0],
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (_) {
        // Ignore rollback error
      }
    }

    console.error('Error deleting student:', error.message || error.code || error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete student.',
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

module.exports = {
  getStudents,
  addStudent,
  deleteStudent,
};
