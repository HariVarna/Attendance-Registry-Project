-- Create the database
CREATE DATABASE IF NOT EXISTS attendance_db;
USE attendance_db;

-- 1. Students table
CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_name VARCHAR(100) NOT NULL,
  student_code VARCHAR(30) NOT NULL UNIQUE
);

-- 2. Attendance table
CREATE TABLE IF NOT EXISTS attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  attendance_date DATE NOT NULL,
  status ENUM('Present', 'Absent') NOT NULL DEFAULT 'Absent',
  CONSTRAINT fk_attendance_student
    FOREIGN KEY (student_id) REFERENCES students(id)
    ON DELETE CASCADE,
  CONSTRAINT unique_student_date
    UNIQUE (student_id, attendance_date)
);

-- Insert 5 sample students for testing
INSERT IGNORE INTO students (student_name, student_code) VALUES
  ('Aarav Sharma', 'STU001'),
  ('Priya Patel', 'STU002'),
  ('Rohan Verma', 'STU003'),
  ('Sneha Nair', 'STU004'),
  ('Vikram Singh', 'STU005');
