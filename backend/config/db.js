const mysql = require('mysql2');

// Validate required database environment variables without exposing any secrets
const requiredVars = ['DB_HOST', 'DB_USER', 'DB_NAME'];
const missingVars = requiredVars.filter((name) => !process.env[name]);

if (process.env.DB_PASSWORD === undefined) {
  missingVars.push('DB_PASSWORD');
}

if (missingVars.length > 0) {
  console.error(
    `Missing required database configuration in .env: ${missingVars.join(', ')}. ` +
      'Please check .env.example and update your .env file.'
  );
}

const dbPort = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306;

// Create a MySQL connection pool using .env values directly (no silent fallbacks)
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: dbPort,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const promisePool = pool.promise();

// Reusable helper to verify database connectivity and handle errors clearly
async function testConnection() {
  if (missingVars.length > 0) {
    console.error(
      `Cannot connect to MySQL: missing environment variable(s): ${missingVars.join(', ')}.`
    );
    return false;
  }

  try {
    const connection = await promisePool.getConnection();
    console.log('Connected to MySQL database successfully.');
    connection.release();
    return true;
  } catch (error) {
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error(
        `Database authentication failed for user '${process.env.DB_USER}' at '${process.env.DB_HOST}:${dbPort}'. ` +
          'Please verify DB_USER and DB_PASSWORD in your .env file.'
      );
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.error(
        `Database '${process.env.DB_NAME}' does not exist. ` +
          'Please run backend/config/schema.sql in MySQL first.'
      );
    } else {
      console.error('Database connection failed:', error.message || error.code || error);
    }
    return false;
  }
}

module.exports = {
  pool: promisePool,
  testConnection,
};
