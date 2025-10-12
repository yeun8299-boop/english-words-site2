// 교재 관리 모듈 (3계층: 교재 → 유닛/챕터 → 단어)
const BookManager = {
    // 교재 생성 (빈 교재 또는 첫 유닛과 함께)
    createBook(bookName, description = '') {
        const books = StorageManager.load(STORAGE_KEYS.BOOKS) || [];
        
        const book = {
            id: `book_${Date.now()}`,
            name: bookName.trim(),
            description: description.trim(),
            units: [], // 유닛 배열
            createdAt: new Date().toISOString()
        };
        
        books.push(book);
        StorageManager.save(STORAGE_KEYS.BOOKS, books);
        
        return book;
    },
    
    // 교재에 유닛 추가
    addUnit(bookId, unitName, words = []) {
        const books = this.getAllBooks();
        const book = books.find(b => b.id === bookId);
        
        if (!book) return { success: false, error: '교재를 찾을 수 없습니다.' };
        
        const unit = {
            id: `unit_${Date.now()}`,
            name: unitName.trim(),
            words: words.map((word, index) => ({
                ...word,
                originalIndex: index,
                id: `word_${Date.now()}_${index}`
            })),
            totalCount: words.length,
            createdAt: new Date().toISOString()
        };
        
        book.units.push(unit);
        StorageManager.save(STORAGE_KEYS.BOOKS, books);
        
        return { success: true, unit };
    },
    
    // 유닛에 단어 추가
    addWordsToUnit(bookId, unitId, newWords) {
        const books = this.getAllBooks();
        const book = books.find(b => b.id === bookId);
        
        if (!book) return { success: false, error: '교재를 찾을 수 없습니다.' };
        
        const unit = book.units.find(u => u.id === unitId);
        if (!unit) return { success: false, error: '유닛을 찾을 수 없습니다.' };
        
        const currentLength = unit.words.length;
        const wordsToAdd = newWords.map((word, index) => ({
            ...word,
            originalIndex: currentLength + index,
            id: `word_${Date.now()}_${currentLength + index}`
        }));
        
        unit.words.push(...wordsToAdd);
        unit.totalCount = unit.words.length;
        
        StorageManager.save(STORAGE_KEYS.BOOKS, books);
        return { success: true };
    },
    
    // 교재 목록 가져오기
    getAllBooks() {
        return StorageManager.load(STORAGE_KEYS.BOOKS) || [];
    },
    
    // 특정 교재 가져오기
    getBook(bookId) {
        const books = this.getAllBooks();
        return books.find(b => b.id === bookId);
    },
    
    // 특정 유닛 가져오기
    getUnit(bookId, unitId) {
        const book = this.getBook(bookId);
        if (!book) return null;
        
        return book.units.find(u => u.id === unitId);
    },
    
    // 교재 삭제
    deleteBook(bookId) {
        const books = this.getAllBooks();
        const filtered = books.filter(b => b.id !== bookId);
        StorageManager.save(STORAGE_KEYS.BOOKS, filtered);
        return { success: true };
    },
    
    // 유닛 삭제
    deleteUnit(bookId, unitId) {
        const books = this.getAllBooks();
        const book = books.find(b => b.id === bookId);
        
        if (!book) return { success: false, error: '교재를 찾을 수 없습니다.' };
        
        book.units = book.units.filter(u => u.id !== unitId);
        StorageManager.save(STORAGE_KEYS.BOOKS, books);
        return { success: true };
    },
    
    // 유닛에서 단어 삭제
    deleteWordFromUnit(bookId, unitId, wordId) {
        const books = this.getAllBooks();
        const book = books.find(b => b.id === bookId);
        
        if (!book) return { success: false, error: '교재를 찾을 수 없습니다.' };
        
        const unit = book.units.find(u => u.id === unitId);
        if (!unit) return { success: false, error: '유닛을 찾을 수 없습니다.' };
        
        unit.words = unit.words.filter(w => w.id !== wordId);
        unit.totalCount = unit.words.length;
        
        StorageManager.save(STORAGE_KEYS.BOOKS, books);
        return { success: true };
    },
    
    // 유닛의 단어 범위 가져오기
    getWordsRangeFromUnit(bookId, unitId, startIndex, count) {
        const unit = this.getUnit(bookId, unitId);
        if (!unit) return [];
        
        return unit.words.slice(startIndex, startIndex + count);
    },
    
    // CSV 파싱 (대량 등록용)
    parseCSV(csvText) {
        const lines = csvText.split('\n').map(line => line.trim()).filter(line => line);
        const words = [];
        
        for (const rawLine of lines) {
            const line = rawLine.trim();
            // Find the first occurrence of either ',' or '-' and split ONCE.
            const commaIdx = line.indexOf(',');
            const dashIdx = line.indexOf('-');
            let splitIdx = -1;
            let delimLen = 1; // both are single-char delimiters

            if (commaIdx >= 0 && dashIdx >= 0) {
                splitIdx = Math.min(commaIdx, dashIdx);
            } else if (commaIdx >= 0) {
                splitIdx = commaIdx;
            } else if (dashIdx >= 0) {
                splitIdx = dashIdx;
            }

            if (splitIdx < 0) continue; // no known delimiter, skip

            const left = line.slice(0, splitIdx).trim();
            const right = line.slice(splitIdx + delimLen).trim();

            if (left && right) {
                words.push({
                    english: left,
                    korean: right
                });
            }
        }
        
        return words;
    },
    
    // 교재 정보 업데이트
    updateBook(bookId, updates) {
        const books = this.getAllBooks();
        const book = books.find(b => b.id === bookId);
        
        if (!book) return { success: false, error: '교재를 찾을 수 없습니다.' };
        
        // units는 업데이트하지 않음 (별도 메서드 사용)
        if (updates.name) book.name = updates.name;
        if (updates.description !== undefined) book.description = updates.description;
        
        StorageManager.save(STORAGE_KEYS.BOOKS, books);
        return { success: true };
    },
    
    // 유닛 정보 업데이트
    updateUnit(bookId, unitId, updates) {
        const books = this.getAllBooks();
        const book = books.find(b => b.id === bookId);
        
        if (!book) return { success: false, error: '교재를 찾을 수 없습니다.' };
        
        const unit = book.units.find(u => u.id === unitId);
        if (!unit) return { success: false, error: '유닛을 찾을 수 없습니다.' };
        
        if (updates.name) unit.name = updates.name;
        
        StorageManager.save(STORAGE_KEYS.BOOKS, books);
        return { success: true };
    },
    
    // 교재의 총 단어 수 계산
    getTotalWordCount(bookId) {
        const book = this.getBook(bookId);
        if (!book) return 0;
        
        return book.units.reduce((total, unit) => total + unit.totalCount, 0);
    },
    
    // 교재의 총 유닛 수
    getTotalUnitCount(bookId) {
        const book = this.getBook(bookId);
        if (!book) return 0;
        
        return book.units.length;
    }
};

