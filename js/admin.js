// 관리자 페이지 로직
let currentTab = 'students';

// 페이지 초기화
function init() {
    // 세션 복구
    if (!AuthManager.restoreSession() || !AuthManager.isAdminUser()) {
        window.location.href = 'index.html';
        return;
    }
    
    const user = AuthManager.getCurrentUser();
    
    document.getElementById('adminName').textContent = user.name;
    
    // 오늘 날짜 기본값 설정
    const today = new Date();
    document.getElementById('assignDate').valueAsDate = today;
    document.getElementById('bulkStartDate').valueAsDate = today;
    
    // 초기 데이터 로드
    updateStudentList();
    updateBookList();
    updateAssignStudentDropdowns();
    updateAssignBookDropdown();
    updateTestStudentDropdown();
    updateAssignmentsList();
    
    switchTab('students');
}

// 탭 전환
function switchTab(tabName) {
    currentTab = tabName;
    
    // 탭 버튼 활성화
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    
    // 탭 콘텐츠 표시
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}Tab`).classList.add('active');
    
    // 탭별 데이터 새로고침
    if (tabName === 'students') {
        updateStudentList();
    } else if (tabName === 'books') {
        updateBookList();
    } else if (tabName === 'assign') {
        updateAssignStudentDropdowns();
        updateAssignBookDropdown();
    } else if (tabName === 'tests') {
        updateTestStudentDropdown();
        updateTestsList();
    } else if (tabName === 'assignments') {
        updateAssignmentsList();
    }
}

// 로그아웃
function logout() {
    AuthManager.logout();
    window.location.href = 'index.html';
}

// ===== 학생 관리 =====
function addStudent() {
    const name = document.getElementById('newStudentName').value.trim();
    const code = document.getElementById('newStudentCode').value.trim();
    
    if (!name || !code) {
        alert('이름과 코드를 모두 입력하세요.');
        return;
    }
    
    const students = StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
    
    if (students.find(s => s.code === code)) {
        alert('이미 존재하는 학생 코드입니다.');
        return;
    }
    
    students.push({ name, code });
    StorageManager.save(STORAGE_KEYS.STUDENTS, students);
    
    document.getElementById('newStudentName').value = '';
    document.getElementById('newStudentCode').value = '';
    
    updateStudentList();
    updateAssignStudentDropdowns();
    alert('학생이 추가되었습니다.');
}

function updateStudentList() {
    const students = StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
    const container = document.getElementById('studentList');
    
    if (students.length === 0) {
        container.innerHTML = '<p class="help-text">등록된 학생이 없습니다.</p>';
        return;
    }
    
    container.innerHTML = students.map(student => `
        <div class="list-item">
            <div>
                <strong>${student.name}</strong>
                <span style="color: #7f8c8d; margin-left: 1rem;">코드: ${student.code}</span>
            </div>
            <button class="btn btn-danger btn-small" onclick="deleteStudent('${student.code}')">삭제</button>
        </div>
    `).join('');
}

function deleteStudent(code) {
    if (!confirm('정말 삭제하시겠습니까?')) return;
    
    const students = StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
    const filtered = students.filter(s => s.code !== code);
    StorageManager.save(STORAGE_KEYS.STUDENTS, filtered);
    
    updateStudentList();
    updateAssignStudentDropdowns();
}

// ===== 교재 관리 =====
function createBook() {
    const name = document.getElementById('bookName').value.trim();
    const description = document.getElementById('bookDescription').value.trim();
    
    if (!name) {
        alert('교재명을 입력하세요.');
        return;
    }
    
    const result = BookManager.createBook(name, description);
    
    if (result) {
        document.getElementById('bookName').value = '';
        document.getElementById('bookDescription').value = '';
        updateBookList();
        updateAssignBookDropdown();
        alert('교재가 생성되었습니다. 이제 유닛을 추가하세요.');
    }
}

function updateBookList() {
    const books = BookManager.getAllBooks();
    const container = document.getElementById('bookList');
    
    if (books.length === 0) {
        container.innerHTML = '<p class="help-text">등록된 교재가 없습니다.</p>';
        return;
    }
    
    container.innerHTML = books.map(book => {
        const totalWords = BookManager.getTotalWordCount(book.id);
        const totalUnits = BookManager.getTotalUnitCount(book.id);
        
        return `
            <div class="book-card" id="book-${book.id}">
                <div class="book-header">
                    <div>
                        <div class="book-title">${book.name}</div>
                        ${book.description ? `<div style="color: #7f8c8d; font-size: 0.9rem;">${book.description}</div>` : ''}
                        <div class="book-meta">
                            <span class="book-badge badge-units">📚 ${totalUnits}개 유닛</span>
                            <span class="book-badge badge-words">📝 ${totalWords}개 단어</span>
                        </div>
                    </div>
                    <div class="book-actions">
                        <button class="btn btn-small btn-primary" onclick="editBook('${book.id}')">수정</button>
                        <button class="btn btn-danger btn-small" onclick="deleteBook('${book.id}')">삭제</button>
                    </div>
                </div>
                
                ${renderUnits(book)}
                ${renderAddUnitSection(book.id)}
            </div>
        `;
    }).join('');
}

function renderUnits(book) {
    if (book.units.length === 0) {
        return '<p class="help-text" style="margin-top: 1rem;">등록된 유닛이 없습니다. 아래에서 유닛을 추가하세요.</p>';
    }
    
    return `
        <button class="toggle-units-btn" onclick="toggleUnits('${book.id}')">
            📖 유닛 목록 보기/숨기기 (${book.units.length}개)
        </button>
        <div class="units-container" id="units-${book.id}" style="display: none;">
            ${book.units.map(unit => renderUnit(book.id, unit)).join('')}
        </div>
    `;
}

function renderUnit(bookId, unit) {
    return `
        <div class="unit-card">
            <div class="unit-header">
                <div>
                    <div class="unit-title">${unit.name}</div>
                    <div class="unit-meta">
                        <span class="book-badge badge-words">${unit.totalCount}개 단어</span>
                        <span class="book-badge badge-date">${new Date(unit.createdAt).toLocaleDateString()}</span>
                    </div>
                </div>
                <div class="unit-actions">
                    <button class="btn btn-small btn-primary" onclick="toggleUnitWords('${bookId}', '${unit.id}')">단어 보기</button>
                    <button class="btn btn-small btn-success" onclick="showAddWordsToUnit('${bookId}', '${unit.id}')">단어 추가</button>
                    <button class="btn btn-small" style="background: #f39c12; color: white;" onclick="editUnit('${bookId}', '${unit.id}')">수정</button>
                    <button class="btn btn-small btn-danger" onclick="deleteUnit('${bookId}', '${unit.id}')">삭제</button>
                </div>
            </div>
            <div class="unit-words-list" id="words-${unit.id}" style="display: none;">
                ${unit.words.map(word => `
                    <div class="unit-word-item">
                        <span class="unit-word-text"><strong>${word.english}</strong> - ${word.korean}</span>
                        <button class="btn btn-danger btn-small" onclick="deleteWordFromUnit('${bookId}', '${unit.id}', '${word.id}')">×</button>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function renderAddUnitSection(bookId) {
    return `
        <div class="add-unit-section">
            <h4>➕ 새 유닛/챕터 추가</h4>
            <div class="form-group">
                <label>유닛명</label>
                <input type="text" id="unitName-${bookId}" placeholder="예: 1강, Unit 01, Chapter 1">
            </div>
            <div class="form-group">
                <label>단어 목록 (대량 입력)</label>
                <p class="help-text">한 줄에 하나씩 "영어,한글" 또는 "영어 - 한글" 형식으로 입력하세요</p>
                <textarea id="unitWords-${bookId}" class="bulk-input-area" placeholder="apple,사과&#10;book - 책&#10;cat,고양이" rows="8"></textarea>
            </div>
            <button class="btn btn-success" onclick="addUnitToBook('${bookId}')">유닛 생성</button>
        </div>
    `;
}

function toggleUnits(bookId) {
    const container = document.getElementById(`units-${bookId}`);
    if (container.style.display === 'none') {
        container.style.display = 'block';
    } else {
        container.style.display = 'none';
    }
}

function toggleUnitWords(bookId, unitId) {
    const container = document.getElementById(`words-${unitId}`);
    if (container.style.display === 'none') {
        container.style.display = 'block';
    } else {
        container.style.display = 'none';
    }
}

function addUnitToBook(bookId) {
    const unitName = document.getElementById(`unitName-${bookId}`).value.trim();
    const wordsText = document.getElementById(`unitWords-${bookId}`).value.trim();
    
    if (!unitName) {
        alert('유닛명을 입력하세요.');
        return;
    }
    
    if (!wordsText) {
        alert('단어 목록을 입력하세요.');
        return;
    }
    
    const words = BookManager.parseCSV(wordsText);
    
    if (words.length === 0) {
        alert('올바른 형식으로 단어를 입력하세요.\n예: apple,사과 또는 apple - 사과');
        return;
    }
    
    const result = BookManager.addUnit(bookId, unitName, words);
    
    if (result.success) {
        document.getElementById(`unitName-${bookId}`).value = '';
        document.getElementById(`unitWords-${bookId}`).value = '';
        updateBookList();
        updateAssignBookDropdown();
        alert(`유닛이 생성되었습니다. (${words.length}개 단어)`);
    } else {
        alert('유닛 생성 실패: ' + result.error);
    }
}

function showAddWordsToUnit(bookId, unitId) {
    const wordsText = prompt('추가할 단어를 입력하세요.\n한 줄에 하나씩 "영어,한글" 또는 "영어 - 한글" 형식으로 입력:');
    
    if (!wordsText) return;
    
    const words = BookManager.parseCSV(wordsText);
    
    if (words.length === 0) {
        alert('올바른 형식으로 단어를 입력하세요.');
        return;
    }
    
    const result = BookManager.addWordsToUnit(bookId, unitId, words);
    
    if (result.success) {
        updateBookList();
        alert(`${words.length}개 단어가 추가되었습니다.`);
    } else {
        alert('단어 추가 실패: ' + result.error);
    }
}

function deleteBook(bookId) {
    if (!confirm('교재를 삭제하면 모든 유닛과 단어가 삭제됩니다. 계속하시겠습니까?')) return;
    
    BookManager.deleteBook(bookId);
    updateBookList();
    updateAssignBookDropdown();
    alert('교재가 삭제되었습니다.');
}

function deleteUnit(bookId, unitId) {
    if (!confirm('이 유닛과 모든 단어를 삭제하시겠습니까?')) return;
    
    const result = BookManager.deleteUnit(bookId, unitId);
    
    if (result.success) {
        updateBookList();
        alert('유닛이 삭제되었습니다.');
    } else {
        alert('삭제 실패: ' + result.error);
    }
}

function deleteWordFromUnit(bookId, unitId, wordId) {
    if (!confirm('이 단어를 삭제하시겠습니까?')) return;
    
    const result = BookManager.deleteWordFromUnit(bookId, unitId, wordId);
    
    if (result.success) {
        updateBookList();
    } else {
        alert('삭제 실패: ' + result.error);
    }
}

// ===== 할당 관리 =====
function updateAssignStudentDropdowns() {
    const students = StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
    const select = document.getElementById('assignStudent');
    const bulkSelect = document.getElementById('bulkAssignStudent');
    
    const options = '<option value="">학생을 선택하세요</option>' +
        students.map(s => `<option value="${s.code}">${s.name}</option>`).join('');
    
    select.innerHTML = options;
    bulkSelect.innerHTML = options;
}

function updateAssignBookDropdown() {
    const books = BookManager.getAllBooks();
    const select = document.getElementById('assignBook');
    const bulkSelect = document.getElementById('bulkAssignBook');
    
    const options = '<option value="">교재를 선택하세요</option>' +
        books.map(b => `<option value="${b.id}">${b.name}</option>`).join('');
    
    select.innerHTML = options;
    bulkSelect.innerHTML = options;
}

function onBookSelectChange() {
    const bookId = document.getElementById('assignBook').value;
    const unitSelectGroup = document.getElementById('unitSelectGroup');
    const unitSelect = document.getElementById('assignUnit');
    
    if (!bookId) {
        unitSelectGroup.style.display = 'none';
        return;
    }
    
    const book = BookManager.getBook(bookId);
    
    if (!book || book.units.length === 0) {
        unitSelectGroup.style.display = 'none';
        alert('이 교재에는 유닛이 없습니다. 먼저 유닛을 생성하세요.');
        return;
    }
    
    unitSelect.innerHTML = '<option value="">유닛을 선택하세요</option>' +
        book.units.map(u => `<option value="${u.id}">${u.name} (${u.totalCount}개 단어)</option>`).join('');
    
    unitSelectGroup.style.display = 'block';
}

function onBulkBookSelectChange() {
    const bookId = document.getElementById('bulkAssignBook').value;
    const unitSelectGroup = document.getElementById('bulkUnitSelectGroup');
    const checkboxContainer = document.getElementById('bulkUnitCheckboxes');
    const bulkAssignBtn = document.getElementById('bulkAssignBtn');
    
    if (!bookId) {
        unitSelectGroup.style.display = 'none';
        bulkAssignBtn.style.display = 'none';
        return;
    }
    
    const book = BookManager.getBook(bookId);
    
    if (!book || book.units.length === 0) {
        unitSelectGroup.style.display = 'none';
        bulkAssignBtn.style.display = 'none';
        alert('이 교재에는 유닛이 없습니다. 먼저 유닛을 생성하세요.');
        return;
    }
    
    // 체크박스 생성
    checkboxContainer.innerHTML = book.units.map(unit => `
        <div style="padding: 0.8rem; margin-bottom: 0.5rem; background: white; border-radius: 6px; border: 2px solid #e1e8ed;">
            <label style="display: flex; align-items: center; cursor: pointer;">
                <input type="checkbox" class="bulk-unit-checkbox" value="${unit.id}" style="margin-right: 0.8rem; width: 18px; height: 18px; cursor: pointer;">
                <span style="font-weight: 600; color: #2c3e50;">${unit.name}</span>
                <span style="margin-left: auto; color: #7f8c8d; font-size: 0.9rem;">${unit.totalCount}개 단어</span>
            </label>
        </div>
    `).join('');
    
    unitSelectGroup.style.display = 'block';
    bulkAssignBtn.style.display = 'block';
}

function assignUnitToStudent() {
    const studentCode = document.getElementById('assignStudent').value;
    const bookId = document.getElementById('assignBook').value;
    const unitId = document.getElementById('assignUnit').value;
    const date = document.getElementById('assignDate').value;
    const dailyCount = parseInt(document.getElementById('dailyCount').value);
    
    console.log('📝 할당 시도:', { studentCode, bookId, unitId, date, dailyCount });
    
    if (!studentCode || !bookId || !unitId || !date || !dailyCount) {
        alert('모든 필드를 입력하세요.');
        return;
    }
    
    const result = AssignmentManager.assignUnit(studentCode, bookId, unitId, date, dailyCount);
    
    console.log('✅ 할당 결과:', result);
    
    // 할당 후 즉시 localStorage 확인
    const savedAssignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS);
    console.log('💾 저장된 할당 목록:', savedAssignments);
    
    if (result.success) {
        alert('할당되었습니다!');
        updateAssignmentsList();
        switchTab('assignments');
    } else {
        alert('할당 실패: ' + result.error);
    }
}

function assignMultipleUnits() {
    const studentCode = document.getElementById('bulkAssignStudent').value;
    const bookId = document.getElementById('bulkAssignBook').value;
    const startDate = document.getElementById('bulkStartDate').value;
    const dailyCount = parseInt(document.getElementById('bulkDailyCount').value);
    
    if (!studentCode || !bookId || !startDate || !dailyCount) {
        alert('모든 필드를 입력하세요.');
        return;
    }
    
    // 선택된 유닛 가져오기
    const checkboxes = document.querySelectorAll('.bulk-unit-checkbox:checked');
    
    if (checkboxes.length === 0) {
        alert('할당할 유닛을 최소 하나 이상 선택하세요.');
        return;
    }
    
    const unitIds = Array.from(checkboxes).map(cb => cb.value);
    
    if (!confirm(`${unitIds.length}개 유닛을 ${startDate}부터 연속으로 할당하시겠습니까?`)) {
        return;
    }
    
    let successCount = 0;
    let failCount = 0;
    const startDateObj = new Date(startDate);
    
    unitIds.forEach((unitId, index) => {
        const assignDate = new Date(startDateObj);
        assignDate.setDate(assignDate.getDate() + index);
        const dateString = assignDate.toISOString().split('T')[0];
        
        const result = AssignmentManager.assignUnit(studentCode, bookId, unitId, dateString, dailyCount);
        
        if (result.success) {
            successCount++;
        } else {
            failCount++;
            console.error(`Failed to assign unit ${unitId} on ${dateString}: ${result.error}`);
        }
    });
    
    alert(`할당 완료!\n성공: ${successCount}개\n실패: ${failCount}개`);
    updateAssignmentsList();
    switchTab('assignments');
}

// ===== 할당 현황 =====
function updateAssignmentsList() {
    // 디버깅: localStorage 직접 확인
    const rawAssignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS);
    console.log('🔍 localStorage에서 직접 읽은 할당 데이터:', rawAssignments);
    
    const assignments = AssignmentManager.getSortedAssignments();
    const container = document.getElementById('assignmentsList');
    
    console.log('📋 정렬된 할당 목록:', assignments);
    console.log('📊 할당 개수:', assignments.length);
    
    if (assignments.length === 0) {
        container.innerHTML = `
            <p class="help-text">할당된 학습이 없습니다.</p>
            <div style="display: flex; gap: 0.5rem; margin-top: 1rem; justify-content: center;">
                <button class="btn btn-small btn-primary" onclick="debugAssignments()">🐛 디버깅 정보</button>
                <button class="btn btn-small" style="background: #f39c12; color: white;" onclick="cleanupAssignments()">🧹 데이터 정리</button>
            </div>
        `;
        return;
    }
    
    const students = StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
    
    container.innerHTML = assignments.map(assignment => {
        const student = students.find(s => s.code === assignment.studentCode);
        const studentName = student ? student.name : assignment.studentCode;
        const completedWords = assignment.words.filter(w => w.learned).length;
        const totalWords = assignment.words.length;
        
        return `
            <div class="assignment-item">
                <div class="assignment-info">
                    <strong>${studentName}</strong>
                    <div style="color: #667eea; margin-top: 0.3rem;">
                        ${assignment.bookName} - ${assignment.unitName}
                    </div>
                    <div class="assignment-meta">
                        <span>📅 ${assignment.date}</span>
                        <span>📝 ${totalWords}개 단어</span>
                        <span>✅ ${completedWords}/${totalWords} 완료</span>
                        ${assignment.completed ? '<span style="color: #27ae60;">✓ 학습완료</span>' : ''}
                    </div>
                </div>
                <div style="display: flex; gap: 0.5rem;">
                    <button class="btn btn-small btn-primary" onclick="viewAssignmentDetails('${assignment.key}')">상세보기</button>
                    <button class="btn btn-small btn-danger" onclick="deleteAssignment('${assignment.key}')">삭제</button>
                </div>
            </div>
        `;
    }).join('');
}

function viewAssignmentDetails(assignmentKey) {
    const assignment = AssignmentManager.getAssignmentByKey(assignmentKey);
    
    if (!assignment) {
        alert('할당을 찾을 수 없습니다.');
        return;
    }
    
    const students = StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
    const student = students.find(s => s.code === assignment.studentCode);
    const studentName = student ? student.name : assignment.studentCode;
    
    let details = `📚 ${assignment.bookName} - ${assignment.unitName}\n`;
    details += `👤 학생: ${studentName}\n`;
    details += `📅 날짜: ${assignment.date}\n`;
    details += `📝 총 ${assignment.words.length}개 단어\n\n`;
    details += `단어 목록:\n`;
    details += assignment.words.map((word, i) => 
        `${i+1}. ${word.english} - ${word.korean} ${word.learned ? (word.isKnown ? '✅' : '❓') : ''}`
    ).join('\n');
    
    alert(details);
}

function deleteAssignment(assignmentKey) {
    if (!confirm('이 할당을 삭제하시겠습니까?')) return;
    
    AssignmentManager.deleteAssignment(assignmentKey);
    updateAssignmentsList();
    alert('할당이 삭제되었습니다.');
}

// 디버깅 함수
function debugAssignments() {
    const allData = {
        students: StorageManager.load(STORAGE_KEYS.STUDENTS),
        books: StorageManager.load(STORAGE_KEYS.BOOKS),
        assignments: StorageManager.load(STORAGE_KEYS.ASSIGNMENTS),
        progress: StorageManager.load(STORAGE_KEYS.STUDENT_PROGRESS)
    };
    
    console.log('=== 전체 데이터 덤프 ===');
    console.log('학생 목록:', allData.students);
    console.log('교재 목록:', allData.books);
    console.log('할당 목록:', allData.assignments);
    console.log('학습 진도:', allData.progress);
    
    let message = '=== 디버깅 정보 ===\n\n';
    message += `📚 교재: ${allData.books?.length || 0}개\n`;
    message += `👥 학생: ${allData.students?.length || 0}개\n`;
    message += `📋 할당: ${allData.assignments ? Object.keys(allData.assignments).length : 0}개\n\n`;
    
    // 잘못된 할당 데이터 체크
    let invalidCount = 0;
    if (allData.assignments) {
        for (const [key, value] of Object.entries(allData.assignments)) {
            const isValid = value && 
                           typeof value === 'object' && 
                           !Array.isArray(value) && 
                           value.date && 
                           value.studentCode;
            
            if (!isValid) {
                invalidCount++;
                console.warn('❌ 잘못된 데이터:', key, value);
            }
        }
    }
    
    if (invalidCount > 0) {
        message += `⚠️ 잘못된 할당 데이터: ${invalidCount}개\n`;
        message += `→ 이전 버전의 데이터가 남아있습니다.\n`;
        message += `→ "할당 데이터 정리" 버튼을 눌러주세요.\n\n`;
    }
    
    if (allData.assignments && Object.keys(allData.assignments).length > 0) {
        message += '할당 상세:\n';
        for (const [key, assignment] of Object.entries(allData.assignments)) {
            if (assignment && assignment.bookName) {
                message += `  - ${key}: ${assignment.bookName} / ${assignment.unitName} (${assignment.words?.length || 0}개 단어)\n`;
            } else {
                message += `  - ${key}: [잘못된 데이터]\n`;
            }
        }
    } else {
        message += '⚠️ 할당 데이터가 없습니다!\n\n';
        message += '가능한 원인:\n';
        message += '1. 할당을 생성하지 않았음\n';
        message += '2. localStorage 저장 실패\n';
        message += '3. 교재나 유닛이 없음\n';
    }
    
    alert(message);
    console.log('브라우저 콘솔에서 자세한 정보를 확인하세요!');
}

// 잘못된 할당 데이터 정리
function cleanupAssignments() {
    const assignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS) || {};
    const cleanedAssignments = {};
    let removedCount = 0;
    
    for (const [key, value] of Object.entries(assignments)) {
        const isValid = value && 
                       typeof value === 'object' && 
                       !Array.isArray(value) && 
                       value.date && 
                       value.studentCode;
        
        if (isValid) {
            cleanedAssignments[key] = value;
        } else {
            console.log('🗑️ 삭제:', key);
            removedCount++;
        }
    }
    
    StorageManager.save(STORAGE_KEYS.ASSIGNMENTS, cleanedAssignments);
    
    alert(`정리 완료!\n삭제된 잘못된 데이터: ${removedCount}개\n남은 유효한 할당: ${Object.keys(cleanedAssignments).length}개`);
    
    updateAssignmentsList();
}

// ===== 테스트 관리 =====
let currentTestWords = [];

function updateTestStudentDropdown() {
    const students = StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
    const select = document.getElementById('testStudent');
    
    select.innerHTML = '<option value="">학생을 선택하세요</option>' +
        students.map(s => `<option value="${s.code}">${s.name}</option>`).join('');
}

function onTestStudentChange() {
    const studentCode = document.getElementById('testStudent').value;
    const assignmentGroup = document.getElementById('testAssignmentGroup');
    const assignmentSelect = document.getElementById('testAssignment');
    const wordsPreview = document.getElementById('testWordsPreview');
    
    if (!studentCode) {
        assignmentGroup.style.display = 'none';
        wordsPreview.style.display = 'none';
        return;
    }
    
    // 학생의 할당 목록 가져오기
    const allAssignments = AssignmentManager.getAllAssignments();
    const studentAssignments = Object.entries(allAssignments)
        .filter(([key, assignment]) => key.startsWith(studentCode + '_'))
        .map(([key, assignment]) => ({ key, ...assignment }))
        .sort((a, b) => b.date.localeCompare(a.date));
    
    if (studentAssignments.length === 0) {
        assignmentGroup.style.display = 'none';
        wordsPreview.style.display = 'none';
        alert('이 학생에게 할당된 학습이 없습니다.');
        return;
    }
    
    assignmentSelect.innerHTML = '<option value="">할당을 선택하세요</option>' +
        studentAssignments.map(a => `<option value="${a.key}">${a.date} - ${a.bookName} ${a.unitName} (${a.words.length}개 단어)</option>`).join('');
    
    assignmentGroup.style.display = 'block';
    wordsPreview.style.display = 'none';
}

function onTestAssignmentChange() {
    const assignmentKey = document.getElementById('testAssignment').value;
    const wordsPreview = document.getElementById('testWordsPreview');
    const wordsList = document.getElementById('testWordsList');
    
    if (!assignmentKey) {
        wordsPreview.style.display = 'none';
        return;
    }
    
    const assignment = AssignmentManager.getAssignmentByKey(assignmentKey);
    
    if (!assignment) {
        alert('할당을 찾을 수 없습니다.');
        return;
    }
    
    // 단어 목록 저장 (각 단어에 testType 추가)
    currentTestWords = assignment.words.map(word => ({
        ...word,
        testType: 'korean' // 기본값: 뜻 쓰기
    }));
    
    // 단어 목록 UI 생성
    renderTestWordsList();
    
    wordsPreview.style.display = 'block';
}

function renderTestWordsList() {
    const wordsList = document.getElementById('testWordsList');
    
    wordsList.innerHTML = currentTestWords.map((word, index) => {
        const isKorean = word.testType === 'korean';
        const buttonStyle = isKorean 
            ? 'background: #667eea; color: white; cursor: pointer; transition: all 0.2s;' 
            : 'background: #27ae60; color: white; cursor: pointer; transition: all 0.2s;';
        const buttonText = isKorean ? '📝 뜻 쓰기' : '✍️ 스펠링 쓰기';
        
        return `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.8rem; margin-bottom: 0.5rem; background: white; border-radius: 6px; border: 2px solid #e1e8ed;">
                <div style="flex: 1;">
                    <strong>${word.english}</strong> - ${word.korean}
                </div>
                <button 
                    class="btn btn-small" 
                    onclick="toggleWordTestType(${index})" 
                    onmouseover="this.style.opacity='0.8'" 
                    onmouseout="this.style.opacity='1'"
                    style="${buttonStyle} min-width: 140px;"
                    title="클릭하여 유형 전환">
                    ${buttonText} 🔄
                </button>
            </div>
        `;
    }).join('');
}

function toggleWordTestType(index) {
    // 토글: korean ↔ english
    currentTestWords[index].testType = currentTestWords[index].testType === 'korean' ? 'english' : 'korean';
    renderTestWordsList();
}

function applyBulkTestType(testType) {
    // 모든 단어에 동일한 유형 적용
    currentTestWords = currentTestWords.map(word => ({
        ...word,
        testType: testType
    }));
    
    // UI 업데이트
    renderTestWordsList();
}

function createCustomTest() {
    const studentCode = document.getElementById('testStudent').value;
    const assignmentKey = document.getElementById('testAssignment').value;
    
    if (!studentCode || !assignmentKey) {
        alert('학생과 할당을 선택하세요.');
        return;
    }
    
    const assignment = AssignmentManager.getAssignmentByKey(assignmentKey);
    
    if (!assignment) {
        alert('할당을 찾을 수 없습니다.');
        return;
    }
    
    // 맞춤형 테스트 생성
    const testId = `test_${Date.now()}`;
    const tests = StorageManager.load(STORAGE_KEYS.TESTS) || [];
    
    const test = {
        id: testId,
        studentCode,
        bookId: assignment.bookId,
        bookName: assignment.bookName,
        unitId: assignment.unitId,
        unitName: assignment.unitName,
        assignmentKey,
        assignmentDate: assignment.date,
        words: Utils.shuffle([...currentTestWords]), // 단어 순서 섞기, 각 단어에 testType 포함
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    tests.push(test);
    StorageManager.save(STORAGE_KEYS.TESTS, tests);
    
    alert('테스트가 생성되었습니다!');
    
    // 초기화
    document.getElementById('testStudent').value = '';
    document.getElementById('testAssignmentGroup').style.display = 'none';
    document.getElementById('testWordsPreview').style.display = 'none';
    currentTestWords = [];
    
    updateTestsList();
}

function updateTestsList() {
    const tests = TestManager.getAllTests();
    const container = document.getElementById('testsList');
    const students = StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
    
    if (tests.length === 0) {
        container.innerHTML = '<p class="help-text">생성된 테스트가 없습니다.</p>';
        return;
    }
    
    container.innerHTML = tests.map(test => {
        const student = students.find(s => s.code === test.studentCode);
        const studentName = student ? student.name : test.studentCode;
        
        // 테스트 유형 판별 (혼합 여부 확인)
        let testTypeText = '';
        if (test.words && test.words.length > 0) {
            const firstType = test.words[0].testType;
            const allSameType = test.words.every(w => w.testType === firstType);
            
            if (allSameType) {
                testTypeText = firstType === 'korean' ? '뜻 쓰기' : '스펠링 쓰기';
            } else {
                testTypeText = '혼합형';
            }
        } else {
            testTypeText = test.testType === 'korean' ? '뜻 쓰기' : '스펠링 쓰기';
        }
        
        const statusText = test.completed ? `✅ 완료 (${test.score}점)` : '⏳ 대기 중';
        const statusColor = test.completed ? '#27ae60' : '#f39c12';
        const dateText = test.assignmentDate || test.createdAt.split('T')[0];
        
        return `
            <div class="assignment-item">
                <div class="assignment-info">
                    <strong>${studentName}</strong>
                    <div style="color: #667eea; margin-top: 0.3rem;">
                        ${test.bookName} - ${test.unitName}
                    </div>
                    <div class="assignment-meta">
                        <span>📝 ${testTypeText}</span>
                        <span>📅 학습일: ${dateText}</span>
                        <span>📊 ${test.words.length}문제</span>
                        <span style="color: ${statusColor};">${statusText}</span>
                    </div>
                </div>
                <div style="display: flex; gap: 0.5rem;">
                    ${test.completed ? `<button class="btn btn-small btn-primary" onclick="viewTestResults('${test.id}')">결과보기</button>` : `<button class="btn btn-small" style="background: #f39c12; color: white;" onclick="editTest('${test.id}')">유형 수정</button>`}
                    <button class="btn btn-small btn-danger" onclick="deleteTestById('${test.id}')">삭제</button>
                </div>
            </div>
        `;
    }).join('');
}

function viewTestResults(testId) {
    const test = TestManager.getTest(testId);
    
    if (!test || !test.results) {
        alert('테스트 결과를 찾을 수 없습니다.');
        return;
    }
    
    let message = `📊 테스트 결과\n\n`;
    message += `📚 ${test.bookName} - ${test.unitName}\n`;
    message += `📝 유형: ${test.testType === 'korean' ? '뜻 쓰기' : '스펠링 쓰기'}\n`;
    message += `🎯 점수: ${test.score}점 (${test.results.filter(r => r.isCorrect).length}/${test.results.length})\n\n`;
    message += `--- 상세 결과 ---\n`;
    
    test.results.forEach((result, i) => {
        const icon = result.isCorrect ? '✅' : '❌';
        message += `${i + 1}. ${icon} ${result.word.english} - ${result.word.korean}\n`;
        if (!result.isCorrect) {
            message += `   학생 답: "${result.userAnswer}" / 정답: "${result.correctAnswer}"\n`;
        }
    });
    
    alert(message);
}

function deleteTestById(testId) {
    if (!confirm('이 테스트를 삭제하시겠습니까?')) return;
    
    TestManager.deleteTest(testId);
    updateTestsList();
    alert('테스트가 삭제되었습니다.');
}

// 테스트 유형 수정
function editTest(testId) {
    const test = TestManager.getTest(testId);
    
    if (!test) {
        alert('테스트를 찾을 수 없습니다.');
        return;
    }
    
    if (test.completed) {
        alert('완료된 테스트는 수정할 수 없습니다.');
        return;
    }
    
    // 테스트 수정 모달 생성
    const modal = document.createElement('div');
    modal.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000;';
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 12px; padding: 2rem; max-width: 800px; max-height: 80vh; overflow-y: auto; width: 90%;">
            <h3 style="margin-bottom: 1rem;">테스트 유형 수정</h3>
            <p style="color: #7f8c8d; margin-bottom: 1.5rem;">${test.bookName} - ${test.unitName}</p>
            
            <div style="margin-bottom: 1rem; display: flex; justify-content: space-between; align-items: center;">
                <strong>${test.words.length}개 단어</strong>
                <div>
                    <button class="btn btn-small btn-primary" onclick="applyEditBulkType('korean', '${testId}')">전체 뜻 쓰기</button>
                    <button class="btn btn-small btn-success" onclick="applyEditBulkType('english', '${testId}')">전체 스펠링 쓰기</button>
                </div>
            </div>
            
            <div id="editTestWords" style="max-height: 400px; overflow-y: auto; border: 2px solid #e1e8ed; border-radius: 8px; padding: 1rem; margin-bottom: 1.5rem;">
            </div>
            
            <div style="display: flex; gap: 0.5rem; justify-content: flex-end;">
                <button class="btn btn-secondary" onclick="this.closest('div[style*=fixed]').remove()">취소</button>
                <button class="btn btn-success" onclick="saveTestEdit('${testId}')">저장</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // 단어 목록 렌더링
    renderEditTestWords(testId);
}

function renderEditTestWords(testId) {
    const test = TestManager.getTest(testId);
    const container = document.getElementById('editTestWords');
    
    if (!container) return;
    
    container.innerHTML = test.words.map((word, index) => {
        const isKorean = word.testType === 'korean';
        const buttonStyle = isKorean 
            ? 'background: #667eea; color: white; cursor: pointer; transition: all 0.2s;' 
            : 'background: #27ae60; color: white; cursor: pointer; transition: all 0.2s;';
        const buttonText = isKorean ? '📝 뜻 쓰기' : '✍️ 스펠링 쓰기';
        
        return `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.8rem; margin-bottom: 0.5rem; background: white; border: 1px solid #e1e8ed; border-radius: 6px;">
                <div style="flex: 1;">
                    <strong>${word.english}</strong> - ${word.korean}
                </div>
                <button 
                    class="btn btn-small edit-word-type-btn" 
                    data-test-id="${testId}"
                    data-word-index="${index}"
                    onclick="toggleEditWordType('${testId}', ${index})" 
                    onmouseover="this.style.opacity='0.8'" 
                    onmouseout="this.style.opacity='1'"
                    style="${buttonStyle} min-width: 140px;"
                    title="클릭하여 유형 전환">
                    ${buttonText} 🔄
                </button>
            </div>
        `;
    }).join('');
}

function toggleEditWordType(testId, index) {
    const tests = StorageManager.load(STORAGE_KEYS.TESTS) || [];
    const test = tests.find(t => t.id === testId);
    
    if (!test) return;
    
    // 토글
    test.words[index].testType = test.words[index].testType === 'korean' ? 'english' : 'korean';
    
    // 임시로 메모리에만 저장 (saveTestEdit에서 실제 저장)
    StorageManager.save(STORAGE_KEYS.TESTS, tests);
    
    // UI 업데이트
    renderEditTestWords(testId);
}

function applyEditBulkType(testType, testId) {
    const tests = StorageManager.load(STORAGE_KEYS.TESTS) || [];
    const test = tests.find(t => t.id === testId);
    
    if (!test) return;
    
    // 모든 단어에 적용
    test.words = test.words.map(w => ({
        ...w,
        testType
    }));
    
    StorageManager.save(STORAGE_KEYS.TESTS, tests);
    renderEditTestWords(testId);
}

function saveTestEdit(testId) {
    // 이미 토글 시마다 저장되므로 모달만 닫기
    document.querySelector('div[style*="position: fixed"]').remove();
    updateTestsList();
    alert('테스트 유형이 수정되었습니다.');
}

// 데이터 백업 (다운로드)
function exportData() {
    if (!confirm('현재 모든 데이터를 백업 파일로 다운로드하시겠습니까?')) {
        return;
    }
    
    try {
        StorageManager.exportAllData();
        alert('✅ 백업 완료! 다운로드된 파일을 안전한 곳에 보관하세요.');
    } catch (error) {
        console.error('백업 오류:', error);
        alert('❌ 백업 중 오류가 발생했습니다: ' + error.message);
    }
}

// 데이터 복구 (업로드)
async function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!confirm('⚠️ 주의: 현재 데이터가 백업 파일의 데이터로 덮어씌워집니다.\n계속하시겠습니까?')) {
        event.target.value = ''; // 파일 선택 초기화
        return;
    }
    
    try {
        const result = await StorageManager.importAllData(file);
        
        if (result.success) {
            alert(`✅ 복구 완료! ${result.count}개 항목이 복원되었습니다.\n페이지를 새로고침합니다.`);
            // 페이지 새로고침하여 복구된 데이터 반영
            location.reload();
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error('복구 오류:', error);
        alert('❌ 복구 중 오류가 발생했습니다: ' + error.message);
    } finally {
        event.target.value = ''; // 파일 선택 초기화
    }
}

// 페이지 로드 시 초기화
window.addEventListener('DOMContentLoaded', init);

