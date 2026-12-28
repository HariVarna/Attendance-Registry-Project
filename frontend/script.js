const dateInput = document.getElementById('attendance-date');
const presentCountEl = document.getElementById('present-count');
const absentCountEl = document.getElementById('absent-count');
const percentageEl = document.getElementById('attendance-percentage');
const attendanceBodyEl = document.getElementById('attendance-body');
const statusMessageEl = document.getElementById('status-message');

// Temporary fallback sample data used only if the backend API is unreachable
const SAMPLE_STUDENTS = [
  { id: 1, studentName: 'Aarav Sharma', studentCode: 'STU001', status: 'Present' },
  { id: 2, studentName: 'Priya Patel', studentCode: 'STU002', status: 'Absent' },
  { id: 3, studentName: 'Rohan Verma', studentCode: 'STU003', status: 'Present' },
  { id: 4, studentName: 'Sneha Nair', studentCode: 'STU004', status: 'Present' },
  { id: 5, studentName: 'Vikram Singh', studentCode: 'STU005', status: 'Absent' },
];

let currentStudents = [];
let usingSampleData = false;

function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function updateSummary(summary) {
  presentCountEl.textContent = `${summary.totalPresent} / ${summary.totalStudents}`;
  absentCountEl.textContent = String(summary.totalAbsent);
  percentageEl.textContent = `${summary.percentage}%`;
}

function calculateSummary(students) {
  const totalStudents = students.length;
  const totalPresent = students.filter((s) => s.status === 'Present').length;
  const totalAbsent = totalStudents - totalPresent;
  const percentage =
    totalStudents === 0 ? 0 : Number(((totalPresent / totalStudents) * 100).toFixed(2));
  return { totalStudents, totalPresent, totalAbsent, percentage };
}

function renderTable(students) {
  attendanceBodyEl.innerHTML = '';

  if (students.length === 0) {
    const emptyRow = document.createElement('tr');
    emptyRow.className = 'empty-row';
    const cell = document.createElement('td');
    cell.colSpan = 3;
    cell.textContent = 'No students found.';
    emptyRow.appendChild(cell);
    attendanceBodyEl.appendChild(emptyRow);
    return;
  }

  students.forEach((student) => {
    const row = document.createElement('tr');

    const nameCell = document.createElement('td');
    nameCell.textContent = student.studentName;

    const codeCell = document.createElement('td');
    codeCell.textContent = student.studentCode;

    const statusCell = document.createElement('td');
    const select = document.createElement('select');
    select.className = 'status-select';
    select.setAttribute('aria-label', `Attendance status for ${student.studentName}`);

    ['Present', 'Absent'].forEach((optionValue) => {
      const option = document.createElement('option');
      option.value = optionValue;
      option.textContent = optionValue;
      if (student.status === optionValue) {
        option.selected = true;
      }
      select.appendChild(option);
    });

    select.addEventListener('change', (event) => {
      handleStatusChange(student.id, event.target.value, select);
    });

    statusCell.appendChild(select);
    row.appendChild(nameCell);
    row.appendChild(codeCell);
    row.appendChild(statusCell);
    attendanceBodyEl.appendChild(row);
  });
}

async function loadAttendance(date) {
  statusMessageEl.textContent = 'Loading attendance...';

  try {
    const response = await fetch(`/api/attendance?date=${encodeURIComponent(date)}`);
    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();
    usingSampleData = false;
    currentStudents = data.students || [];
    updateSummary(data.summary || calculateSummary(currentStudents));
    renderTable(currentStudents);
    statusMessageEl.textContent = '';
  } catch (error) {
    // Fallback to temporary sample data so layout remains testable without MySQL
    usingSampleData = true;
    currentStudents = SAMPLE_STUDENTS.map((s) => ({ ...s }));
    updateSummary(calculateSummary(currentStudents));
    renderTable(currentStudents);
    statusMessageEl.textContent = 'Showing sample data (database unavailable).';
  }
}

async function handleStatusChange(studentId, newStatus, selectEl) {
  const date = dateInput.value;

  if (usingSampleData) {
    currentStudents = currentStudents.map((s) =>
      s.id === studentId ? { ...s, status: newStatus } : s
    );
    updateSummary(calculateSummary(currentStudents));
    return;
  }

  selectEl.disabled = true;
  statusMessageEl.textContent = 'Saving...';

  try {
    const response = await fetch(`/api/attendance/${studentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus, date }),
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    await loadAttendance(date);
  } catch (error) {
    statusMessageEl.textContent = 'Failed to update attendance.';
    await loadAttendance(date);
  } finally {
    selectEl.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const today = getTodayDate();
  dateInput.value = today;
  loadAttendance(today);

  dateInput.addEventListener('change', () => {
    if (dateInput.value) {
      loadAttendance(dateInput.value);
    }
  });
});
