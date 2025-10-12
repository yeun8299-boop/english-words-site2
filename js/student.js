// ?숈깮 ?섏씠吏 ?곹깭 愿由?const StudentApp = {
    currentAssignment: null,
    currentWords: [],
    currentIndex: 0,
    knownCount: 0,
    unknownCount: 0,
    isReviewMode: false
};

// 페이지 초기화
document.addEventListener('DOMContentLoaded', () => {
    // ?몄쬆 ?뺤씤
    if (!AuthManager.restoreSession() || AuthManager.isAdminUser()) {
        window.location.href = 'index.html';
        return;
    }
    
    // ??쒕낫??濡쒕뱶
    updateDashboard();
    
    // ?ㅻ낫???대깽??    document.addEventListener('keydown', handleKeyboard);
});

// 濡쒓렇?꾩썐
function logout() {
    AuthManager.logout();
    window.location.href = 'index.html';
}

// ??쒕낫?쒕줈 ?뚯븘媛湲?function backToDashboard() {
    Utils.showPage('dashboardPage');
    updateDashboard();
}

// ??쒕낫???낅뜲?댄듃
function updateDashboard() {
    const user = AuthManager.getCurrentUser();
    document.getElementById('studentName').textContent = user.name;
    
    // Gamification: ?쇱씪 ?쒕룞 諛??곹깭 ?쒖떆 媛깆떊
    try {
        if (typeof GamificationManager !== 'undefined') {
            // 泥?吏꾩엯 ??streak 諛섏쁺 諛??쇱씪 濡쒓렇??蹂댁긽
            GamificationManager.award('daily_login', { code: user.code });
            const state = GamificationManager.getState(user.code);
            const progress = GamificationManager.getLevelProgress(state);
            const lvEl = document.getElementById('gmLevel');
            const xpEl = document.getElementById('gmXpBar');
            const ptEl = document.getElementById('gmPoints');
            const stEl = document.getElementById('gmStreak');
            if (lvEl) lvEl.textContent = `Lv ${state.level}`;
            if (xpEl) xpEl.style.width = progress + '%';
            if (ptEl) ptEl.textContent = state.points;
            if (stEl) stEl.textContent = state.streak;
        }
    } catch (_) {}
    
    // ?ㅻ뒛 ?좊떦 媛?몄삤湲?    const today = Utils.getTodayString();
    const assignment = AssignmentManager.getAssignment(user.code, today);
    
    if (!assignment) {
        // ?좊떦 ?놁쓬
        document.getElementById('totalWords').textContent = '0';
        document.getElementById('learnedWords').textContent = '0';
        document.getElementById('remainingWords').textContent = '0';
        document.getElementById('progressBar').style.width = '0%';
        document.getElementById('progressText').textContent = '?ㅻ뒛 ?좊떦???⑥뼱媛 ?놁뒿?덈떎';
        document.getElementById('todayBookInfo').classList.add('hidden');
        document.getElementById('studyBtn').disabled = true;
        document.getElementById('reviewBtn').style.display = 'none';
        Utils.showNoData('studyHistory', '?꾩쭅 ?숈뒿 湲곕줉???놁뒿?덈떎.');
        return;
    }
    
    // 援먯옱 ?뺣낫 ?쒖떆
    document.getElementById('todayBookName').textContent = assignment.bookName;
    document.getElementById('todayUnitName').textContent = assignment.unitName || '';
    document.getElementById('todayBookInfo').classList.remove('hidden');
    
    // ?듦퀎 ?낅뜲?댄듃
    const learnedCount = assignment.words.filter(w => w.learned).length;
    const totalCount = assignment.words.length;
    const remainingCount = totalCount - learnedCount;
    const progress = Utils.calculateProgress(learnedCount, totalCount);
    
    document.getElementById('totalWords').textContent = totalCount;
    document.getElementById('learnedWords').textContent = learnedCount;
    document.getElementById('remainingWords').textContent = remainingCount;
    document.getElementById('progressBar').style.width = progress + '%';
    document.getElementById('progressText').textContent = progress + '% ?꾨즺';
    
    // ?숈뒿 踰꾪듉 ?쒖꽦??    document.getElementById('studyBtn').disabled = false;
    
    // 蹂듭뒿 踰꾪듉 (紐⑤Ⅴ???⑥뼱媛 ?덉쑝硫??쒖떆)
    const unknownWords = assignment.words.filter(w => w.learned === false && w.reviewed);
    if (unknownWords.length > 0) {
        document.getElementById('reviewBtn').style.display = 'block';
    } else {
        document.getElementById('reviewBtn').style.display = 'none';
    }
    
    // ?숈뒿 湲곕줉 ?쒖떆
    updateStudyHistory(user.code);
    
    // ?湲?以묒씤 ?뚯뒪???쒖떆
    updatePendingTests();
    
    // 遺곷쭏??蹂듭뒿 踰꾪듉 ?곹깭 ?낅뜲?댄듃
    const bookmarks = BookmarkManager.getBookmarks(user.code);
    const bookmarkBtn = document.getElementById('bookmarkReviewBtn');
    if (bookmarkBtn) {
        if (bookmarks.length > 0) {
            bookmarkBtn.textContent = `狩?遺곷쭏??蹂듭뒿 (${bookmarks.length}媛?`;
        } else {
            bookmarkBtn.textContent = '狩?遺곷쭏??蹂듭뒿';
        }
    }
    
    // ?뚯뒪??踰꾪듉 ?곹깭 ?낅뜲?댄듃
    const tests = TestManager.getStudentTests(user.code);
    const testBtn = document.getElementById('testStartBtn');
    if (testBtn) {
        if (tests.length > 0) {
            testBtn.textContent = `?뱷 ?⑥뼱 ?뚯뒪??(${tests.length}媛??湲?`;
            testBtn.disabled = false;
            testBtn.style.opacity = '1';
            testBtn.style.cursor = 'pointer';
        } else {
            testBtn.textContent = '?뱷 ?⑥뼱 ?뚯뒪??;
            testBtn.disabled = true;
            testBtn.style.opacity = '0.5';
            testBtn.style.cursor = 'not-allowed';
        }
    }
}

