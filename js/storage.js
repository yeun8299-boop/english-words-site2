// 로컬 스토리지 관리 모듈
const StorageManager = {
    // 데이터 로드
    load(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error loading from storage:', error);
            return null;
        }
    },
    
    // 데이터 저장
    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error('Error saving to storage:', error);
            return false;
        }
    },
    
    // 데이터 삭제
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Error removing from storage:', error);
            return false;
        }
    },
    
    // 전체 데이터 초기화
    clear() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
            console.error('Error clearing storage:', error);
            return false;
        }
    },
    
    // 특정 키 존재 여부 확인
    exists(key) {
        return localStorage.getItem(key) !== null;
    },
    
    // 모든 데이터 백업 (JSON 파일로 다운로드)
    exportAllData() {
        const allData = {};
        
        // 모든 저장된 키의 데이터를 수집
        Object.values(STORAGE_KEYS).forEach(key => {
            const data = this.load(key);
            if (data !== null) {
                allData[key] = data;
            }
        });
        
        // 백업 메타데이터 추가
        allData._backup_info = {
            date: new Date().toISOString(),
            version: '1.0',
            keys: Object.keys(allData)
        };
        
        // JSON 파일로 다운로드
        const jsonString = JSON.stringify(allData, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `영단어학습_백업_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        return true;
    },
    
    // 백업 파일에서 데이터 복구
    importAllData(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    
                    // 백업 정보 제거
                    delete data._backup_info;
                    
                    let restoredCount = 0;
                    
                    // 모든 데이터 복구
                    Object.entries(data).forEach(([key, value]) => {
                        if (this.save(key, value)) {
                            restoredCount++;
                        }
                    });
                    
                    resolve({ success: true, count: restoredCount });
                } catch (error) {
                    reject({ success: false, error: error.message });
                }
            };
            
            reader.onerror = () => {
                reject({ success: false, error: '파일을 읽을 수 없습니다.' });
            };
            
            reader.readAsText(file);
        });
    }
};

// 데이터 키 상수
const STORAGE_KEYS = {
    STUDENTS: 'students',
    BOOKS: 'books',                    // 교재 목록
    STUDENT_PROGRESS: 'studentProgress', // 학생별 학습 진도
    ASSIGNMENTS: 'assignments',         // 날짜별 할당
    TESTS: 'tests',                     // 테스트 목록
    TEST_RESULTS: 'testResults',        // 테스트 결과
    BOOKMARKS: 'bookmarks',             // 북마크한 단어
    TEST_SCORES: 'testScores',
    STUDY_HISTORY: 'studyHistory',
    ADMIN_PASSWORD: 'adminPassword',
    SETTINGS: 'settings',               // 사용자별 설정 (예: 자동 발음)
    GAMIFICATION: 'gamification',       // 게이미피케이션 상태 저장
    REWARD_CONFIG: 'rewardConfig'       // 보상 규칙 설정 (옵션)
};
