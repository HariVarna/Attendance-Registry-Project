const express = require('express');
const router = express.Router();
const { getAttendance, updateAttendance } = require('../controllers/attendanceController');

router.get('/', getAttendance);
router.patch('/:studentId', updateAttendance);

module.exports = router;
