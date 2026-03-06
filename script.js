// ==================== DATA STRUCTURE ====================
// Users: { id, name, email, username, password, role: 'teacher'|'student', rollNumber? }
// Classes: { id, name, code, teacherId, students: [], createdAt }
// Attendance: stored in class.students[].attendance: { date: 'status' }

let users = [];
let classes = [];
let currentUser = null;
let currentClass = null;
let currentDate = new Date().toISOString().split('T')[0];

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    loadData();
    checkAuth();
    updateRegisterForm();
    
    // Show/hide roll number field based on user type
    document.getElementById('registerUserType').addEventListener('change', updateRegisterForm);
});

function updateRegisterForm() {
    const userType = document.getElementById('registerUserType').value;
    const rollGroup = document.getElementById('studentRollGroup');
    if (userType === 'student') {
        rollGroup.style.display = 'block';
    } else {
        rollGroup.style.display = 'none';
    }
}

// ==================== AUTHENTICATION ====================
function checkAuth() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            showMainApp();
        } catch (e) {
            console.error('Error loading user session:', e);
            logout();
        }
    } else {
        showLoginScreen();
    }
}

function showLoginScreen() {
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('mainApp').style.display = 'none';
    currentUser = null;
    localStorage.removeItem('currentUser');
}

function showMainApp() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('mainApp').style.display = 'block';
    initializeApp();
}

function switchLoginTab(tab) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const tabs = document.querySelectorAll('.tab-btn');
    
    tabs.forEach(t => t.classList.remove('active'));
    
    if (tab === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        tabs[0].classList.add('active');
    } else {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        tabs[1].classList.add('active');
    }
    
    // Clear errors
    document.getElementById('loginError').textContent = '';
    document.getElementById('registerError').textContent = '';
}

function handleLogin() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const userType = document.getElementById('loginUserType').value;
    const errorEl = document.getElementById('loginError');
    
    if (!email || !password) {
        errorEl.textContent = 'Please fill in all fields';
        return;
    }
    
    const user = users.find(u => 
        (u.email === email || u.username === email) && 
        u.password === password && 
        u.role === userType
    );
    
    if (user) {
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        showMainApp();
    } else {
        errorEl.textContent = 'Invalid credentials or user type mismatch';
    }
}

function handleRegister() {
    const name = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const username = document.getElementById('registerUsername').value.trim();
    const password = document.getElementById('registerPassword').value;
    const userType = document.getElementById('registerUserType').value;
    const rollNumber = document.getElementById('registerRollNumber').value.trim();
    const errorEl = document.getElementById('registerError');
    
    // Validation
    if (!name || !email || !username || !password) {
        errorEl.textContent = 'Please fill in all required fields';
        return;
    }
    
    if (userType === 'student' && !rollNumber) {
        errorEl.textContent = 'Roll number is required for students';
        return;
    }
    
    // Check if username or email already exists
    if (users.some(u => u.username === username)) {
        errorEl.textContent = 'Username already exists';
        return;
    }
    
    if (users.some(u => u.email === email)) {
        errorEl.textContent = 'Email already exists';
        return;
    }
    
    if (userType === 'student' && users.some(u => u.rollNumber === rollNumber)) {
        errorEl.textContent = 'Roll number already exists';
        return;
    }
    
    // Create user
    const newUser = {
        id: Date.now(),
        name: name,
        email: email,
        username: username,
        password: password,
        role: userType,
        rollNumber: userType === 'student' ? rollNumber : null
    };
    
    users.push(newUser);
    saveData();
    
    // Auto login
    currentUser = newUser;
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    showMainApp();
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        showLoginScreen();
    }
}

// ==================== CLASS MANAGEMENT ====================
function initializeApp() {
    if (!currentUser) return;
    
    document.getElementById('userInfo').textContent = 
        `Welcome, ${currentUser.name} (${currentUser.role === 'teacher' ? 'Teacher' : 'Student'})`;
    
    if (currentUser.role === 'teacher') {
        document.getElementById('teacherView').style.display = 'block';
        document.getElementById('studentView').style.display = 'none';
        renderClasses();
        initializeDate();
    } else {
        document.getElementById('teacherView').style.display = 'none';
        document.getElementById('studentView').style.display = 'block';
        renderStudentClasses();
    }
}