// ?숈뒿 湲곕줉 ?쒖떆
function updateStudyHistory(studentCode) {
    const container = document.getElementById('studyHistory');
    const history = StorageManager.load(STORAGE_KEYS.STUDY_HISTORY) || {};
    const userHistory = history[studentCode] || [];
    
    if (userHistory.length === 0) {
        Utils.showNoData('studyHistory', '?꾩쭅 ?숈뒿 湲곕줉???놁뒿?덈떎.');
        return;
    }
    
    // 理쒓렐 7??    const recentHistory = userHistory.slice(-7).reverse();
    
    container.innerHTML = recentHistory.map(record => {
        const accuracy = Utils.calculateProgress(record.knownCount, record.totalCount);
        const bookInfo = record.bookName ? `${record.bookName}${record.unitName ? ' - ' + record.unitName : ''}` : '?⑥뼱 ?숈뒿';
        return `
            <div class="history-item">
                <div class="history-date">?뱟 ${record.date}</div>
                <div style="font-size: 0.9rem; color: #667eea; margin-bottom: 0.25rem;">?뱴 ${bookInfo}</div>
                <div class="history-stats">
                    <span class="history-total">?꾩껜: ${record.totalCount}媛?/span>
                    <span class="history-known">??${record.knownCount}媛?/span>
                    <span class="history-unknown">??${record.unknownCount}媛?/span>
                    <span class="history-accuracy">${accuracy}% ?뺣떟瑜?/span>
                </div>
            </div>
        `;
    }).join('');
}

// ?숈뒿 ?쒖옉
document.getElementById('studyBtn')?.addEventListener('click', () => {
    startStudy(false);
});

// 蹂듭뒿 ?쒖옉
document.getElementById('reviewBtn')?.addEventListener('click', () => {
    startStudy(true);
});

