const { pool } = require('../config/db');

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

module.exports = {
  addStudent,
};