// 학습 진도 관리 모듈 (유닛 단위)
const ProgressManager = {
    // 학생의 유닛별 진도 가져오기
    getProgress(studentCode, bookId, unitId) {
        const allProgress = StorageManager.load(STORAGE_KEYS.STUDENT_PROGRESS) || {};
        const key = `${studentCode}_${bookId}_${unitId}`;
        
        return allProgress[key] || {
            studentCode,
            bookId,
            unitId,
            currentIndex: 0,
            completedCount: 0,
            lastStudyDate: null
        };
    },
    
    // 진도 업데이트
    updateProgress(studentCode, bookId, unitId, currentIndex, completedCount) {
        const allProgress = StorageManager.load(STORAGE_KEYS.STUDENT_PROGRESS) || {};
        const key = `${studentCode}_${bookId}_${unitId}`;
        
        allProgress[key] = {
            studentCode,
            bookId,
            unitId,
            currentIndex,
            completedCount,
            lastStudyDate: new Date().toISOString().split('T')[0]
        };
        
        StorageManager.save(STORAGE_KEYS.STUDENT_PROGRESS, allProgress);
    },
    
    // 다음 학습할 단어 범위 계산
    getNextWordsRange(studentCode, bookId, unitId, dailyCount) {
        const progress = this.getProgress(studentCode, bookId, unitId);
        const startIndex = progress.currentIndex;
        
        return {
            startIndex,
            endIndex: startIndex + dailyCount,
            dailyCount
        };
    },
    
    // 학생의 모든 진도 가져오기
    getAllProgress(studentCode) {
        const allProgress = StorageManager.load(STORAGE_KEYS.STUDENT_PROGRESS) || {};
        const studentProgress = {};
        
        for (const key in allProgress) {
            if (key.startsWith(studentCode + '_')) {
                studentProgress[key] = allProgress[key];
            }
        }
        
        return studentProgress;
    }
};