function createClass() {
    const className = document.getElementById('className').value.trim();
    const classCode = document.getElementById('classCode').value.trim();
    
    if (!className) {
        alert('Please enter a class name');
        return;
    }
    
    if (currentUser.role !== 'teacher') {
        alert('Only teachers can create classes');
        return;
    }
    
    const newClass = {
        id: Date.now(),
        name: className,
        code: classCode || `CLS${Date.now()}`,
        teacherId: currentUser.id,
        teacherName: currentUser.name,
        students: [],
        createdAt: new Date().toISOString()
    };
    
    classes.push(newClass);
    saveData();
    
    document.getElementById('className').value = '';
    document.getElementById('classCode').value = '';
    
    renderClasses();
    switchToClass(newClass.id);
}

function renderClasses() {
    const classesList = document.getElementById('classesList');
    const classSelector = document.getElementById('classSelector');
    
    const teacherClasses = classes.filter(c => c.teacherId === currentUser.id);
    
    // Update selector
    classSelector.innerHTML = '<option value="">Select a class...</option>';
    teacherClasses.forEach(cls => {
        const option = document.createElement('option');
        option.value = cls.id;
        option.textContent = `${cls.name} (${cls.code})`;
        if (currentClass && currentClass.id === cls.id) {
            option.selected = true;
        }
        classSelector.appendChild(option);
    });
    
    // Update classes list
    if (teacherClasses.length === 0) {
        classesList.innerHTML = '<p class="empty-message">No classes created yet. Create your first class above!</p>';
        return;
    }
    
    classesList.innerHTML = teacherClasses.map(cls => {
        const studentCount = cls.students.length;
        return `
            <div class="class-card ${currentClass && currentClass.id === cls.id ? 'active' : ''}" 
                 onclick="switchToClass(${cls.id})">
                <div class="class-info">
                    <h3>${cls.name}</h3>
                    <p>Code: ${cls.code}</p>
                    <p>Students: ${studentCount}</p>
                </div>
                <button onclick="event.stopPropagation(); switchToClass(${cls.id})" 
                        class="btn btn-small btn-primary">Select</button>
            </div>
        `;
    }).join('');
}

function switchClass() {
    const classId = parseInt(document.getElementById('classSelector').value);
    if (classId) {
        switchToClass(classId);
    } else {
        currentClass = null;
        hideClassSections();
    }
}

function switchToClass(classId) {
    currentClass = classes.find(c => c.id === classId);
    if (!currentClass) return;
    
    // Update selector
    document.getElementById('classSelector').value = classId;
    
    // Show class sections
    document.getElementById('addStudentSection').style.display = 'block';
    document.getElementById('dateSection').style.display = 'block';
    document.getElementById('attendanceSection').style.display = 'block';
    document.getElementById('statsSection').style.display = 'block';
    document.getElementById('dataSection').style.display = 'block';
    document.getElementById('historySection').style.display = 'block';
    
    initializeDate();
    updateUI();
    renderClasses();
}

function hideClassSections() {
    document.getElementById('addStudentSection').style.display = 'none';
    document.getElementById('dateSection').style.display = 'none';
    document.getElementById('attendanceSection').style.display = 'none';
    document.getElementById('statsSection').style.display = 'none';
    document.getElementById('dataSection').style.display = 'none';
    document.getElementById('historySection').style.display = 'none';
}

function deleteClass() {
    if (!currentClass) {
        alert('No class selected');
        return;
    }
    
    if (confirm(`Are you sure you want to delete "${currentClass.name}"? This action cannot be undone!`)) {
        classes = classes.filter(c => c.id !== currentClass.id);
        saveData();
        currentClass = null;
        document.getElementById('classSelector').value = '';
        hideClassSections();
        renderClasses();
        alert('Class deleted successfully');
    }
}

