const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const express = require('express');
const attendanceRoutes = require('./routes/attendanceRoutes');
const studentRoutes = require('./routes/studentRoutes');
const { testConnection } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware to parse incoming JSON requests
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// Mount API routes
app.use('/api/attendance', attendanceRoutes);
app.use('/api/students', studentRoutes);

// Health check endpoints
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Attendance Register server is running' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Attendance Register server is running' });
});

app.listen(PORT, async () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  await testConnection();
});
