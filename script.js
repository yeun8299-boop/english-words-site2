// 애플리케이션 상태 관리
class VocabApp {
    constructor() {
        this.currentUser = null;
        this.isAdmin = false;
        this.students = this.loadFromStorage('students') || [];
        this.wordSets = this.loadFromStorage('wordSets') || {};
        this.studentWordSets = this.loadFromStorage('studentWordSets') || {};
        this.assignments = this.loadFromStorage('assignments') || {};
        this.testScores = this.loadFromStorage('testScores') || {};
        this.studyHistory = this.loadFromStorage('studyHistory') || {};
        this.currentStudyWords = [];
        this.currentTestWords = [];
        this.currentTestIndex = 0;
        this.testAnswers = [];
        this.currentScore = 0;
        this.currentStudyDate = null;
        this.scheduleData = null; // 일정 미리보기 데이터
        
        // 기본 관리자 비밀번호
        this.adminPassword = 'admin123';
        
        this.initializeApp();
    }
    
    // 로컬 스토리지에서 데이터 로드
    loadFromStorage(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error loading from storage:', error);
            return null;
        }
    }
    
    // 로컬 스토리지에 데이터 저장
    saveToStorage(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (error) {
            console.error('Error saving to storage:', error);
        }
    }
    
    // 기본 단어 데이터
    getDefaultWords() {
        return [
            { id: 1, english: 'apple', korean: '사과' },
            { id: 2, english: 'book', korean: '책' },
            { id: 3, english: 'cat', korean: '고양이' },
            { id: 4, english: 'dog', korean: '개' },
            { id: 5, english: 'house', korean: '집' },
            { id: 6, english: 'water', korean: '물' },
            { id: 7, english: 'tree', korean: '나무' },
            { id: 8, english: 'flower', korean: '꽃' },
            { id: 9, english: 'car', korean: '자동차' },
            { id: 10, english: 'school', korean: '학교' },
            { id: 11, english: 'friend', korean: '친구' },
            { id: 12, english: 'family', korean: '가족' },
            { id: 13, english: 'music', korean: '음악' },
            { id: 14, english: 'computer', korean: '컴퓨터' },
            { id: 15, english: 'phone', korean: '전화기' },
            { id: 16, english: 'happy', korean: '행복한' },
            { id: 17, english: 'beautiful', korean: '아름다운' },
            { id: 18, english: 'learn', korean: '배우다' },
            { id: 19, english: 'study', korean: '공부하다' },
            { id: 20, english: 'read', korean: '읽다' }
        ];
    }
    
    // 앱 초기화
    initializeApp() {
        this.bindEvents();
        this.showLoginPage();
    }
    
    // 이벤트 바인딩
    bindEvents() {
        // 로그인 관련
        document.getElementById('loginBtn').addEventListener('click', () => this.handleLogin());
        document.getElementById('studentCode').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleLogin();
        });
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
        
        // 관리자 관련
        document.getElementById('adminAccessBtn').addEventListener('click', () => this.showAdminLogin());
        document.getElementById('adminLoginBtn').addEventListener('click', () => this.handleAdminLogin());
        document.getElementById('adminPassword').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleAdminLogin();
        });
        document.getElementById('backToLoginBtn').addEventListener('click', () => this.showLoginPage());
        document.getElementById('adminLogoutBtn').addEventListener('click', () => this.logout());
        
        // 관리자 탭
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });
        
        // 학생 관리
        document.getElementById('addStudentBtn').addEventListener('click', () => this.addStudent());
        
        // 단어 세트 관리
        document.getElementById('createSetBtn').addEventListener('click', () => this.createWordSet());
        document.getElementById('studentSetSelect').addEventListener('change', (e) => this.showStudentSetSection(e.target.value));
        document.getElementById('createStudentSetBtn').addEventListener('click', () => this.createStudentWordSet());
        document.getElementById('deleteAllStudentSetsBtn').addEventListener('click', () => this.deleteAllStudentSets());
        
        // 단어 할당
        document.getElementById('selectStudent').addEventListener('change', (e) => this.updateWordSetDropdown(e.target.value));
        document.getElementById('assignSetBtn').addEventListener('click', () => this.assignWordSet());
        document.getElementById('manageAssignmentSelect').addEventListener('change', (e) => this.showAssignmentDetails(e.target.value));
        
        // 학생 대시보드
        document.getElementById('studyBtn').addEventListener('click', () => this.startStudy());
        document.getElementById('testBtn').addEventListener('click', () => this.startTest());
        document.getElementById('reviewBtn').addEventListener('click', () => this.startReview());
        
        // 학습 페이지
        document.getElementById('backToDashboardBtn').addEventListener('click', () => this.showStudentDashboard());
        document.getElementById('wordCard').addEventListener('click', (e) => {
            // 스피커 버튼 클릭이 아닐 때만 뜻 보기/숨기기
            if (!e.target.closest('.speaker-btn')) {
                this.toggleMeaning();
            }
        });
        document.getElementById('speakBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.speakWord();
        });
        document.getElementById('prevWordBtn').addEventListener('click', () => this.prevWord());
        document.getElementById('nextWordBtn').addEventListener('click', () => this.nextWord());
        document.getElementById('markKnownBtn').addEventListener('click', () => this.markWord(true));
        document.getElementById('markUnknownBtn').addEventListener('click', () => this.markWord(false));
        
        // 키보드 이벤트
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcut(e));
        
        // 테스트 페이지
        document.getElementById('backFromTestBtn').addEventListener('click', () => this.showStudentDashboard());
        document.getElementById('submitAnswerBtn').addEventListener('click', () => this.submitAnswer());
        
        // 결과 페이지
        document.getElementById('backFromResultBtn').addEventListener('click', () => this.showStudentDashboard());
        document.getElementById('backToDashboard2Btn').addEventListener('click', () => this.showStudentDashboard());
        document.getElementById('retakeTestBtn').addEventListener('click', () => this.startTest());
        document.getElementById('reviewWrongBtn').addEventListener('click', () => this.reviewWrongAnswers());
    }
    
    // 페이지 표시/숨기기
    showPage(pageId) {
        document.querySelectorAll('.page').forEach(page => {
            page.classList.add('hidden');
        });
        document.getElementById(pageId).classList.remove('hidden');
    }
    
    // 로그인 페이지 표시
    showLoginPage() {
        this.showPage('loginPage');
        document.getElementById('studentCode').value = '';
        document.getElementById('loginError').textContent = '';
    }
    
    // 관리자 로그인 페이지 표시
    showAdminLogin() {
        this.showPage('adminLoginPage');
        document.getElementById('adminPassword').value = '';
        document.getElementById('adminLoginError').textContent = '';
    }
    
    // 학생 로그인 처리
    handleLogin() {
        const code = document.getElementById('studentCode').value.trim();
        const errorElement = document.getElementById('loginError');
        
        if (!code) {
            errorElement.textContent = '학생 코드를 입력하세요.';
            return;
        }
        
        const student = this.students.find(s => s.code === code);
        if (!student) {
            errorElement.textContent = '유효하지 않은 학생 코드입니다.';
            return;
        }
        
        this.currentUser = student;
        this.isAdmin = false;
        this.showStudentDashboard();
    }
    
    // 관리자 로그인 처리
    handleAdminLogin() {
        const password = document.getElementById('adminPassword').value;
        const errorElement = document.getElementById('adminLoginError');
        
        if (password !== this.adminPassword) {
            errorElement.textContent = '잘못된 비밀번호입니다.';
            return;
        }
        
        this.isAdmin = true;
        this.showAdminDashboard();
    }
    
    // 로그아웃
    logout() {
        this.currentUser = null;
        this.isAdmin = false;
        this.showLoginPage();
    }
    
    // 학생 대시보드 표시
    showStudentDashboard() {
        this.showPage('studentDashboard');
        this.updateStudentDashboard();
    }
    
    // 학생 대시보드 업데이트
    updateStudentDashboard() {
        if (!this.currentUser) return;
        
        document.getElementById('studentName').textContent = this.currentUser.name;
        
        // 오늘 날짜의 할당 가져오기
        const today = new Date().toISOString().split('T')[0];
        const todayKey = `${this.currentUser.code}_${today}`;
        const todayAssignment = this.assignments[todayKey];
        
        let assignedWords = [];
        let setName = null;
        if (todayAssignment) {
            assignedWords = todayAssignment.words;
            setName = todayAssignment.setName;
        }
        
        // 세트 이름 표시
        const todaySetNameDiv = document.getElementById('todaySetName');
        const setNameText = document.getElementById('setNameText');
        if (setName) {
            setNameText.textContent = setName;
            todaySetNameDiv.style.display = 'block';
        } else {
            todaySetNameDiv.style.display = 'none';
        }
        
        const learnedWords = assignedWords.filter(w => w.learned).length;
        const totalWords = assignedWords.length;
        const remainingWords = totalWords - learnedWords;
        const progress = totalWords > 0 ? Math.round((learnedWords / totalWords) * 100) : 0;
        
        document.getElementById('totalWords').textContent = totalWords;
        document.getElementById('learnedWords').textContent = learnedWords;
        document.getElementById('remainingWords').textContent = remainingWords;
        document.getElementById('progressBar').style.width = progress + '%';
        document.getElementById('progressText').textContent = progress + '% 완료';
        
        // 최근 점수 표시
        this.updateRecentScores();
        
        // 학습 기록 표시
        this.updateStudyHistory();
    }
    
    // 최근 점수 업데이트
    updateRecentScores() {
        const scoresContainer = document.getElementById('recentScores');
        const userScores = this.testScores[this.currentUser.code] || [];
        
        if (userScores.length === 0) {
            scoresContainer.innerHTML = '<p class="no-data">아직 테스트 기록이 없습니다.</p>';
            return;
        }
        
        const recentScores = userScores.slice(-5).reverse();
        scoresContainer.innerHTML = recentScores.map(score => `
            <div class="score-item">
                <span>${new Date(score.date).toLocaleDateString()}</span>
                <span>${score.score}점</span>
            </div>
        `).join('');
    }
    
    // 학습 기록 업데이트
    updateStudyHistory() {
        const historyContainer = document.getElementById('studyHistory');
        const userHistory = this.studyHistory[this.currentUser.code] || [];
        
        if (userHistory.length === 0) {
            historyContainer.innerHTML = '<p class="no-data">아직 학습 기록이 없습니다.</p>';
            return;
        }
        
        const sortedHistory = [...userHistory].sort((a, b) => b.date.localeCompare(a.date));
        historyContainer.innerHTML = sortedHistory.map(record => {
            const date = new Date(record.date);
            const dateStr = date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', weekday: 'short' });
            const accuracy = record.totalWords > 0 ? Math.round((record.knownCount / record.totalWords) * 100) : 0;
            
            return `
                <div class="history-item">
                    <div class="history-date">${dateStr}</div>
                    <div class="history-stats">
                        <span class="history-total">📚 ${record.totalWords}개</span>
                        <span class="history-known">✓ ${record.knownCount}개</span>
                        <span class="history-unknown">? ${record.unknownCount}개</span>
                        <span class="history-accuracy">${accuracy}%</span>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    // 관리자 대시보드 표시
    showAdminDashboard() {
        this.showPage('adminDashboard');
        this.switchTab('students');
    }
    
    // 관리자 탭 전환
    switchTab(tabName) {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}Tab`).classList.add('active');
        
        switch(tabName) {
            case 'students':
                this.updateStudentList();
                break;
            case 'words':
                this.updateWordSetsList();
                this.updateStudentSetSelect();
                break;
            case 'assign':
                this.updateAssignmentTab();
                break;
        }
    }
    
    // 학생 추가
    addStudent() {
        const name = document.getElementById('newStudentName').value.trim();
        const code = document.getElementById('newStudentCode').value.trim();
        
        if (!name || !code) {
            alert('학생 이름과 코드를 모두 입력하세요.');
            return;
        }
        
        if (this.students.find(s => s.code === code)) {
            alert('이미 존재하는 학생 코드입니다.');
            return;
        }
        
        const student = {
            id: Date.now(),
            name: name,
            code: code,
            createdAt: new Date().toISOString()
        };
        
        this.students.push(student);
        this.saveToStorage('students', this.students);
        
        document.getElementById('newStudentName').value = '';
        document.getElementById('newStudentCode').value = '';
        
        this.updateStudentList();
        alert('학생이 추가되었습니다.');
    }
    
    // 학생 목록 업데이트
    updateStudentList() {
        const container = document.getElementById('studentList');
        
        if (this.students.length === 0) {
            container.innerHTML = '<p class="no-data">등록된 학생이 없습니다.</p>';
            return;
        }
        
        container.innerHTML = this.students.map(student => `
            <div class="list-item">
                <div>
                    <strong>${student.name}</strong><br>
                    <small>코드: ${student.code}</small>
                </div>
                <button class="btn btn-warning btn-small" onclick="vocabApp.deleteStudent(${student.id})">삭제</button>
            </div>
        `).join('');
    }
    
    // 학생 삭제
    deleteStudent(studentId) {
        if (!confirm('정말 이 학생을 삭제하시겠습니까?')) return;
        
        const student = this.students.find(s => s.id === studentId);
        if (!student) return;
        
        this.students = this.students.filter(s => s.id !== studentId);
        delete this.assignments[student.code];
        delete this.testScores[student.code];
        
        this.saveToStorage('students', this.students);
        this.saveToStorage('assignments', this.assignments);
        this.saveToStorage('testScores', this.testScores);
        
        this.updateStudentList();
        alert('학생이 삭제되었습니다.');
    }
    
    // 단어 추가
    // ========== 단어 세트 관리 ==========
    
    // 단어 세트 생성
    createWordSet() {
        const bookName = document.getElementById('setBookName').value.trim();
        const unitName = document.getElementById('setUnitName').value.trim();
        const sectionName = document.getElementById('setSectionName').value.trim();
        const wordsInput = document.getElementById('setWordsInput').value.trim();
        
        if (!bookName || !unitName) {
            alert('교재명과 단원명을 입력하세요.');
            return;
        }
        
        if (!wordsInput) {
            alert('단어를 입력하세요.');
            return;
        }
        
        // 단어 파싱
        const lines = wordsInput.split('\n');
        const words = [];
        let failCount = 0;
        
        lines.forEach(line => {
            const trimmed = line.trim();
            if (!trimmed) return;
            
            const parts = trimmed.split('-').map(p => p.trim());
            
            if (parts.length !== 2 || !parts[0] || !parts[1]) {
                failCount++;
                return;
            }
            
            words.push({
                id: Date.now() + words.length,
                english: parts[0],
                korean: parts[1]
            });
        });
        
        if (words.length === 0) {
            alert('올바른 형식의 단어가 없습니다.\n형식: 영어 - 한글');
            return;
        }
        
        // 세트 ID 생성
        const setId = `set_${Date.now()}`;
        
        // 세트 이름 생성
        let setName = `${bookName} ${unitName}`;
        if (sectionName) {
            setName += ` - ${sectionName}`;
        }
        
        // 세트 저장
        this.wordSets[setId] = {
            id: setId,
            name: setName,
            book: bookName,
            unit: unitName,
            section: sectionName,
            words: words,
            createdAt: new Date().toISOString()
        };
        
        this.saveToStorage('wordSets', this.wordSets);
        
        // 입력 필드 초기화
        document.getElementById('setBookName').value = '';
        document.getElementById('setUnitName').value = '';
        document.getElementById('setSectionName').value = '';
        document.getElementById('setWordsInput').value = '';
        
        this.updateWordSetsList();
        
        alert(`단어 세트가 생성되었습니다!\n\n세트명: ${setName}\n단어 수: ${words.length}개${failCount > 0 ? `\n실패: ${failCount}개` : ''}`);
    }
    
    // 단어 세트 목록 업데이트
    updateWordSetsList() {
        const container = document.getElementById('wordSetsList');
        const sets = Object.values(this.wordSets);
        
        if (sets.length === 0) {
            container.innerHTML = '<p class="no-data">등록된 단어 세트가 없습니다.</p>';
            return;
        }
        
        container.innerHTML = sets.map(set => `
            <div class="word-set-card" id="wordSet_${set.id}">
                <div class="set-header">
                    <div class="set-info">
                        <h4>${set.name}</h4>
                        <div class="set-meta">
                            <span class="set-badge book">${set.book}</span>
                            <span class="set-badge unit">${set.unit}</span>
                            ${set.section ? `<span class="set-badge section">${set.section}</span>` : ''}
                            <span class="set-badge count">${set.words.length}개 단어</span>
                    </div>
                </div>
                    <div class="set-actions">
                        <button class="btn btn-danger btn-small" onclick="vocabApp.deleteWordSet('${set.id}')">삭제</button>
                    </div>
                </div>
                <div class="set-words-preview">
                    <button class="words-toggle" onclick="vocabApp.toggleSetWords('${set.id}')">단어 보기 ▼</button>
                    <div class="words-list hidden" id="wordsList_${set.id}">
                        ${set.words.map(word => `
                            <div class="word-item">
                                <strong>${word.english}</strong> <span>- ${word.korean}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    // 세트 단어 보기/숨기기
    toggleSetWords(setId) {
        const wordsList = document.getElementById(`wordsList_${setId}`);
        const button = document.querySelector(`#wordSet_${setId} .words-toggle`);
        
        if (wordsList.classList.contains('hidden')) {
            wordsList.classList.remove('hidden');
            button.textContent = '단어 숨기기 ▲';
        } else {
            wordsList.classList.add('hidden');
            button.textContent = '단어 보기 ▼';
        }
    }
    
    // 단어 세트 삭제
    deleteWordSet(setId) {
        const set = this.wordSets[setId];
        if (!set) return;
        
        if (!confirm(`"${set.name}" 세트를 삭제하시겠습니까?\n\n이 세트가 포함된 모든 할당도 영향을 받습니다.`)) return;
        
        delete this.wordSets[setId];
        this.saveToStorage('wordSets', this.wordSets);
        
        this.updateWordSetsList();
        alert('세트가 삭제되었습니다.');
    }
    
    // 학생 선택 드롭다운 업데이트
    updateStudentSetSelect() {
        const select = document.getElementById('studentSetSelect');
        select.innerHTML = '<option value="">학생을 선택하세요</option>';
        
        this.students.forEach(student => {
            select.innerHTML += `<option value="${student.code}">${student.name} (${student.code})</option>`;
        });
    }
    
    // 학생별 세트 섹션 표시
    showStudentSetSection(studentCode) {
        const section = document.getElementById('studentSetSection');
        
        if (!studentCode) {
            section.classList.add('hidden');
            return;
        }
        
        section.classList.remove('hidden');
        this.updateStudentSetsList(studentCode);
    }
    
    // 학생 전용 단어 세트 생성
    createStudentWordSet() {
        const studentCode = document.getElementById('studentSetSelect').value;
        const bookName = document.getElementById('studentSetBookName').value.trim();
        const unitName = document.getElementById('studentSetUnitName').value.trim();
        const sectionName = document.getElementById('studentSetSectionName').value.trim();
        const wordsInput = document.getElementById('studentSetWordsInput').value.trim();
        
        if (!studentCode) {
            alert('학생을 선택하세요.');
            return;
        }
        
        if (!bookName || !unitName) {
            alert('교재명과 단원명을 입력하세요.');
            return;
        }
        
        if (!wordsInput) {
            alert('단어를 입력하세요.');
            return;
        }
        
        // 단어 파싱
        const lines = wordsInput.split('\n');
        const words = [];
        let failCount = 0;
        
        lines.forEach(line => {
            const trimmed = line.trim();
            if (!trimmed) return;
            
            const parts = trimmed.split('-').map(p => p.trim());
            
            if (parts.length !== 2 || !parts[0] || !parts[1]) {
                failCount++;
            return;
        }
        
            words.push({
                id: Date.now() + words.length,
                english: parts[0],
                korean: parts[1]
            });
        });
        
        if (words.length === 0) {
            alert('올바른 형식의 단어가 없습니다.\n형식: 영어 - 한글');
            return;
        }
        
        // 학생 전용 세트 초기화
        if (!this.studentWordSets[studentCode]) {
            this.studentWordSets[studentCode] = {};
        }
        
        // 세트 ID 생성
        const setId = `studentSet_${Date.now()}`;
        
        // 세트 이름 생성
        let setName = `${bookName} ${unitName}`;
        if (sectionName) {
            setName += ` - ${sectionName}`;
        }
        
        // 세트 저장
        this.studentWordSets[studentCode][setId] = {
            id: setId,
            name: setName,
            book: bookName,
            unit: unitName,
            section: sectionName,
            words: words,
            createdAt: new Date().toISOString()
        };
        
        this.saveToStorage('studentWordSets', this.studentWordSets);
        
        // 입력 필드 초기화
        document.getElementById('studentSetBookName').value = '';
        document.getElementById('studentSetUnitName').value = '';
        document.getElementById('studentSetSectionName').value = '';
        document.getElementById('studentSetWordsInput').value = '';
        
        this.updateStudentSetsList(studentCode);
        
        alert(`학생 전용 세트가 생성되었습니다!\n\n세트명: ${setName}\n단어 수: ${words.length}개${failCount > 0 ? `\n실패: ${failCount}개` : ''}`);
    }
    
    // 학생 전용 세트 목록 업데이트
    updateStudentSetsList(studentCode) {
        const container = document.getElementById('studentSetsList');
        const sets = Object.values(this.studentWordSets[studentCode] || {});
        
        if (sets.length === 0) {
            container.innerHTML = '<p class="no-data">등록된 학생 전용 세트가 없습니다.</p>';
            return;
        }
        
        container.innerHTML = sets.map(set => `
            <div class="word-set-card" id="studentSet_${set.id}">
                <div class="set-header">
                    <div class="set-info">
                        <h4>${set.name}</h4>
                        <div class="set-meta">
                            <span class="set-badge book">${set.book}</span>
                            <span class="set-badge unit">${set.unit}</span>
                            ${set.section ? `<span class="set-badge section">${set.section}</span>` : ''}
                            <span class="set-badge count">${set.words.length}개 단어</span>
                        </div>
                    </div>
                    <div class="set-actions">
                        <button class="btn btn-danger btn-small" onclick="vocabApp.deleteStudentSet('${studentCode}', '${set.id}')">삭제</button>
                    </div>
                </div>
                <div class="set-words-preview">
                    <button class="words-toggle" onclick="vocabApp.toggleSetWords('${set.id}')">단어 보기 ▼</button>
                    <div class="words-list hidden" id="wordsList_${set.id}">
                        ${set.words.map(word => `
                            <div class="word-item">
                                <strong>${word.english}</strong> <span>- ${word.korean}</span>
                    </div>
                `).join('')}
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    // 학생 전용 세트 삭제
    deleteStudentSet(studentCode, setId) {
        const set = this.studentWordSets[studentCode]?.[setId];
        if (!set) return;
        
        if (!confirm(`"${set.name}" 세트를 삭제하시겠습니까?`)) return;
        
        delete this.studentWordSets[studentCode][setId];
        this.saveToStorage('studentWordSets', this.studentWordSets);
        
        this.updateStudentSetsList(studentCode);
        alert('세트가 삭제되었습니다.');
    }
    
    // 학생 전용 세트 전체 삭제
    deleteAllStudentSets() {
        const studentCode = document.getElementById('studentSetSelect').value;
        
        if (!studentCode) {
            alert('학생을 선택하세요.');
            return;
        }
        
        const sets = Object.values(this.studentWordSets[studentCode] || {});
        
        if (sets.length === 0) {
            alert('삭제할 세트가 없습니다.');
            return;
        }
        
        if (!confirm(`이 학생의 모든 세트(${sets.length}개)를 삭제하시겠습니까?`)) return;
        
        this.studentWordSets[studentCode] = {};
        this.saveToStorage('studentWordSets', this.studentWordSets);
        this.updateStudentSetsList(studentCode);
        alert('모든 세트가 삭제되었습니다.');
    }
    
    // ========== 단어 할당 관리 ==========
    
    // 할당 탭 업데이트
    updateAssignmentTab() {
        // 오늘 날짜를 기본값으로 설정
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('assignDate').value = today;
        
        // 학생 선택 드롭다운 업데이트
        const selectStudent = document.getElementById('selectStudent');
        selectStudent.innerHTML = '<option value="">학생을 선택하세요</option>';
        
        this.students.forEach(student => {
            selectStudent.innerHTML += `<option value="${student.code}">${student.name} (${student.code})</option>`;
        });
        
        // 할당 현황 업데이트
        this.updateAssignmentList();
        this.updateManageAssignmentSelect();
    }
    
    // 세트 드롭다운 업데이트 (학생 선택 시)
    updateWordSetDropdown(studentCode) {
        const selectWordSet = document.getElementById('selectWordSet');
        const noSetsMessage = document.getElementById('noSetsMessage');
        const assignBtn = document.getElementById('assignSetBtn');
        
        if (!studentCode) {
            selectWordSet.classList.add('hidden');
            noSetsMessage.classList.add('hidden');
            assignBtn.classList.add('hidden');
            return;
        }
        
        // 전체 세트 + 학생 전용 세트
        const globalSets = Object.values(this.wordSets);
        const studentSets = Object.values(this.studentWordSets[studentCode] || {});
        const allSets = [...globalSets, ...studentSets];
        
        if (allSets.length === 0) {
            selectWordSet.classList.add('hidden');
            noSetsMessage.classList.remove('hidden');
            assignBtn.classList.add('hidden');
            return;
        }
        
        selectWordSet.classList.remove('hidden');
        noSetsMessage.classList.add('hidden');
        assignBtn.classList.remove('hidden');
        
        selectWordSet.innerHTML = '<option value="">단어 세트를 선택하세요</option>';
        
        if (globalSets.length > 0) {
            selectWordSet.innerHTML += '<optgroup label="전체 단어 세트">';
            globalSets.forEach(set => {
                selectWordSet.innerHTML += `<option value="${set.id}">${set.name} (${set.words.length}개)</option>`;
            });
            selectWordSet.innerHTML += '</optgroup>';
        }
        
        if (studentSets.length > 0) {
            selectWordSet.innerHTML += '<optgroup label="학생 전용 세트">';
            studentSets.forEach(set => {
                selectWordSet.innerHTML += `<option value="${set.id}">${set.name} (${set.words.length}개)</option>`;
            });
            selectWordSet.innerHTML += '</optgroup>';
        }
    }
    
    // 세트 할당
    assignWordSet() {
        const studentCode = document.getElementById('selectStudent').value;
        const setId = document.getElementById('selectWordSet').value;
        const assignDate = document.getElementById('assignDate').value;
        
        if (!studentCode || !setId || !assignDate) {
            alert('학생, 단어 세트, 날짜를 모두 선택하세요.');
            return;
        }
        
        // 세트 찾기 (전체 or 학생 전용)
        let wordSet = this.wordSets[setId];
        if (!wordSet) {
            wordSet = this.studentWordSets[studentCode]?.[setId];
        }
        
        if (!wordSet) {
            alert('선택한 단어 세트를 찾을 수 없습니다.');
            return;
        }
        
        const assignmentKey = `${studentCode}_${assignDate}`;
        
        // 이미 할당이 있는지 확인
        if (this.assignments[assignmentKey]) {
            if (!confirm(`해당 날짜에 이미 할당이 있습니다.\n기존 할당을 덮어쓰시겠습니까?`)) {
            return;
        }
        }
        
        // 할당 생성
        this.assignments[assignmentKey] = {
            studentCode: studentCode,
            date: assignDate,
            setId: setId,
            setName: wordSet.name,
            words: wordSet.words.map(word => ({
                ...word,
                learned: false,
                assignedAt: new Date().toISOString()
            })),
            completed: false,
            createdAt: new Date().toISOString()
        };
        
        this.saveToStorage('assignments', this.assignments);
        this.updateAssignmentList();
        this.updateManageAssignmentSelect();
        
        const student = this.students.find(s => s.code === studentCode);
        alert(`할당 완료!\n\n학생: ${student.name}\n세트: ${wordSet.name}\n단어 수: ${wordSet.words.length}개\n날짜: ${assignDate}`);
    }
    
    // 할당 관리 드롭다운 업데이트
    updateManageAssignmentSelect() {
        const select = document.getElementById('manageAssignmentSelect');
        select.innerHTML = '<option value="">할당을 선택하세요</option>';
        
        const assignmentEntries = Object.entries(this.assignments)
            .filter(([key]) => key.includes('_'))
            .sort((a, b) => b[1].date.localeCompare(a[1].date));
        
        assignmentEntries.forEach(([key, assignment]) => {
            const student = this.students.find(s => s.code === assignment.studentCode);
            const statusIcon = assignment.completed ? '✅' : '⏳';
            select.innerHTML += `<option value="${key}">${statusIcon} ${student ? student.name : '알 수 없음'} - ${assignment.date}</option>`;
        });
    }
    
    // 할당 현황 업데이트
    updateAssignmentList() {
        const container = document.getElementById('assignmentList');
        
        const assignmentEntries = Object.entries(this.assignments)
            .filter(([key]) => key.includes('_')) // 날짜별 할당만 표시
            .sort((a, b) => b[1].date.localeCompare(a[1].date)); // 날짜 내림차순
        
        if (assignmentEntries.length === 0) {
            container.innerHTML = '<p class="no-data">할당된 단어가 없습니다.</p>';
            return;
        }
        
        container.innerHTML = assignmentEntries.map(([key, assignment]) => {
            const student = this.students.find(s => s.code === assignment.studentCode);
            const words = assignment.words;
            const learnedCount = words.filter(w => w.learned).length;
            const progress = Math.round((learnedCount / words.length) * 100);
            const statusIcon = assignment.completed ? '✅' : '⏳';
            const setName = assignment.setName || '단어 세트';
            
            return `
            <div class="list-item">
                <div>
                        <strong>${statusIcon} ${student ? student.name : '알 수 없음'}</strong><br>
                        <small>📚 ${setName}</small><br>
                        <small>📅 ${assignment.date} | ${words.length}개 단어 중 ${learnedCount}개 학습 완료 (${progress}%)</small>
                </div>
                    <button class="btn btn-warning btn-small" onclick="vocabApp.deleteAssignment('${key}')">삭제</button>
            </div>
            `;
        }).join('');
    }
    
    // 할당 삭제
    deleteAssignment(key) {
        if (!confirm('이 할당을 삭제하시겠습니까?')) return;
        
        delete this.assignments[key];
        this.saveToStorage('assignments', this.assignments);
        
        this.updateAssignmentList();
        this.updateManageAssignmentSelect();
        alert('할당이 삭제되었습니다.');
    }
    
    // 할당 상세 정보 표시
    showAssignmentDetails(key) {
        const section = document.getElementById('manageAssignmentSection');
        
        if (!key) {
            section.classList.add('hidden');
            return;
        }
        
        const assignment = this.assignments[key];
        if (!assignment) {
            section.classList.add('hidden');
            return;
        }
        
        section.classList.remove('hidden');
        
        const student = this.students.find(s => s.code === assignment.studentCode);
        const title = document.getElementById('assignmentInfoTitle');
        title.textContent = `${student ? student.name : '알 수 없음'} - ${assignment.date}`;
        
        this.displayAssignedWords(key);
    }
    
    // 할당된 단어 표시
    displayAssignedWords(key) {
        const container = document.getElementById('assignedWordsList');
        const assignment = this.assignments[key];
        
        if (!assignment || assignment.words.length === 0) {
            container.innerHTML = '<p class="no-data">할당된 단어가 없습니다.</p>';
            return;
        }
        
        container.innerHTML = assignment.words.map((word, index) => `
            <div class="assigned-word-item">
                <div class="word-info">
                    <span class="word-number">${index + 1}</span>
                    <strong>${word.english}</strong> - ${word.korean}
                    ${word.learned ? '<span class="learned-badge">✓ 학습 완료</span>' : ''}
                </div>
                <button class="btn btn-warning btn-small" onclick="vocabApp.removeWordFromAssignment('${key}', ${word.id})">제거</button>
            </div>
        `).join('');
    }
    
    // 할당에서 단어 제거
    removeWordFromAssignment(key, wordId) {
        if (!confirm('이 단어를 할당에서 제거하시겠습니까?')) return;
        
        const assignment = this.assignments[key];
        if (!assignment) return;
        
        assignment.words = assignment.words.filter(w => w.id !== wordId);
        
        if (assignment.words.length === 0) {
            if (confirm('모든 단어가 제거되었습니다. 할당을 삭제하시겠습니까?')) {
                delete this.assignments[key];
            }
        }
        
        this.saveToStorage('assignments', this.assignments);
        this.displayAssignedWords(key);
        this.updateAssignmentList();
        this.updateManageAssignmentSelect();
        alert('단어가 제거되었습니다.');
    }
    
    // 할당 재설정
    resetAssignment(studentCode) {
        if (!confirm('이 학생의 할당을 재설정하시겠습니까?')) return;
        
        delete this.assignments[studentCode];
        this.saveToStorage('assignments', this.assignments);
        
        this.updateAssignmentList();
        alert('할당이 재설정되었습니다.');
    }
    
    // 학습 시작
    startStudy() {
        // 오늘 날짜의 할당 가져오기
        const today = new Date().toISOString().split('T')[0];
        const todayKey = `${this.currentUser.code}_${today}`;
        const todayAssignment = this.assignments[todayKey];
        
        if (!todayAssignment || todayAssignment.words.length === 0) {
            alert('오늘 할당된 단어가 없습니다. 관리자에게 문의하세요.');
            return;
        }
        
        this.currentStudyDate = today;
        this.currentStudyWords = [...todayAssignment.words];
        this.currentStudyIndex = 0;
        this.studyKnownCount = 0;
        this.studyUnknownCount = 0;
        this.showStudyPage();
    }
    
    // 학습 페이지 표시
    showStudyPage() {
        this.showPage('studyPage');
        this.updateStudyPage();
    }
    
    // 학습 페이지 업데이트
    updateStudyPage() {
        if (this.currentStudyIndex >= this.currentStudyWords.length) {
            alert('모든 단어 학습이 완료되었습니다!');
            this.showStudentDashboard();
            return;
        }
        
        const word = this.currentStudyWords[this.currentStudyIndex];
        document.getElementById('studyProgress').textContent = 
            `${this.currentStudyIndex + 1} / ${this.currentStudyWords.length}`;
        document.getElementById('studyWordEnglish').textContent = word.english;
        document.getElementById('studyWordKorean').textContent = word.korean;
        
        // 통계 업데이트
        this.updateStudyStats();
        
        // 뜻 숨기기
        const koreanElement = document.getElementById('studyWordKorean');
        const wordCard = document.getElementById('wordCard');
        const hintElement = wordCard.querySelector('.card-flip-hint');
        
        koreanElement.classList.add('hidden');
        wordCard.classList.remove('flipped');
        if (hintElement) hintElement.classList.remove('hidden');
        
        // 버튼 상태 업데이트
        document.getElementById('prevWordBtn').disabled = this.currentStudyIndex === 0;
        document.getElementById('nextWordBtn').disabled = this.currentStudyIndex === this.currentStudyWords.length - 1;
    }
    
    // 학습 통계 업데이트
    updateStudyStats() {
        const totalWords = this.currentStudyWords.length;
        const remainingWords = totalWords - (this.studyKnownCount + this.studyUnknownCount);
        
        document.getElementById('knownCount').textContent = this.studyKnownCount;
        document.getElementById('unknownCount').textContent = this.studyUnknownCount;
        document.getElementById('remainingCount').textContent = remainingWords;
    }
    
    // 뜻 보기/숨기기 토글
    toggleMeaning() {
        const koreanElement = document.getElementById('studyWordKorean');
        const wordCard = document.getElementById('wordCard');
        const hintElement = wordCard.querySelector('.card-flip-hint');
        
        if (koreanElement.classList.contains('hidden')) {
            koreanElement.classList.remove('hidden');
            wordCard.classList.add('flipped');
            if (hintElement) hintElement.classList.add('hidden');
        } else {
            koreanElement.classList.add('hidden');
            wordCard.classList.remove('flipped');
            if (hintElement) hintElement.classList.remove('hidden');
        }
    }
    
    // 음성 재생
    speakWord() {
        const word = this.currentStudyWords[this.currentStudyIndex];
        if (word && word.english) {
            const utterance = new SpeechSynthesisUtterance(word.english);
            utterance.lang = 'en-US';
            utterance.rate = 0.8; // 조금 천천히
            window.speechSynthesis.speak(utterance);
        }
    }
    
    // 키보드 단축키 처리
    handleKeyboardShortcut(e) {
        // 학습 페이지에서만 작동
        const studyPage = document.getElementById('studyPage');
        if (studyPage.classList.contains('hidden')) return;
        
        // 입력 필드에 포커스가 있으면 무시
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        
        switch(e.key) {
            case 'ArrowLeft': // 왼쪽 화살표 - 알고 있어요
                e.preventDefault();
                this.markWord(true);
                break;
            case 'ArrowRight': // 오른쪽 화살표 - 모르겠어요
                e.preventDefault();
                this.markWord(false);
                break;
            case ' ': // 스페이스바 - 뜻 보기/숨기기
            case 'Spacebar':
                e.preventDefault();
                this.toggleMeaning();
                break;
            case 'ArrowUp': // 위 화살표 - 이전 단어
                e.preventDefault();
                this.prevWord();
                break;
            case 'ArrowDown': // 아래 화살표 - 다음 단어
                e.preventDefault();
                this.nextWord();
                break;
        }
    }
    
    // 이전 단어
    prevWord() {
        if (this.currentStudyIndex > 0) {
            this.currentStudyIndex--;
            this.updateStudyPage();
        }
    }
    
    // 다음 단어
    nextWord() {
        if (this.currentStudyIndex < this.currentStudyWords.length - 1) {
            this.currentStudyIndex++;
            this.updateStudyPage();
        }
    }
    
    // 단어 표시 (알고 있음/모름)
    markWord(known) {
        const wordIndex = this.currentStudyWords[this.currentStudyIndex].id;
        
        // 오늘 날짜의 할당 업데이트
        if (this.currentStudyDate) {
            const todayKey = `${this.currentUser.code}_${this.currentStudyDate}`;
            const todayAssignment = this.assignments[todayKey];
            
            if (todayAssignment) {
                const wordToUpdate = todayAssignment.words.find(w => w.id === wordIndex);
        if (wordToUpdate) {
            wordToUpdate.learned = known;
                }
            }
        }
        
        // 통계 업데이트
        if (known) {
            this.studyKnownCount++;
        } else {
            this.studyUnknownCount++;
        }
        
        this.saveToStorage('assignments', this.assignments);
        
        // 다음 단어로 이동
        if (this.currentStudyIndex < this.currentStudyWords.length - 1) {
            this.nextWord();
        } else {
            // 학습 완료
            this.handleStudyCompletion();
        }
    }
    
    // 학습 완료 처리
    handleStudyCompletion() {
        // 학습 기록 저장
        if (this.currentStudyDate) {
            if (!this.studyHistory[this.currentUser.code]) {
                this.studyHistory[this.currentUser.code] = [];
            }
            
            // 오늘 날짜 기록이 있는지 확인
            const existingIndex = this.studyHistory[this.currentUser.code].findIndex(
                record => record.date === this.currentStudyDate
            );
            
            const newRecord = {
                date: this.currentStudyDate,
                totalWords: this.currentStudyWords.length,
                knownCount: this.studyKnownCount,
                unknownCount: this.studyUnknownCount,
                completedAt: new Date().toISOString()
            };
            
            if (existingIndex >= 0) {
                // 기존 기록 업데이트
                this.studyHistory[this.currentUser.code][existingIndex] = newRecord;
            } else {
                // 새 기록 추가
                this.studyHistory[this.currentUser.code].push(newRecord);
            }
            
            this.saveToStorage('studyHistory', this.studyHistory);
            
            // 할당 완료 표시
            const todayKey = `${this.currentUser.code}_${this.currentStudyDate}`;
            if (this.assignments[todayKey]) {
                this.assignments[todayKey].completed = true;
                this.saveToStorage('assignments', this.assignments);
            }
        }
        
        const message = `🎉 학습 완료!\n\n✓ 알고 있음: ${this.studyKnownCount}개\n? 모름: ${this.studyUnknownCount}개\n📚 총 학습: ${this.currentStudyWords.length}개`;
        
        // 모르는 단어가 있는 경우
        if (this.studyUnknownCount > 0) {
            const retryMessage = `${message}\n\n"모르겠어요" 단어만 다시 학습하시겠습니까?`;
            if (confirm(retryMessage)) {
                this.restudyUnknownWords();
            } else {
            this.showStudentDashboard();
        }
        } else {
            alert(`${message}\n\n완벽합니다! 모든 단어를 알고 계시네요! 🌟`);
            this.showStudentDashboard();
        }
    }
    
    // 모르는 단어만 다시 학습
    restudyUnknownWords() {
        if (!this.currentStudyDate) {
            this.showStudentDashboard();
            return;
        }
        
        const todayKey = `${this.currentUser.code}_${this.currentStudyDate}`;
        const todayAssignment = this.assignments[todayKey];
        
        if (!todayAssignment) {
            this.showStudentDashboard();
            return;
        }
        
        const unknownWords = todayAssignment.words.filter(w => !w.learned);
        
        if (unknownWords.length === 0) {
            alert('모든 단어를 알고 계십니다!');
            this.showStudentDashboard();
            return;
        }
        
        // 모르는 단어로 다시 학습 시작
        this.currentStudyWords = unknownWords;
        this.currentStudyIndex = 0;
        this.studyKnownCount = 0;
        this.studyUnknownCount = 0;
        this.showStudyPage();
    }
    
    // 테스트 시작
    startTest() {
        const assignedWords = this.assignments[this.currentUser.code] || [];
        if (assignedWords.length === 0) {
            alert('할당된 단어가 없습니다. 관리자에게 문의하세요.');
            return;
        }
        
        // 테스트용 단어 선택 (최대 10개)
        const testWords = assignedWords.slice(0, Math.min(10, assignedWords.length));
        this.currentTestWords = this.shuffleArray([...testWords]);
        this.currentTestIndex = 0;
        this.testAnswers = [];
        this.currentScore = 0;
        
        this.showTestPage();
    }
    
    // 배열 섞기
    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }
    
    // 테스트 페이지 표시
    showTestPage() {
        this.showPage('testPage');
        this.updateTestPage();
    }
    
    // 테스트 페이지 업데이트
    updateTestPage() {
        if (this.currentTestIndex >= this.currentTestWords.length) {
            this.showTestResult();
            return;
        }
        
        const word = this.currentTestWords[this.currentTestIndex];
        document.getElementById('testProgress').textContent = 
            `${this.currentTestIndex + 1} / ${this.currentTestWords.length}`;
        document.getElementById('currentScore').textContent = this.currentScore;
        document.getElementById('testWordEnglish').textContent = word.english;
        
        // 선택지 생성
        this.generateAnswerOptions(word);
        
        // 제출 버튼 비활성화
        document.getElementById('submitAnswerBtn').disabled = true;
    }
    
    // 답변 선택지 생성
    generateAnswerOptions(correctWord) {
        const options = [correctWord.korean];
        
        // 다른 단어들에서 오답 선택지 3개 추가
        const otherWords = this.words.filter(w => w.id !== correctWord.id);
        const shuffledOthers = this.shuffleArray(otherWords);
        
        for (let i = 0; i < 3 && i < shuffledOthers.length; i++) {
            options.push(shuffledOthers[i].korean);
        }
        
        // 선택지 섞기
        const shuffledOptions = this.shuffleArray(options);
        
        // HTML 생성
        const optionsContainer = document.getElementById('answerOptions');
        optionsContainer.innerHTML = shuffledOptions.map((option, index) => `
            <div class="answer-option" data-answer="${option}" onclick="vocabApp.selectAnswer('${option}')">
                ${option}
            </div>
        `).join('');
        
        this.correctAnswer = correctWord.korean;
        this.selectedAnswer = null;
    }
    
    // 답변 선택
    selectAnswer(answer) {
        document.querySelectorAll('.answer-option').forEach(option => {
            option.classList.remove('selected');
        });
        
        document.querySelector(`[data-answer="${answer}"]`).classList.add('selected');
        this.selectedAnswer = answer;
        
        document.getElementById('submitAnswerBtn').disabled = false;
    }
    
    // 답변 제출
    submitAnswer() {
        if (!this.selectedAnswer) return;
        
        const isCorrect = this.selectedAnswer === this.correctAnswer;
        
        // 정답/오답 표시
        document.querySelectorAll('.answer-option').forEach(option => {
            const answer = option.dataset.answer;
            if (answer === this.correctAnswer) {
                option.classList.add('correct');
            } else if (answer === this.selectedAnswer && !isCorrect) {
                option.classList.add('wrong');
            }
        });
        
        // 답변 기록
        this.testAnswers.push({
            word: this.currentTestWords[this.currentTestIndex],
            selectedAnswer: this.selectedAnswer,
            correctAnswer: this.correctAnswer,
            isCorrect: isCorrect
        });
        
        if (isCorrect) {
            this.currentScore += 10;
        }
        
        // 잠시 후 다음 문제로
        setTimeout(() => {
            this.currentTestIndex++;
            this.updateTestPage();
        }, 1500);
    }
    
    // 테스트 결과 표시
    showTestResult() {
        const correctCount = this.testAnswers.filter(a => a.isCorrect).length;
        const wrongCount = this.testAnswers.length - correctCount;
        const accuracyRate = Math.round((correctCount / this.testAnswers.length) * 100);
        
        // 점수 저장
        if (!this.testScores[this.currentUser.code]) {
            this.testScores[this.currentUser.code] = [];
        }
        
        this.testScores[this.currentUser.code].push({
            date: new Date().toISOString(),
            score: this.currentScore,
            correctCount: correctCount,
            totalQuestions: this.testAnswers.length,
            accuracy: accuracyRate
        });
        
        this.saveToStorage('testScores', this.testScores);
        
        // 결과 페이지 업데이트
        document.getElementById('finalScore').textContent = this.currentScore;
        document.getElementById('correctCount').textContent = correctCount;
        document.getElementById('wrongCount').textContent = wrongCount;
        document.getElementById('accuracyRate').textContent = accuracyRate;
        
        // 틀린 답 목록
        const wrongAnswers = this.testAnswers.filter(a => !a.isCorrect);
        const wrongAnswersList = document.getElementById('wrongAnswersList');
        
        if (wrongAnswers.length > 0) {
            wrongAnswersList.innerHTML = `
                <h3>틀린 문제</h3>
                ${wrongAnswers.map(answer => `
                    <div class="wrong-answer-item">
                        <div>
                            <strong>${answer.word.english}</strong><br>
                            <small>정답: ${answer.correctAnswer} | 선택: ${answer.selectedAnswer}</small>
                        </div>
                    </div>
                `).join('')}
            `;
        } else {
            wrongAnswersList.innerHTML = '<p class="no-data">모든 문제를 맞혔습니다! 🎉</p>';
        }
        
        this.showPage('testResultPage');
    }
    
    // 복습 시작
    startReview() {
        const assignedWords = this.assignments[this.currentUser.code] || [];
        const unlearnedWords = assignedWords.filter(w => !w.learned);
        
        if (unlearnedWords.length === 0) {
            alert('복습할 단어가 없습니다. 모든 단어를 학습했습니다!');
            return;
        }
        
        this.currentStudyWords = unlearnedWords;
        this.currentStudyIndex = 0;
        this.studyKnownCount = 0;
        this.studyUnknownCount = 0;
        this.showStudyPage();
    }
    
    // 틀린 답 복습
    reviewWrongAnswers() {
        const wrongAnswers = this.testAnswers.filter(a => !a.isCorrect);
        if (wrongAnswers.length === 0) {
            alert('틀린 문제가 없습니다!');
            return;
        }
        
        this.currentStudyWords = wrongAnswers.map(a => a.word);
        this.currentStudyIndex = 0;
        this.studyKnownCount = 0;
        this.studyUnknownCount = 0;
        this.showStudyPage();
    }
}

// 앱 인스턴스 생성
let vocabApp;

// DOM 로드 후 앱 시작
document.addEventListener('DOMContentLoaded', () => {
    vocabApp = new VocabApp();
});