// ==================== DATE MANAGEMENT ====================
function initializeDate() {
    if (!currentClass) return;
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('classDate').value = today;
    currentDate = today;
    updateDateDisplay();
}

function updateDateDisplay() {
    if (!currentDate) return;
    const dateObj = new Date(currentDate + 'T00:00:00');
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const formattedDate = dateObj.toLocaleDateString('en-US', options);
    document.getElementById('currentDate').textContent = formattedDate;
}

function changeDate() {
    if (!currentClass) {
        alert('Please select a class first');
        return;
    }
    const newDate = document.getElementById('classDate').value;
    if (newDate) {
        currentDate = newDate;
        updateDateDisplay();
        updateUI();
    } else {
        alert('Please select a date');
    }
}

// ==================== STUDENT MANAGEMENT ====================
function addStudent() {
    if (!currentClass) {
        alert('Please select a class first');
        return;
    }
    
    const nameInput = document.getElementById('studentName');
    const rollInput = document.getElementById('rollNumber');
    const emailInput = document.getElementById('studentEmail');
    
    const name = nameInput.value.trim();
    const rollNo = rollInput.value.trim();
    const email = emailInput.value.trim();
    
    if (!name || !rollNo) {
        alert('Please enter student name and roll number');
        return;
    }
    
    // Check if student already exists in this class
    if (currentClass.students.some(s => s.rollNo.toLowerCase() === rollNo.toLowerCase())) {
        alert('This roll number already exists in this class');
        return;
    }
    
    const student = {
        id: Date.now(),
        name: name,
        rollNo: rollNo,
        email: email || null,
        attendance: {}
    };
    
    currentClass.students.push(student);
    nameInput.value = '';
    rollInput.value = '';
    emailInput.value = '';
    
    saveData();
    updateUI();
}

function removeStudent(studentId) {
    if (!currentClass) return;
    
    if (confirm('Are you sure you want to remove this student?')) {
        currentClass.students = currentClass.students.filter(s => s.id !== studentId);
        saveData();
        updateUI();
    }
}

// ==================== ATTENDANCE MANAGEMENT ====================
function markAttendance(studentId, status) {
    if (!currentClass) return;
    
    const student = currentClass.students.find(s => s.id === studentId);
    if (student) {
        if (!student.attendance) {
            student.attendance = {};
        }
        student.attendance[currentDate] = status;
        saveData();
        updateUI();
    }
}

function markAllPresent() {
    if (!currentClass || currentClass.students.length === 0) {
        alert('No students to mark');
        return;
    }
    currentClass.students.forEach(student => {
        if (!student.attendance) {
            student.attendance = {};
        }
        student.attendance[currentDate] = 'present';
    });
    saveData();
    updateUI();
}

function markAllAbsent() {
    if (!currentClass || currentClass.students.length === 0) {
        alert('No students to mark');
        return;
    }
    currentClass.students.forEach(student => {
        if (!student.attendance) {
            student.attendance = {};
        }
        student.attendance[currentDate] = 'absent';
    });
    saveData();
    updateUI();
}

function clearAttendance() {
    if (!currentClass || currentClass.students.length === 0) return;
    
    if (confirm('Clear attendance for ' + formatDate(currentDate) + '?')) {
        currentClass.students.forEach(student => {
            if (student.attendance) {
                delete student.attendance[currentDate];
            }
        });
        saveData();
        updateUI();
    }
}

// ==================== UI UPDATES ====================
function updateUI() {
    if (!currentClass) return;
    
    renderStudents();
    updateStatistics();
    updateHistory();
}