// 할당 관리 모듈 (유닛 단위 할당 + 자동 채우기)
const AssignmentManager = {
    // 유닛 할당
    assignUnit(studentCode, bookId, unitId, date, dailyCount) {
        console.log('🔵 assignUnit 시작:', { studentCode, bookId, unitId, date, dailyCount });
        
        const book = BookManager.getBook(bookId);
        if (!book) {
            console.error('❌ 교재를 찾을 수 없음:', bookId);
            return { success: false, error: '교재를 찾을 수 없습니다.' };
        }
        console.log('✅ 교재 찾음:', book.name);
        
        const unit = BookManager.getUnit(bookId, unitId);
        if (!unit) {
            console.error('❌ 유닛을 찾을 수 없음:', unitId);
            return { success: false, error: '유닛을 찾을 수 없습니다.' };
        }
        console.log('✅ 유닛 찾음:', unit.name, '단어 수:', unit.words.length);
        
        const progress = ProgressManager.getProgress(studentCode, bookId, unitId);
        const startIndex = progress.currentIndex;
        console.log('📊 학습 진도:', { startIndex, currentIndex: progress.currentIndex });
        
        // 단어 가져오기
        const words = BookManager.getWordsRangeFromUnit(bookId, unitId, startIndex, dailyCount);
        console.log('📝 가져온 단어:', words.length, '개');
        
        if (words.length === 0) {
            console.error('❌ 학습할 단어가 없음');
            return { success: false, error: '더 이상 학습할 단어가 없습니다.' };
        }
        
        const assignmentKey = `${studentCode}_${date}`;
        const assignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS) || {};
        console.log('📂 기존 할당 개수:', Object.keys(assignments).length);
        
        assignments[assignmentKey] = {
            studentCode,
            date,
            bookId,
            bookName: book.name,
            unitId,
            unitName: unit.name,
            startIndex,
            endIndex: startIndex + words.length,
            dailyCount: dailyCount, // 목표 단어 수 저장
            words: words.map(w => ({
                ...w,
                learned: false,
                isKnown: false
            })),
            deletedWordIds: [],
            completed: false,
            createdAt: new Date().toISOString()
        };
        
        console.log('💾 할당 데이터 생성:', assignments[assignmentKey]);
        
        const saveResult = StorageManager.save(STORAGE_KEYS.ASSIGNMENTS, assignments);
        console.log('💾 저장 결과:', saveResult);
        
        // 저장 후 확인
        const saved = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS);
        console.log('✅ 저장 확인:', saved ? Object.keys(saved).length + '개 할당' : '없음');
        
        // 할당과 동시에 테스트도 자동 생성 (기본: 모두 뜻쓰기)
        const testId = `test_${Date.now()}`;
        const tests = StorageManager.load(STORAGE_KEYS.TESTS) || [];
        
        const autoTest = {
            id: testId,
            studentCode,
            bookId,
            bookName: book.name,
            unitId,
            unitName: unit.name,
            assignmentKey,
            assignmentDate: date,
            words: Utils.shuffle(words.map(w => ({
                ...w,
                testType: 'korean' // 기본값: 뜻 쓰기
            }))),
            completed: false,
            autoGenerated: true, // 자동 생성 표시
            createdAt: new Date().toISOString()
        };
        
        tests.push(autoTest);
        StorageManager.save(STORAGE_KEYS.TESTS, tests);
        
        console.log('✅ 할당과 함께 테스트 자동 생성:', testId);
        
        return { success: true, assignment: assignments[assignmentKey], testId };
    },
    
    // 할당에서 단어 삭제 + 자동 채우기
    deleteWordFromAssignment(assignmentKey, wordId) {
        const assignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS) || {};
        const assignment = assignments[assignmentKey];
        
        if (!assignment) return { success: false, error: '할당을 찾을 수 없습니다.' };
        
        // 삭제된 단어 추적
        assignment.deletedWordIds.push(wordId);
        assignment.words = assignment.words.filter(w => w.id !== wordId);
        
        // 자동 채우기: dailyCount를 유지하기 위해 다음 단어 가져오기
        const targetCount = assignment.dailyCount || (assignment.endIndex - assignment.startIndex);
        const currentCount = assignment.words.length;
        
        if (currentCount < targetCount) {
            const unit = BookManager.getUnit(assignment.bookId, assignment.unitId);
            if (unit) {
                // 현재 endIndex부터 하나 가져오기
                const nextWord = unit.words[assignment.endIndex];
                if (nextWord && !assignment.deletedWordIds.includes(nextWord.id)) {
                    assignment.words.push({
                        ...nextWord,
                        learned: false,
                        isKnown: false
                    });
                    assignment.endIndex++; // 범위 확장
                }
            }
        }
        
        StorageManager.save(STORAGE_KEYS.ASSIGNMENTS, assignments);
        return { success: true };
    },
    
    // 할당 가져오기
    getAssignment(studentCode, date) {
        const assignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS) || {};
        const key = `${studentCode}_${date}`;
        return assignments[key];
    },
    
    // 할당 가져오기 (키로)
    getAssignmentByKey(assignmentKey) {
        const assignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS) || {};
        return assignments[assignmentKey];
    },
    
    // 단어 학습 상태 업데이트
    updateWordStatus(assignmentKey, wordId, isKnown) {
        const assignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS) || {};
        const assignment = assignments[assignmentKey];
        
        if (!assignment) return { success: false };
        
        const word = assignment.words.find(w => w.id === wordId);
        if (word) {
            word.learned = true;
            word.isKnown = isKnown;
        }
        
        StorageManager.save(STORAGE_KEYS.ASSIGNMENTS, assignments);
        return { success: true };
    },
    
    // 할당 완료 처리
    completeAssignment(assignmentKey) {
        const assignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS) || {};
        const assignment = assignments[assignmentKey];
        
        if (!assignment) return { success: false };
        
        assignment.completed = true;
        assignment.completedAt = new Date().toISOString();
        
        // 진도 업데이트
        const completedCount = assignment.words.filter(w => w.learned).length;
        ProgressManager.updateProgress(
            assignment.studentCode,
            assignment.bookId,
            assignment.unitId,
            assignment.endIndex,
            completedCount
        );
        
        StorageManager.save(STORAGE_KEYS.ASSIGNMENTS, assignments);
        return { success: true };
    },
    
    // 할당 삭제
    deleteAssignment(assignmentKey) {
        const assignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS) || {};
        delete assignments[assignmentKey];
        StorageManager.save(STORAGE_KEYS.ASSIGNMENTS, assignments);
        return { success: true };
    },
    
    // 모든 할당 가져오기
    getAllAssignments() {
        return StorageManager.load(STORAGE_KEYS.ASSIGNMENTS) || {};
    },
    
    // 학생별 할당 가져오기
    getStudentAssignments(studentCode) {
        const allAssignments = this.getAllAssignments();
        const studentAssignments = {};
        
        for (const key in allAssignments) {
            if (key.startsWith(studentCode + '_')) {
                studentAssignments[key] = allAssignments[key];
            }
        }
        
        return studentAssignments;
    },
    
    // 날짜별로 정렬된 할당 목록
    getSortedAssignments() {
        const assignments = this.getAllAssignments();
        return Object.entries(assignments)
            .filter(([key, value]) => {
                // 올바른 할당 객체만 필터링 (배열이나 잘못된 데이터 제외)
                const isValid = value && 
                               typeof value === 'object' && 
                               !Array.isArray(value) && 
                               value.date && 
                               value.studentCode;
                
                if (!isValid) {
                    console.warn('⚠️ 잘못된 할당 데이터 발견:', key, value);
                }
                
                return isValid;
            })
            .sort((a, b) => b[1].date.localeCompare(a[1].date))
            .map(([key, value]) => ({ key, ...value }));
    }
};