function startStudy(reviewMode = false) {
    const user = AuthManager.getCurrentUser();
    const today = Utils.getTodayString();
    const assignment = AssignmentManager.getAssignment(user.code, today);
    
    if (!assignment) {
        Utils.showAlert('?ㅻ뒛 ?좊떦???⑥뼱媛 ?놁뒿?덈떎.');
        return;
    }
    
    StudentApp.isReviewMode = reviewMode;
    
    if (reviewMode) {
        // 蹂듭뒿 紐⑤뱶: 紐⑤Ⅴ???⑥뼱留?        StudentApp.currentWords = assignment.words.filter(w => w.learned === false && w.reviewed);
        if (StudentApp.currentWords.length === 0) {
            Utils.showAlert('蹂듭뒿???⑥뼱媛 ?놁뒿?덈떎.');
            return;
        }
        // learned ?곹깭 珥덇린??(?ㅼ떆 ?숈뒿)
        StudentApp.currentWords.forEach(w => w.learned = false);
    } else {
        // ?쇰컲 紐⑤뱶: 紐⑤뱺 ?⑥뼱
        StudentApp.currentWords = assignment.words;
    }
    
    StudentApp.currentAssignment = assignment;
    StudentApp.currentIndex = 0;
    StudentApp.knownCount = 0;
    StudentApp.unknownCount = 0;
    
    Utils.showPage('studyPage');
    updateStudyPage();
}

// ?숈뒿 ?섏씠吏 ?낅뜲?댄듃
function updateStudyPage() {
    if (StudentApp.currentIndex >= StudentApp.currentWords.length) {
        completeStudy();
        return;
    }
    
    const word = StudentApp.currentWords[StudentApp.currentIndex];
    
    // ?⑥뼱 ?쒖떆
    document.getElementById('wordEnglish').textContent = word.english;
    document.getElementById('wordKorean').textContent = word.korean;
    document.getElementById('wordKorean').classList.add('hidden');
    document.getElementById('wordCard').classList.remove('flipped');
    
    // 遺곷쭏???곹깭 ?낅뜲?댄듃
    updateBookmarkButton();
    
    // ?먮룞 諛쒖쓬 ?좉? UI ?곹깭 諛섏쁺 諛??먮룞 ?ъ깮
    try {
        const user = AuthManager.getCurrentUser();
        const autoOn = getAutoSpeak(user.code);
        updateAutoSpeakButton(autoOn);
        if (autoOn) {
            speakWord();
        }
    } catch (_) {}

    // 吏꾨룄 ?쒖떆
    document.getElementById('knownCount').textContent = StudentApp.knownCount;
    document.getElementById('unknownCount').textContent = StudentApp.unknownCount;
    document.getElementById('currentProgress').textContent = StudentApp.currentIndex + 1;
    document.getElementById('totalProgress').textContent = StudentApp.currentWords.length;
}

// ??蹂닿린/?④린湲?function toggleMeaning() {
    const koreanEl = document.getElementById('wordKorean');
    const cardEl = document.getElementById('wordCard');
    
    koreanEl.classList.toggle('hidden');
    cardEl.classList.toggle('flipped');
}

// ?뚯꽦 ?ъ깮
function speakWord() {
    const word = StudentApp.currentWords[StudentApp.currentIndex];
    if (word) {
        Utils.speak(word.english, 'en-US');
    }
}

// ?먮룞 諛쒖쓬 ?ㅼ젙 濡쒕뱶/???諛??좉?
function getAutoSpeak(code) {
    const all = StorageManager.load(STORAGE_KEYS.SETTINGS) || {};
    return !!(all[code]?.autoSpeak);
}

function setAutoSpeak(code, value) {
    const all = StorageManager.load(STORAGE_KEYS.SETTINGS) || {};
    const cur = all[code] || {};
    cur.autoSpeak = !!value;
    all[code] = cur;
    StorageManager.save(STORAGE_KEYS.SETTINGS, all);
}

function updateAutoSpeakButton(on) {
    const btn = document.getElementById('autoSpeakToggle');
    if (!btn) return;
    if (on) {
        btn.classList.add('bookmarked');
        btn.title = '?먮룞 諛쒖쓬: 耳쒖쭚 (?대┃?섏뿬 ?꾧린)';
    } else {
        btn.classList.remove('bookmarked');
        btn.title = '?먮룞 諛쒖쓬: 爰쇱쭚 (?대┃?섏뿬 耳쒓린)';
    }
}

function toggleAutoSpeak() {
    const user = AuthManager.getCurrentUser();
    const on = getAutoSpeak(user.code);
    setAutoSpeak(user.code, !on);
    updateAutoSpeakButton(!on);
    showTemporaryMessage(!on ? '?먮룞 諛쒖쓬 耳쒖쭚' : '?먮룞 諛쒖쓬 爰쇱쭚');
}

