const dateInput = document.getElementById('attendance-date');
const presentCountEl = document.getElementById('present-count');
const absentCountEl = document.getElementById('absent-count');
const percentageEl = document.getElementById('attendance-percentage');
const tableHeaderRowEl = document.getElementById('table-header-row');
const attendanceBodyEl = document.getElementById('attendance-body');
const statusMessageEl = document.getElementById('status-message');

const openAddModalBtn = document.getElementById('open-add-modal-btn');
const addStudentModal = document.getElementById('add-student-modal');
const addStudentForm = document.getElementById('add-student-form');
const newStudentNameInput = document.getElementById('new-student-name');
const newStudentCodeInput = document.getElementById('new-student-code');
const modalErrorEl = document.getElementById('modal-error');
const cancelAddBtn = document.getElementById('cancel-add-btn');
const submitAddBtn = document.getElementById('submit-add-btn');

const deleteModeBtn = document.getElementById('delete-mode-btn');
const deleteSelectedBtn = document.getElementById('delete-selected-btn');
const cancelDeleteBtn = document.getElementById('cancel-delete-btn');

// Track in-flight status updates per student to prevent duplicate requests
const updatingStudents = new Set();

let currentStudents = [];
let isDeleteMode = false;
const selectedStudentIds = new Set();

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

function renderTableHeader() {
  tableHeaderRowEl.innerHTML = '';

  if (isDeleteMode) {
    const selectTh = document.createElement('th');
    selectTh.scope = 'col';
    selectTh.className = 'select-col';
    selectTh.textContent = 'Select';
    tableHeaderRowEl.appendChild(selectTh);
  }

  ['Student Name', 'Student ID', 'Status'].forEach((label) => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = label;
    tableHeaderRowEl.appendChild(th);
  });
}

function renderTable(students) {
  renderTableHeader();
  attendanceBodyEl.innerHTML = '';

  if (students.length === 0) {
    const emptyRow = document.createElement('tr');
    emptyRow.className = 'empty-row';
    const cell = document.createElement('td');
    cell.colSpan = isDeleteMode ? 4 : 3;
    cell.textContent = 'No students found.';
    emptyRow.appendChild(cell);
    attendanceBodyEl.appendChild(emptyRow);
    return;
  }

  students.forEach((student) => {
    const row = document.createElement('tr');

    if (isDeleteMode) {
      const selectCell = document.createElement('td');
      selectCell.className = 'select-col';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'row-checkbox';
      checkbox.checked = selectedStudentIds.has(student.id);
      checkbox.setAttribute('aria-label', `Select ${student.studentName}`);

      checkbox.addEventListener('change', (event) => {
        if (event.target.checked) {
          selectedStudentIds.add(student.id);
        } else {
          selectedStudentIds.delete(student.id);
        }
      });

      selectCell.appendChild(checkbox);
      row.appendChild(selectCell);
    }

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

async function loadAttendance(date, successMessage = '') {
  statusMessageEl.textContent = 'Loading attendance...';

  try {
    const response = await fetch(`/api/attendance?date=${encodeURIComponent(date)}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || `Server returned ${response.status}`);
    }

    currentStudents = data.students;
    updateSummary(data.summary);
    renderTable(currentStudents);
    statusMessageEl.textContent = successMessage;
  } catch (error) {
    currentStudents = [];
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

function openAddModal() {
  addStudentForm.reset();
  modalErrorEl.textContent = '';
  addStudentModal.hidden = false;
  newStudentNameInput.focus();
}

function closeAddModal() {
  addStudentModal.hidden = true;
  addStudentForm.reset();
  modalErrorEl.textContent = '';
}

async function handleAddStudentSubmit(event) {
  event.preventDefault();

  const studentName = newStudentNameInput.value.trim();
  const studentCode = newStudentCodeInput.value.trim();

  if (!studentName || !studentCode) {
    modalErrorEl.textContent = 'Please enter both Student Name and Student ID.';
    return;
  }

  modalErrorEl.textContent = '';
  submitAddBtn.disabled = true;
  cancelAddBtn.disabled = true;
  submitAddBtn.textContent = 'Adding...';

  try {
    const response = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentName, studentCode }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Failed to add student.');
    }

    closeAddModal();
    await loadAttendance(dateInput.value, 'Student added successfully.');
  } catch (error) {
    modalErrorEl.textContent = error.message || 'Failed to add student.';
  } finally {
    submitAddBtn.disabled = false;
    cancelAddBtn.disabled = false;
    submitAddBtn.textContent = 'Add Student';
  }
}

function setDeleteMode(active) {
  isDeleteMode = active;
  selectedStudentIds.clear();
  deleteModeBtn.hidden = active;
  deleteSelectedBtn.hidden = !active;
  cancelDeleteBtn.hidden = !active;
  renderTable(currentStudents);
}

async function handleDeleteSelected() {
  if (selectedStudentIds.size === 0) {
    statusMessageEl.textContent = 'Please select at least one student to delete.';
    return;
  }

  const count = selectedStudentIds.size;
  const confirmed = window.confirm(
    `Are you sure you want to delete ${count} selected student(s) and their attendance records?`
  );

  if (!confirmed) {
    return;
  }

  deleteSelectedBtn.disabled = true;
  cancelDeleteBtn.disabled = true;
  statusMessageEl.textContent = 'Deleting selected student(s)...';

  try {
    for (const studentId of selectedStudentIds) {
      const response = await fetch(`/api/students/${studentId}`, {
        method: 'DELETE',
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || `Failed to delete student ${studentId}.`);
      }
    }

    setDeleteMode(false);
    await loadAttendance(dateInput.value, 'Selected student(s) deleted successfully.');
  } catch (error) {
    statusMessageEl.textContent = `Error: ${error.message || 'Failed to delete student(s).'}`;
  } finally {
    deleteSelectedBtn.disabled = false;
    cancelDeleteBtn.disabled = false;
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

  openAddModalBtn.addEventListener('click', openAddModal);
  cancelAddBtn.addEventListener('click', closeAddModal);
  addStudentForm.addEventListener('submit', handleAddStudentSubmit);

  deleteModeBtn.addEventListener('click', () => setDeleteMode(true));
  cancelDeleteBtn.addEventListener('click', () => setDeleteMode(false));
  deleteSelectedBtn.addEventListener('click', handleDeleteSelected);
});
