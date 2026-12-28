const dateInput = document.getElementById('attendance-date');
const presentCountEl = document.getElementById('present-count');
const absentCountEl = document.getElementById('absent-count');
const percentageEl = document.getElementById('attendance-percentage');
const attendanceBodyEl = document.getElementById('attendance-body');
const statusMessageEl = document.getElementById('status-message');

// Track in-flight status updates per student to prevent duplicate requests
const updatingStudents = new Set();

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
      handleStatusChange(student.id, event.target.value, student.status, select);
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
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || `Server returned ${response.status}`);
    }

    updateSummary(data.summary);
    renderTable(data.students);
    statusMessageEl.textContent = '';
  } catch (error) {
    updateSummary({ totalPresent: 0, totalStudents: 0, totalAbsent: 0, percentage: 0 });
    renderTable([]);
    statusMessageEl.textContent = `Error: ${error.message || 'Failed to load attendance.'}`;
  }
}

async function handleStatusChange(studentId, newStatus, previousStatus, selectEl) {
  if (newStatus === previousStatus || updatingStudents.has(studentId)) {
    return;
  }

  const date = dateInput.value;
  updatingStudents.add(studentId);
  selectEl.disabled = true;
  statusMessageEl.textContent = 'Updating attendance...';

  try {
    const response = await fetch(`/api/attendance/${studentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus, date }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || `Server returned ${response.status}`);
    }

    await loadAttendance(date);
  } catch (error) {
    selectEl.value = previousStatus;
    statusMessageEl.textContent = `Error: ${error.message || 'Failed to update attendance.'}`;
  } finally {
    updatingStudents.delete(studentId);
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