// ?⑥뼱 ?됯? (?뚭퀬 ?덉뼱??紐⑤Ⅴ寃좎뼱??
function markWord(known) {
    const word = StudentApp.currentWords[StudentApp.currentIndex];
    
    if (known) {
        word.learned = true;
        word.reviewed = true;
        StudentApp.knownCount++;
        // Gamification: ?⑥뼱 ?숈뒿 ?깃났 蹂댁긽
        try {
            const user = AuthManager.getCurrentUser();
            if (user && typeof GamificationManager !== 'undefined') {
                GamificationManager.award('word_known', { code: user.code });
            }
        } catch (_) {}
    } else {
        word.learned = false;
        word.reviewed = true;
        StudentApp.unknownCount++;
    }
    
    // ?ㅼ쓬 ?⑥뼱濡?    StudentApp.currentIndex++;
    updateStudyPage();
}

// ?ㅻ낫???⑥텞??function handleKeyboard(e) {
    // ?숈뒿 ?섏씠吏?먯꽌留??묐룞
    if (!document.getElementById('studyPage').classList.contains('hidden')) {
        if (e.code === 'Space') {
            e.preventDefault();
            toggleMeaning();
        } else if (e.code === 'ArrowLeft') {
            e.preventDefault();
            markWord(true);
        } else if (e.code === 'ArrowRight') {
            e.preventDefault();
            markWord(false);
        }
    }
}

// ?숈뒿 ?꾨즺
function completeStudy() {
    const user = AuthManager.getCurrentUser();
    const today = Utils.getTodayString();
    
    // ?좊떦 ?낅뜲?댄듃
    const assignments = StorageManager.load(STORAGE_KEYS.ASSIGNMENTS) || {};
    const key = `${user.code}_${today}`;
    
    if (assignments[key]) {
        // ?⑥뼱 ?곹깭 ?낅뜲?댄듃
        StudentApp.currentWords.forEach(studiedWord => {
            const word = assignments[key].words.find(w => w.id === studiedWord.id);
            if (word) {
                word.learned = studiedWord.learned;
                word.reviewed = studiedWord.reviewed;
            }
        });
        
        // 紐⑤뱺 ?⑥뼱瑜??숈뒿?덈뒗吏 ?뺤씤
        const allLearned = assignments[key].words.every(w => w.reviewed);
        if (allLearned) {
            assignments[key].completed = true;
            
            // 吏꾨룄 ?낅뜲?댄듃
            if (assignments[key].bookId) {
                ProgressManager.updateProgress(
                    user.code,
                    assignments[key].bookId,
                    assignments[key].endIndex
                );
            }
            // Gamification: 怨쇱젣 ?꾨즺 蹂댁긽
            try {
                if (typeof GamificationManager !== 'undefined') {
                    GamificationManager.award('assignment_completed', { code: user.code });
                }
            } catch (_) {}
        }
        
        StorageManager.save(STORAGE_KEYS.ASSIGNMENTS, assignments);
    }
    
    // ?숈뒿 湲곕줉 ???    const history = StorageManager.load(STORAGE_KEYS.STUDY_HISTORY) || {};
    if (!history[user.code]) {
        history[user.code] = [];
    }
    
    // ?ㅻ뒛 湲곕줉???덈뒗吏 ?뺤씤
    const todayRecordIndex = history[user.code].findIndex(r => r.date === today);
    
    const record = {
        date: today,
        bookName: StudentApp.currentAssignment.bookName,
        unitName: StudentApp.currentAssignment.unitName,
        totalCount: StudentApp.currentWords.length,
        knownCount: StudentApp.knownCount,
        unknownCount: StudentApp.unknownCount,
        timestamp: new Date().toISOString()
    };
    
    if (todayRecordIndex >= 0) {
        // 湲곗〈 湲곕줉 ?낅뜲?댄듃 (?꾩쟻)
        history[user.code][todayRecordIndex].totalCount += record.totalCount;
        history[user.code][todayRecordIndex].knownCount += record.knownCount;
        history[user.code][todayRecordIndex].unknownCount += record.unknownCount;
    } else {
        // ??湲곕줉 異붽?
        history[user.code].push(record);
    }
    
    StorageManager.save(STORAGE_KEYS.STUDY_HISTORY, history);
    
    // ?꾨즺 硫붿떆吏
    const accuracy = Utils.calculateProgress(StudentApp.knownCount, StudentApp.currentWords.length);
    let message = `?숈뒿 ?꾨즺! ?럦\n\n`;
    message += `???뚭퀬 ?덉뼱?? ${StudentApp.knownCount}媛?n`;
    message += `??紐⑤Ⅴ寃좎뼱?? ${StudentApp.unknownCount}媛?n`;
    message += `?뱤 ?뺣떟瑜? ${accuracy}%`;
    
    if (StudentApp.unknownCount > 0 && !StudentApp.isReviewMode) {
        message += `\n\n紐⑤Ⅴ???⑥뼱瑜??ㅼ떆 蹂듭뒿?섏떆寃좎뒿?덇퉴?`;
        if (Utils.confirm(message)) {
            startStudy(true); // 蹂듭뒿 紐⑤뱶濡??ъ떆??            return;
        }
    } else {
        Utils.showAlert(message);
    }
    
    // ?뚯뒪???쒖븞
    const tests = TestManager.getStudentTests(user.code);
    if (tests.length > 0) {
        if (confirm('?⑥뼱 ?뚯뒪?몃? ?쒖옉?섏떆寃좎뒿?덇퉴?\n\n?숈뒿???댁슜??諛붾줈 ?뚯뒪?명빐蹂댁꽭??')) {
            quickStartTest();
            return;
        }
    }
    
    // ??쒕낫?쒕줈 ?뚯븘媛湲?    backToDashboard();
}

