const express = require('express');
const router = express.Router();
const { addStudent, deleteStudent } = require('../controllers/studentController');

router.post('/', addStudent);
router.delete('/:studentId', deleteStudent);

module.exports = router;
