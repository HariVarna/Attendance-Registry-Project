const mysql = require('mysql2');

// Create a MySQL connection pool using environment variables from .env
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'attendance_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const promisePool = pool.promise();

// Reusable helper to verify database connectivity and handle errors cleanly
async function testConnection() {
  try {
    const connection = await promisePool.getConnection();
    console.log('Connected to MySQL database successfully.');
    connection.release();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error.message || error.code || error);
    return false;
  }
}

module.exports = {
  pool: promisePool,
  testConnection,
};