// ===== ?뚯뒪??湲곕뒫 =====
const TestApp = {
    currentTest: null,
    currentQuestionIndex: 0,
    answers: []
};

// ?湲?以묒씤 ?뚯뒪??紐⑸줉 ?낅뜲?댄듃
function updatePendingTests() {
    const user = AuthManager.getCurrentUser();
    const tests = TestManager.getStudentTests(user.code);
    const container = document.getElementById('pendingTests');
    const card = document.getElementById('pendingTestsCard');
    
    if (tests.length === 0) {
        card.style.display = 'none';
        return;
    }
    
    card.style.display = 'block';
    
    container.innerHTML = tests.map(test => `
        <div class="list-item" style="display: flex; justify-content: space-between; align-items: center;">
            <div>
                <strong>${test.bookName} - ${test.unitName}</strong>
                <div style="color: #7f8c8d; font-size: 0.9rem; margin-top: 0.3rem;">
                    ?뱤 ${test.words.length}臾몄젣 | ?뱟 ?숈뒿?? ${test.assignmentDate || test.createdAt.split('T')[0]}
                </div>
            </div>
            <button class="btn btn-primary" onclick="startTest('${test.id}')">?쒖옉?섍린</button>
        </div>
    `).join('');
}

// 鍮좊Ⅸ ?뚯뒪???쒖옉 (硫붾돱 踰꾪듉??
function quickStartTest() {
    const user = AuthManager.getCurrentUser();
    const tests = TestManager.getStudentTests(user.code);
    
    if (tests.length === 0) {
        alert('?湲?以묒씤 ?뚯뒪?멸? ?놁뒿?덈떎.\n\n愿由ъ옄媛 ?⑥뼱瑜??좊떦?섎㈃ ?먮룞?쇰줈 ?뚯뒪?멸? ?앹꽦?⑸땲??');
        return;
    }
    
    // 泥?踰덉㎏ ?湲?以묒씤 ?뚯뒪???쒖옉
    startTest(tests[0].id);
}

// ?뚯뒪???쒖옉
function startTest(testId) {
    const test = TestManager.getTest(testId);
    
    if (!test) {
        alert('?뚯뒪?몃? 李얠쓣 ???놁뒿?덈떎.');
        return;
    }
    
    TestApp.currentTest = test;
    TestApp.currentQuestionIndex = 0;
    TestApp.answers = new Array(test.words.length).fill('');
    
    // ?뚯뒪???뺣낫 ?쒖떆
    document.getElementById('testTitle').textContent = `${test.bookName} - ${test.unitName}`;
    document.getElementById('testInfo').textContent = `${test.words.length}臾몄젣`;
    
    // 泥?臾몄젣 ?쒖떆
    showTestQuestion();
    
    // ?뚯뒪???섏씠吏濡??대룞
    Utils.showPage('testPage');
    
    // ?낅젰 ?꾨뱶???ъ빱??    document.getElementById('testAnswer').focus();
}