function renderStudents() {
    if (!currentClass) return;
    
    const attendanceList = document.getElementById('attendanceList');
    const students = currentClass.students;
    
    if (students.length === 0) {
        attendanceList.innerHTML = '<p class="empty-message">No students added yet. Add a student above to get started.</p>';
        return;
    }
    
    attendanceList.innerHTML = students.map(student => {
        const status = student.attendance && student.attendance[currentDate];
        const statusText = status ? (status === 'present' ? '✓ Present' : '✗ Absent') : 'Not Marked';
        const statusColor = status ? (status === 'present' ? '#6dd5a8' : '#f78c8c') : '#999';
        
        return `
            <div class="student-item">
                <div class="student-info">
                    <div class="student-name">${student.name}</div>
                    <div class="student-roll">Roll No: ${student.rollNo}</div>
                    <div class="student-status" style="color: ${statusColor}; font-weight: 600;">${statusText}</div>
                </div>
                <div class="attendance-buttons">
                    <button onclick="markAttendance(${student.id}, 'present')" class="btn btn-small btn-present">Present</button>
                    <button onclick="markAttendance(${student.id}, 'absent')" class="btn btn-small btn-absent">Absent</button>
                    <button onclick="removeStudent(${student.id})" class="btn btn-small btn-remove">Remove</button>
                </div>
            </div>
        `;
    }).join('');
}

function updateStatistics() {
    if (!currentClass) return;
    
    const students = currentClass.students;
    const total = students.length;
    const present = students.filter(s => s.attendance && s.attendance[currentDate] === 'present').length;
    const absent = students.filter(s => s.attendance && s.attendance[currentDate] === 'absent').length;
    const percentage = total === 0 ? 0 : Math.round((present / total) * 100);
    
    document.getElementById('totalStudents').textContent = total;
    document.getElementById('presentCount').textContent = present;
    document.getElementById('absentCount').textContent = absent;
    document.getElementById('attendancePercentage').textContent = percentage + '%';
}

function updateHistory() {
    if (!currentClass) return;
    
    const historyList = document.getElementById('historyList');
    const students = currentClass.students;
    
    // Get all unique dates with attendance records
    const dates = new Set();
    students.forEach(student => {
        if (student.attendance) {
            Object.keys(student.attendance).forEach(date => dates.add(date));
        }
    });
    
    if (dates.size === 0) {
        historyList.innerHTML = '<p class="empty-message">No attendance records yet.</p>';
        return;
    }
    
    const sortedDates = Array.from(dates).sort().reverse();
    
    historyList.innerHTML = sortedDates.map(date => {
        const present = students.filter(s => s.attendance && s.attendance[date] === 'present').length;
        const absent = students.filter(s => s.attendance && s.attendance[date] === 'absent').length;
        const percentage = students.length === 0 ? 0 : Math.round((present / students.length) * 100);
        
        return `
            <div class="history-item">
                <div class="history-date">${formatDate(date)}</div>
                <div class="history-details">
                    <strong>Present:</strong> ${present} | 
                    <strong>Absent:</strong> ${absent} | 
                    <strong>Attendance:</strong> ${percentage}%
                </div>
            </div>
        `;
    }).join('');
}

// ==================== STUDENT VIEW ====================
function renderStudentClasses() {
    const classesList = document.getElementById('studentClassesList');
    
    // Find classes where student is enrolled (by roll number)
    const enrolledClasses = classes.filter(cls => 
        cls.students.some(s => s.rollNo === currentUser.rollNumber)
    );
    
    if (enrolledClasses.length === 0) {
        classesList.innerHTML = '<p class="empty-message">You are not enrolled in any classes yet.</p>';
        return;
    }
    
    classesList.innerHTML = enrolledClasses.map(cls => {
        const student = cls.students.find(s => s.rollNo === currentUser.rollNumber);
        const dates = student.attendance ? Object.keys(student.attendance) : [];
        const present = dates.filter(d => student.attendance[d] === 'present').length;
        const total = dates.length;
        const percentage = total === 0 ? 0 : Math.round((present / total) * 100);
        
        return `
            <div class="class-card" onclick="viewStudentAttendance(${cls.id})">
                <div class="class-info">
                    <h3>${cls.name}</h3>
                    <p>Code: ${cls.code}</p>
                    <p>Teacher: ${cls.teacherName}</p>
                    <p>Your Attendance: ${percentage}%</p>
                </div>
                <button onclick="event.stopPropagation(); viewStudentAttendance(${cls.id})" 
                        class="btn btn-small btn-primary">View Details</button>
            </div>
        `;
    }).join('');
}

