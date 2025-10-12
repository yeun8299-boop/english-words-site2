// 공통 유틸리티 함수
const Utils = {
    // 날짜 포맷팅
    formatDate(date) {
        const d = typeof date === 'string' ? new Date(date) : date;
        return d.toLocaleDateString('ko-KR', { 
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },
    
    // 오늘 날짜 (YYYY-MM-DD)
    getTodayString() {
        return new Date().toISOString().split('T')[0];
    },
    
    // 페이지 표시/숨기기
    showPage(pageId) {
        document.querySelectorAll('.page').forEach(page => {
            page.classList.add('hidden');
        });
        document.getElementById(pageId)?.classList.remove('hidden');
    },
    
    // 요소 표시/숨기기
    show(elementId) {
        document.getElementById(elementId)?.classList.remove('hidden');
    },
    
    hide(elementId) {
        document.getElementById(elementId)?.classList.add('hidden');
    },
    
    toggle(elementId) {
        document.getElementById(elementId)?.classList.toggle('hidden');
    },
    
    // 알림 메시지
    showAlert(message, type = 'info') {
        alert(message);
    },
    
    // 확인 대화상자
    confirm(message) {
        return confirm(message);
    },
    
    // Text-to-Speech
    speak(text, lang = 'en-US') {
        if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch (_) {}
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = lang;
            utterance.rate = 0.8;
            speechSynthesis.speak(utterance);
        }
    },
    
    // 배열 섞기 (Fisher-Yates)
    shuffle(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    },
    
    // 진도율 계산
    calculateProgress(current, total) {
        if (total === 0) return 0;
        return Math.round((current / total) * 100);
    },
    
    // HTML 이스케이프
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },
    
    // 로딩 표시
    showLoading(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.innerHTML = '<div class="loading">로딩 중...</div>';
        }
    },
    
    // 데이터 없음 메시지
    showNoData(elementId, message = '데이터가 없습니다.') {
        const element = document.getElementById(elementId);
        if (element) {
            element.innerHTML = `<p class="no-data">${message}</p>`;
        }
    }
};

// 학생 관리 유틸리티
const StudentManager = {
    // 학생 추가
    addStudent(name, code) {
        const students = StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
        
        if (students.find(s => s.code === code)) {
            return { success: false, error: '이미 존재하는 학생 코드입니다.' };
        }
        
        const student = {
            id: `student_${Date.now()}`,
            name: name.trim(),
            code: code.trim(),
            createdAt: new Date().toISOString()
        };
        
        students.push(student);
        StorageManager.save(STORAGE_KEYS.STUDENTS, students);
        
        return { success: true, student };
    },
    
    // 학생 목록 가져오기
    getAllStudents() {
        return StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
    },
    
    // 학생 삭제
    deleteStudent(code) {
        const students = this.getAllStudents();
        const filtered = students.filter(s => s.code !== code);
        StorageManager.save(STORAGE_KEYS.STUDENTS, filtered);
    },
    
    // 학생 찾기
    findStudent(code) {
        const students = this.getAllStudents();
        return students.find(s => s.code === code);
    }
};

