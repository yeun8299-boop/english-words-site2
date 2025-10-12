// 인증 관리 모듈
const AuthManager = {
    ADMIN_PASSWORD: 'admin123',
    
    // 현재 사용자 정보
    currentUser: null,
    isAdmin: false,
    
    // 학생 로그인
    loginStudent(code) {
        const students = StorageManager.load(STORAGE_KEYS.STUDENTS) || [];
        const student = students.find(s => s.code === code);
        
        if (student) {
            this.currentUser = student;
            this.isAdmin = false;
            sessionStorage.setItem('currentUser', JSON.stringify(student));
            sessionStorage.setItem('isAdmin', 'false');
            return { success: true, user: student };
        }
        
        return { success: false, error: '존재하지 않는 학생 코드입니다.' };
    },
    
    // 관리자 로그인
    loginAdmin(password) {
        if (password === this.ADMIN_PASSWORD) {
            this.currentUser = { name: '관리자', code: 'admin' };
            this.isAdmin = true;
            sessionStorage.setItem('currentUser', JSON.stringify(this.currentUser));
            sessionStorage.setItem('isAdmin', 'true');
            return { success: true, user: this.currentUser };
        }
        
        return { success: false, error: '비밀번호가 올바르지 않습니다.' };
    },
    
    // 로그아웃
    logout() {
        this.currentUser = null;
        this.isAdmin = false;
        sessionStorage.removeItem('currentUser');
        sessionStorage.removeItem('isAdmin');
    },
    
    // 세션 복구 (페이지 새로고침 시)
    restoreSession() {
        const userStr = sessionStorage.getItem('currentUser');
        const isAdminStr = sessionStorage.getItem('isAdmin');
        
        if (userStr) {
            this.currentUser = JSON.parse(userStr);
            this.isAdmin = isAdminStr === 'true';
            return true;
        }
        
        return false;
    },
    
    // 인증 확인
    isAuthenticated() {
        return this.currentUser !== null;
    },
    
    // 관리자 권한 확인
    isAdminUser() {
        return this.isAdmin;
    },
    
    // 현재 사용자 정보 가져오기
    getCurrentUser() {
        return this.currentUser;
    }
};