function viewStudentAttendance(classId) {
    const cls = classes.find(c => c.id === classId);
    if (!cls) return;
    
    const student = cls.students.find(s => s.rollNo === currentUser.rollNumber);
    if (!student) return;
    
    document.getElementById('studentClassName').textContent = cls.name;
    
    const dates = student.attendance ? Object.keys(student.attendance).sort().reverse() : [];
    const present = dates.filter(d => student.attendance[d] === 'present').length;
    const absent = dates.filter(d => student.attendance[d] === 'absent').length;
    const percentage = dates.length === 0 ? 0 : Math.round((present / dates.length) * 100);
    
    document.getElementById('studentTotalDays').textContent = dates.length;
    document.getElementById('studentPresentDays').textContent = present;
    document.getElementById('studentAbsentDays').textContent = absent;
    document.getElementById('studentAttendancePercent').textContent = percentage + '%';
    
    const historyList = document.getElementById('studentHistoryList');
    if (dates.length === 0) {
        historyList.innerHTML = '<p class="empty-message">No attendance records yet.</p>';
    } else {
        historyList.innerHTML = dates.map(date => {
            const status = student.attendance[date];
            const statusText = status === 'present' ? '✓ Present' : '✗ Absent';
            const statusColor = status === 'present' ? '#6dd5a8' : '#f78c8c';
            
            return `
                <div class="history-item">
                    <div class="history-date">${formatDate(date)}</div>
                    <div class="history-details" style="color: ${statusColor}; font-weight: 600;">
                        ${statusText}
                    </div>
                </div>
            `;
        }).join('');
    }
    
    document.getElementById('studentAttendanceDetail').style.display = 'block';
}

// ==================== EXPORT & PRINT ====================
function exportToCSV() {
    if (!currentClass || currentClass.students.length === 0) {
        alert('No data to export');
        return;
    }
    
    const students = currentClass.students;
    const dates = new Set();
    students.forEach(student => {
        if (student.attendance) {
            Object.keys(student.attendance).forEach(date => dates.add(date));
        }
    });
    
    const sortedDates = Array.from(dates).sort();
    
    let csv = `Class: ${currentClass.name}\nCode: ${currentClass.code}\n\n`;
    csv += 'Student Name,Roll No,' + sortedDates.map(date => date).join(',') + '\n';
    
    students.forEach(student => {
        const row = [student.name, student.rollNo];
        sortedDates.forEach(date => {
            const status = student.attendance && student.attendance[date];
            row.push(status === 'present' ? 'P' : status === 'absent' ? 'A' : '-');
        });
        csv += row.join(',') + '\n';
    });
    
    csv += '\n\nDaily Summary\n';
    csv += 'Date,Total Students,Present,Absent,Percentage\n';
    sortedDates.forEach(date => {
        const total = students.length;
        const present = students.filter(s => s.attendance && s.attendance[date] === 'present').length;
        const absent = students.filter(s => s.attendance && s.attendance[date] === 'absent').length;
        const percentage = total === 0 ? 0 : Math.round((present / total) * 100);
        csv += `${date},${total},${present},${absent},${percentage}%\n`;
    });
    
    downloadFile(csv, `${currentClass.name}_attendance.csv`);
}