// 테스트 관리 모듈
const TestManager = {
    // 테스트 생성
    createTest(studentCode, bookId, unitId, testType, dueDate) {
        const book = BookManager.getBook(bookId);
        if (!book) return { success: false, error: '교재를 찾을 수 없습니다.' };
        
        const unit = BookManager.getUnit(bookId, unitId);
        if (!unit) return { success: false, error: '유닛을 찾을 수 없습니다.' };
        
        const testId = `test_${Date.now()}`;
        const tests = StorageManager.load(STORAGE_KEYS.TESTS) || [];
        
        const test = {
            id: testId,
            studentCode,
            bookId,
            bookName: book.name,
            unitId,
            unitName: unit.name,
            testType, // 'korean' or 'english'
            dueDate,
            words: Utils.shuffle([...unit.words]), // 단어 순서 섞기
            completed: false,
            createdAt: new Date().toISOString()
        };
        
        tests.push(test);
        StorageManager.save(STORAGE_KEYS.TESTS, tests);
        
        return { success: true, test };
    },
    
    // 모든 테스트 가져오기
    getAllTests() {
        return StorageManager.load(STORAGE_KEYS.TESTS) || [];
    },
    
    // 학생별 테스트 가져오기
    getStudentTests(studentCode) {
        const allTests = this.getAllTests();
        return allTests.filter(t => t.studentCode === studentCode && !t.completed);
    },
    
    // 특정 테스트 가져오기
    getTest(testId) {
        const tests = this.getAllTests();
        return tests.find(t => t.id === testId);
    },
    
    // 테스트 제출
    submitTest(testId, answers) {
        const tests = this.getAllTests();
        const test = tests.find(t => t.id === testId);
        
        if (!test) return { success: false, error: '테스트를 찾을 수 없습니다.' };
        
        // 채점
        let correctCount = 0;
        const results = test.words.map((word, index) => {
            const userAnswer = (answers[index] || '').trim().toLowerCase();
            const tType = (word.testType || test.testType || 'korean');
            const correctRaw = tType === 'korean' ? (word.korean || '') : (word.english || '');
            const correctAnswer = correctRaw.toLowerCase();
            // 허용 답안: 뜻쓰기의 경우 콤마/슬래시/세미콜론으로 구분된 여러 뜻 중 하나면 정답 처리
            const variants = (tType === 'korean'
                ? correctRaw.split(/[,/;]+/)
                : [correctRaw]
            ).map(s => s.trim().toLowerCase()).filter(Boolean);
            const isCorrect = variants.includes(userAnswer);
            if (isCorrect) correctCount++;
            
            return {
                word,
                userAnswer: answers[index] || '',
                correctAnswer: tType === 'korean' ? word.korean : word.english,
                isCorrect
            };
        });
        
        // 테스트 완료 처리
        test.completed = true;
        test.completedAt = new Date().toISOString();
        test.score = Math.round((correctCount / test.words.length) * 100);
        test.results = results;
        
        StorageManager.save(STORAGE_KEYS.TESTS, tests);
        
        // 테스트 결과 저장
        const testResults = StorageManager.load(STORAGE_KEYS.TEST_RESULTS) || {};
        if (!testResults[test.studentCode]) {
            testResults[test.studentCode] = [];
        }
        
        testResults[test.studentCode].push({
            testId,
            bookName: test.bookName,
            unitName: test.unitName,
            testType: test.testType,
            score: test.score,
            correctCount,
            totalCount: test.words.length,
            date: test.completedAt.split('T')[0]
        });
        
        StorageManager.save(STORAGE_KEYS.TEST_RESULTS, testResults);
        
        return { success: true, score: test.score, results };
    },
    
    // 테스트 삭제
    deleteTest(testId) {
        const tests = this.getAllTests();
        const filtered = tests.filter(t => t.id !== testId);
        StorageManager.save(STORAGE_KEYS.TESTS, filtered);
        return { success: true };
    }
};