// ?뚯뒪??臾몄젣 ?쒖떆
function showTestQuestion() {
    const test = TestApp.currentTest;
    const index = TestApp.currentQuestionIndex;
    const word = test.words[index];
    
    // 吏꾪뻾瑜??낅뜲?댄듃
    const progress = ((index + 1) / test.words.length) * 100;
    document.getElementById('testProgress').style.width = progress + '%';
    document.getElementById('testProgressText').textContent = `${index + 1} / ${test.words.length}`;
    
    // 臾몄젣 ?좏삎 諛?吏덈Ц ?쒖떆
    const qType = (word.testType || test.testType || 'korean');
    if (qType === 'korean') {
        // ???곌린: ?곸뼱 蹂닿퀬 ?쒓? ?낅젰
        document.getElementById('testQuestionType').textContent = '?뱷 ???곌린 (?쒓?濡??듯븯?몄슂)';
        document.getElementById('testQuestion').textContent = word.english;
        (function(){ const ans=document.getElementById('testAnswer'); if(ans) ans.placeholder='한글 뜻을 입력하세요'; })();
    } else {
        // ?ㅽ렆留??곌린: ?쒓? 蹂닿퀬 ?곸뼱 ?낅젰
        document.getElementById('testQuestionType').textContent = '?랃툘 ?ㅽ렆留??곌린 (?곸뼱濡??듯븯?몄슂)';
        document.getElementById('testQuestion').textContent = word.korean;
        (function(){ const ans=document.getElementById('testAnswer'); if(ans) ans.placeholder='영어 스펠링을 입력하세요'; })();
    }
    
    // ?댁쟾 ?듭븞???덉쑝硫??쒖떆
    document.getElementById('testAnswer').value = TestApp.answers[index] || '';
    
    // 留덉?留?臾몄젣??寃쎌슦 踰꾪듉 ?띿뒪??蹂寃?    const btn = document.querySelector('#testPage .btn-success');
    if (index === test.words.length - 1) {
        btn.textContent = '?쒖텧?섍린 ??;
    } else {
        btn.textContent = '?ㅼ쓬 臾몄젣 ??;
    }
}

// ?듭븞 ?쒖텧
function submitTestAnswer() {
    const answer = document.getElementById('testAnswer').value.trim();
    
    // ?듭븞 ???    TestApp.answers[TestApp.currentQuestionIndex] = answer;
    
    // ?ㅼ쓬 臾몄젣濡?    if (TestApp.currentQuestionIndex < TestApp.currentTest.words.length - 1) {
        TestApp.currentQuestionIndex++;
        showTestQuestion();
        document.getElementById('testAnswer').value = '';
        document.getElementById('testAnswer').focus();
    } else {
        // 紐⑤뱺 臾몄젣 ?꾨즺 - ?쒖텧
        finishTest();
    }
}

// ?뚯뒪???꾨즺
function finishTest() {
    const result = TestManager.submitTest(TestApp.currentTest.id, TestApp.answers);
    
    if (!result.success) {
        alert('?뚯뒪???쒖텧 ?ㅽ뙣: ' + result.error);
        return;
    }
    
    // 寃곌낵 ?쒖떆
    showTestResult(result);
}