function generatePrintView() {
    if (!currentClass || currentClass.students.length === 0) {
        alert('No students to print');
        return;
    }
    
    const students = currentClass.students;
    const dates = new Set();
    students.forEach(student => {
        if (student.attendance) {
            Object.keys(student.attendance).forEach(date => dates.add(date));
        }
    });
    
    const sortedDates = Array.from(dates).sort();
    
    let printHTML = `
        <div class="print-info">
            <p><strong>Class:</strong> ${currentClass.name}</p>
            <p><strong>Class Code:</strong> ${currentClass.code}</p>
            <p><strong>Teacher:</strong> ${currentClass.teacherName}</p>
            <p><strong>Generated on:</strong> ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            <p><strong>Total Students:</strong> ${students.length}</p>
        </div>
        
        <table class="print-table">
            <thead>
                <tr>
                    <th>S.No</th>
                    <th>Student Name</th>
                    <th>Roll No</th>
                    ${sortedDates.map(date => `<th class="date-header">${formatDate(date)}</th>`).join('')}
                    <th>Total Present</th>
                    <th>Attendance %</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    students.forEach((student, index) => {
        let presentCount = 0;
        let rowHTML = `
                <tr>
                    <td>${index + 1}</td>
                    <td class="student-name-col">${student.name}</td>
                    <td class="roll-col">${student.rollNo}</td>
        `;
        
        sortedDates.forEach(date => {
            const status = student.attendance && student.attendance[date];
            const cellClass = status === 'present' ? 'present-cell' : status === 'absent' ? 'absent-cell' : 'unmarked-cell';
            const cellContent = status === 'present' ? 'P' : status === 'absent' ? 'A' : '-';
            rowHTML += `<td class="${cellClass}">${cellContent}</td>`;
            if (status === 'present') presentCount++;
        });
        
        const attendancePercentage = sortedDates.length === 0 ? 0 : Math.round((presentCount / sortedDates.length) * 100);
        rowHTML += `
                    <td class="total-cell">${presentCount}/${sortedDates.length}</td>
                    <td class="percentage-cell">${attendancePercentage}%</td>
                </tr>
        `;
        
        printHTML += rowHTML;
    });
    
    printHTML += `
            </tbody>
        </table>
        
        <div class="print-summary">
            <h3>Summary Statistics</h3>
            <table class="summary-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Attendance %</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    sortedDates.forEach(date => {
        const total = students.length;
        const present = students.filter(s => s.attendance && s.attendance[date] === 'present').length;
        const absent = students.filter(s => s.attendance && s.attendance[date] === 'absent').length;
        const percentage = total === 0 ? 0 : Math.round((present / total) * 100);
        printHTML += `
                    <tr>
                        <td>${formatDate(date)}</td>
                        <td>${present}</td>
                        <td>${absent}</td>
                        <td>${percentage}%</td>
                    </tr>
        `;
    });
    
    printHTML += `
                </tbody>
            </table>
        </div>
    `;
    
    document.getElementById('printContent').innerHTML = printHTML;
    document.getElementById('printModal').style.display = 'flex';
}

function closePrintView() {
    document.getElementById('printModal').style.display = 'none';
}

function downloadFile(content, filename) {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content));
    element.setAttribute('download', filename);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
}

// ==================== UTILITY FUNCTIONS ====================
function formatDate(dateString) {
    const date = new Date(dateString + 'T00:00:00');
    const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

// ==================== DATA PERSISTENCE ====================
function saveData() {
    const data = {
        users: users,
        classes: classes,
        lastUpdated: new Date().toISOString()
    };
    localStorage.setItem('attendanceSystemData', JSON.stringify(data));
}

function loadData() {
    const saved = localStorage.getItem('attendanceSystemData');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            users = data.users || [];
            classes = data.classes || [];
        } catch (e) {
            console.error('Error loading data:', e);
            users = [];
            classes = [];
        }
    } else {
        users = [];
        classes = [];
    }
}

// Allow Enter key to submit forms
document.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        if (document.getElementById('loginScreen').style.display !== 'none') {
            const activeTab = document.querySelector('.tab-btn.active');
            if (activeTab && activeTab.textContent === 'Login') {
                handleLogin();
            } else {
                handleRegister();
            }
        } else if (document.activeElement.id === 'studentName') {
            addStudent();
        }
    }
});
