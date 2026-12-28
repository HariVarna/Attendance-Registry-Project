# Student Attendance Register

A simple, beginner-friendly Student Attendance Register web application built with HTML, CSS, Vanilla JavaScript, Node.js, Express.js, and MySQL.

## Features

- View all students and their attendance status (`Present` or `Absent`) for any selected date.
- Real-time attendance summary cards (**Present**, **Absent**, and **Attendance Percentage**) calculated by the backend.
- Update a student's attendance status directly from the table.
- Add new students via a modal popup with duplicate Student ID validation.
- Select and delete one or more students (along with their attendance records using a MySQL transaction).
- Minimal monochrome interface, responsive on desktop and mobile.

## Tech Stack

- **Frontend:** HTML, CSS, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MySQL (`mysql2`)
- **Configuration:** `dotenv`
- **API Testing:** Postman

## Project Structure

```text
Attendance-Registry-Project/
  backend/
    config/
      db.js
      schema.sql
    controllers/
      attendanceController.js
      studentController.js
    routes/
      attendanceRoutes.js
      studentRoutes.js
    server.js
  frontend/
    index.html
    script.js
    style.css
  .env
  .env.example
  .gitignore
  package.json
  README.md
```

## Setup & Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` (if `.env` does not already exist) and update it with your MySQL credentials:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_actual_mysql_password
DB_NAME=attendance_db
```

### 3. Set Up the MySQL Database

Run `backend/config/schema.sql` in MySQL Workbench or the MySQL CLI to create the `attendance_db` database, the `students` and `attendance` tables, and the initial sample students:

```sql
SOURCE backend/config/schema.sql;
```

### 4. Start the Application

```bash
npm start
```

Open `http://localhost:5000` in your browser.

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Check whether the server is running |
| `GET` | `/api/attendance?date=YYYY-MM-DD` | Fetch all students, their status for the date, and summary counts |
| `PATCH` | `/api/attendance/:studentId` | Mark a student `Present` or `Absent` for a date |
| `GET` | `/api/students` | Fetch all students |
| `POST` | `/api/students` | Add a new student (`studentName`, `studentCode`) |
| `DELETE` | `/api/students/:studentId` | Delete a student and their attendance records |