// ?뚯뒪??寃곌낵 ?쒖떆
function showTestResult(result) {
    const score = result.score;
    // Gamification: ?뚯뒪???꾨즺 蹂댁긽 諛?留뚯젏 蹂대꼫??    try {
        if (typeof GamificationManager !== 'undefined') {
            const user = AuthManager.getCurrentUser();
            GamificationManager.award('test_completed', { code: user.code, score: score });
            if (score === 100) {
                GamificationManager.award('perfect_test', { code: user.code });
            }
        }
    } catch (_) {}
    const results = result.results;
    const correctCount = results.filter(r => r.isCorrect).length;
    const totalCount = results.length;
    
    // ?먯닔 ?쒖떆
    document.getElementById('testScore').textContent = score + '??;
    document.getElementById('testScoreDetail').textContent = `${correctCount} / ${totalCount} ?뺣떟`;
    document.getElementById('resultProgress').style.width = score + '%';
    
    // ?곸꽭 寃곌낵 ?쒖떆
    const resultsContainer = document.getElementById('testResults');
    resultsContainer.innerHTML = results.map((r, index) => {
        const icon = r.isCorrect ? '?? : '??;
        const bgColor = r.isCorrect ? 'rgba(46, 213, 115, 0.1)' : 'rgba(231, 76, 60, 0.1)';
        const borderColor = r.isCorrect ? '#27ae60' : '#e74c3c';
        
        return `
            <div style="padding: 1rem; margin-bottom: 0.8rem; background: ${bgColor}; border-left: 4px solid ${borderColor}; border-radius: 8px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                    <strong>${index + 1}. ${r.word.english} - ${r.word.korean}</strong>
                    <span style="font-size: 1.5rem;">${icon}</span>
                </div>
                ${!r.isCorrect ? `
                    <div style="margin-top: 0.5rem; font-size: 0.9rem; color: #7f8c8d;">
                        <div>???? <span style="color: #e74c3c; font-weight: 600;">${r.userAnswer || '(?놁쓬)'}</span></div>
                        <div>?뺣떟: <span style="color: #27ae60; font-weight: 600;">${r.correctAnswer}</span></div>
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
    
    // 寃곌낵 ?섏씠吏濡??대룞
    Utils.showPage('testResultPage');
    
    // ??쒕낫???낅뜲?댄듃 (?湲?以묒씤 ?뚯뒪??紐⑸줉 媛깆떊)
    updateDashboard();
}

// ?뚯뒪??痍⑥냼
function cancelTest() {
    if (confirm('?뚯뒪?몃? 痍⑥냼?섏떆寃좎뒿?덇퉴?\n(吏꾪뻾 ?곹솴????λ릺吏 ?딆뒿?덈떎)')) {
        backToDashboard();
    }
}

// ===== 遺곷쭏??湲곕뒫 =====
// 遺곷쭏???좉?
function toggleBookmark() {
    const word = StudentApp.currentWords[StudentApp.currentIndex];
    const user = AuthManager.getCurrentUser();
    
    const result = BookmarkManager.toggleBookmark(user.code, word);
    
    if (result.success) {
        updateBookmarkButton();
        
        // ?쇰뱶諛?        const msg = result.isBookmarked ? '遺곷쭏?ъ뿉 異붽??섏뿀?듬땲??狩? : '遺곷쭏?ъ뿉???쒓굅?섏뿀?듬땲??;
        showTemporaryMessage(msg);
    }
}

// 遺곷쭏??踰꾪듉 ?곹깭 ?낅뜲?댄듃
function updateBookmarkButton() {
    const word = StudentApp.currentWords[StudentApp.currentIndex];
    const user = AuthManager.getCurrentUser();
    const btn = document.getElementById('bookmarkBtn');
    
    if (!btn) return;
    
    const isBookmarked = BookmarkManager.isBookmarked(user.code, word);
    
    if (isBookmarked) {
        btn.classList.add('bookmarked');
    } else {
        btn.classList.remove('bookmarked');
    }
}

// ?꾩떆 硫붿떆吏 ?쒖떆
function showTemporaryMessage(message) {
    const msgEl = document.createElement('div');
    msgEl.textContent = message;
    msgEl.style.cssText = `
        position: fixed;
        top: 20%;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 1rem 2rem;
        border-radius: 8px;
        font-weight: 600;
        z-index: 9999;
        animation: fadeInOut 2s ease;
    `;
    document.body.appendChild(msgEl);
    
    setTimeout(() => {
        msgEl.remove();
    }, 2000);
}

// 遺곷쭏???⑥뼱 蹂듭뒿 ?쒖옉
function startBookmarkReview() {
    const user = AuthManager.getCurrentUser();
    const bookmarks = BookmarkManager.getBookmarks(user.code);
    
    if (bookmarks.length === 0) {
        alert('遺곷쭏?ы븳 ?⑥뼱媛 ?놁뒿?덈떎.');
        return;
    }
    
    StudentApp.currentWords = bookmarks;
    StudentApp.currentIndex = 0;
    StudentApp.knownCount = 0;
    StudentApp.unknownCount = 0;
    StudentApp.isReviewMode = true;
    StudentApp.currentAssignment = null; // 遺곷쭏??蹂듭뒿? ?좊떦怨?臾닿?
    
    Utils.showPage('studyPage');
    updateStudyPage();
}

