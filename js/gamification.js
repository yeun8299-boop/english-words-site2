// 게이미피케이션 모듈
// - 학생별: xp, level, points, streak, lastActiveDate, badges
// - 이벤트 기반 award: word_known, assignment_completed, test_completed, perfect_test, daily_login

const GamificationManager = {
    // 기본 규칙 (관리자 설정이 있으면 override)
    defaultConfig: {
        xpCurve: 'linear', // 'linear' | 'quadratic'
        baseXp: 100,       // level 1 -> 2 필요 XP
        stepXp: 25,        // 레벨당 증가치 (linear)
        // 이벤트 보상
        rewards: {
            daily_login: { xp: 5, points: 2 },
            word_known: { xp: 2, points: 1 },
            assignment_completed: { xp: 30, points: 10 },
            test_completed: { xpPer10Score: 1, pointsPer20Score: 1 }, // 80점 -> xp 8, points 4
            perfect_test: { xp: 10, points: 20, badge: 'perfect_score' }
        },
        badges: {
            perfect_score: { name: '퍼펙트', desc: '테스트 만점 달성' },
            streak_3: { name: '연속 3일', desc: '3일 연속 학습' },
            streak_7: { name: '연속 7일', desc: '7일 연속 학습' },
            streak_14: { name: '연속 14일', desc: '14일 연속 학습' }
        }
    },

    // 상태 보장
    ensureState(code) {
        const all = StorageManager.load(STORAGE_KEYS.GAMIFICATION) || {};
        if (!all[code]) {
            all[code] = {
                xp: 0,
                level: 1,
                points: 0,
                streak: 0,
                lastActiveDate: null,
                badges: []
            };
            StorageManager.save(STORAGE_KEYS.GAMIFICATION, all);
        }
        return all[code];
    },

    getConfig() {
        const cfg = StorageManager.load(STORAGE_KEYS.REWARD_CONFIG);
        return cfg ? { ...this.defaultConfig, ...cfg } : this.defaultConfig;
    },

    getState(code) {
        const all = StorageManager.load(STORAGE_KEYS.GAMIFICATION) || {};
        return all[code] || this.ensureState(code);
    },

    saveState(code, state) {
        const all = StorageManager.load(STORAGE_KEYS.GAMIFICATION) || {};
        all[code] = state;
        StorageManager.save(STORAGE_KEYS.GAMIFICATION, all);
        return state;
    },

    // 연속 학습 갱신 (하루 최초 활동 시 호출)
    tickStreak(code) {
        const state = this.getState(code);
        const today = Utils.getTodayString();
        if (state.lastActiveDate === today) return state; // 이미 처리됨

        if (!state.lastActiveDate) {
            state.streak = 1;
        } else {
            const prev = new Date(state.lastActiveDate);
            const next = new Date(prev);
            next.setDate(prev.getDate() + 1);
            const nextStr = next.toISOString().split('T')[0];
            state.streak = (nextStr === today) ? (state.streak + 1) : 1;
        }

        state.lastActiveDate = today;

        // 스트릭 배지
        const cfg = this.getConfig();
        const thresholds = [3, 7, 14];
        thresholds.forEach(d => {
            const badgeId = `streak_${d}`;
            if (state.streak >= d && !state.badges.includes(badgeId) && cfg.badges[badgeId]) {
                state.badges.push(badgeId);
            }
        });

        return this.saveState(code, state);
    },

    // XP/레벨
    needXpForNext(level) {
        const cfg = this.getConfig();
        if (cfg.xpCurve === 'quadratic') {
            return Math.pow(level, 2) * 100;
        }
        return cfg.baseXp + (level - 1) * cfg.stepXp;
    },

    addXP(code, amount, reason = '') {
        if (!amount || amount <= 0) return this.getState(code);
        const state = this.getState(code);
        state.xp += amount;
        let leveledUp = false;
        while (state.xp >= this.needXpForNext(state.level)) {
            state.xp -= this.needXpForNext(state.level);
            state.level += 1;
            leveledUp = true;
        }
        this.saveState(code, state);
        if (leveledUp && typeof showTemporaryMessage === 'function') {
            showTemporaryMessage(`레벨업! Lv ${state.level}`);
        }
        return state;
    },

    addPoints(code, amount, reason = '') {
        if (!amount || amount <= 0) return this.getState(code);
        const state = this.getState(code);
        state.points += amount;
        return this.saveState(code, state);
    },

    addBadge(code, badgeId) {
        const state = this.getState(code);
        if (!state.badges.includes(badgeId)) {
            state.badges.push(badgeId);
            this.saveState(code, state);
        }
        return state;
    },

    getLevelProgress(state) {
        const need = this.needXpForNext(state.level);
        const cur = Math.max(0, Math.min(state.xp, need));
        return Math.round((cur / need) * 100);
    },

    // 이벤트 보상
    award(event, payload) {
        const cfg = this.getConfig();
        const code = payload?.code;
        if (!code) return;

        // 현재 상태 스냅샷 (daily_login 중복 방지에 사용)
        const prevState = this.getState(code);
        const today = Utils.getTodayString();

        // 스트릭 갱신: 하루 최초 활동
        this.tickStreak(code);

        switch (event) {
            case 'daily_login': {
                // 같은 날 여러 번 호출되어도 1회만 보상
                if (prevState.lastActiveDate !== today) {
                    const r = cfg.rewards.daily_login;
                    this.addXP(code, r.xp, event);
                    this.addPoints(code, r.points, event);
                }
                break;
            }
            case 'word_known': {
                const r = cfg.rewards.word_known;
                this.addXP(code, r.xp, event);
                this.addPoints(code, r.points, event);
                break;
            }
            case 'assignment_completed': {
                const r = cfg.rewards.assignment_completed;
                this.addXP(code, r.xp, event);
                this.addPoints(code, r.points, event);
                break;
            }
            case 'test_completed': {
                const score = Math.max(0, Math.min(100, Number(payload.score) || 0));
                const r = cfg.rewards.test_completed;
                this.addXP(code, Math.round((score / 10) * (r.xpPer10Score || 1)), event);
                this.addPoints(code, Math.round((score / 20) * (r.pointsPer20Score || 1)), event);
                break;
            }
            case 'perfect_test': {
                const r = cfg.rewards.perfect_test;
                this.addXP(code, r.xp, event);
                this.addPoints(code, r.points, event);
                if (r.badge) this.addBadge(code, r.badge);
                break;
            }
        }
    }
};