// 북마크 관리 모듈
const BookmarkManager = {
    // 북마크 추가/제거 토글
    toggleBookmark(studentCode, word) {
        const bookmarks = StorageManager.load(STORAGE_KEYS.BOOKMARKS) || {};
        
        if (!bookmarks[studentCode]) {
            bookmarks[studentCode] = [];
        }
        
        const index = bookmarks[studentCode].findIndex(
            w => w.id === word.id || (w.english === word.english && w.korean === word.korean)
        );
        
        if (index >= 0) {
            // 이미 북마크된 경우 제거
            bookmarks[studentCode].splice(index, 1);
        } else {
            // 북마크 추가
            bookmarks[studentCode].push({
                ...word,
                bookmarkedAt: new Date().toISOString()
            });
        }
        
        StorageManager.save(STORAGE_KEYS.BOOKMARKS, bookmarks);
        
        return { success: true, isBookmarked: index < 0 };
    },
    
    // 북마크 확인
    isBookmarked(studentCode, word) {
        const bookmarks = StorageManager.load(STORAGE_KEYS.BOOKMARKS) || {};
        
        if (!bookmarks[studentCode]) return false;
        
        return bookmarks[studentCode].some(
            w => w.id === word.id || (w.english === word.english && w.korean === word.korean)
        );
    },
    
    // 학생의 모든 북마크 가져오기
    getBookmarks(studentCode) {
        const bookmarks = StorageManager.load(STORAGE_KEYS.BOOKMARKS) || {};
        return bookmarks[studentCode] || [];
    },
    
    // 북마크 삭제
    removeBookmark(studentCode, wordId) {
        const bookmarks = StorageManager.load(STORAGE_KEYS.BOOKMARKS) || {};
        
        if (bookmarks[studentCode]) {
            bookmarks[studentCode] = bookmarks[studentCode].filter(
                w => w.id !== wordId
            );
            StorageManager.save(STORAGE_KEYS.BOOKMARKS, bookmarks);
        }
        
        return { success: true };
    }
};
