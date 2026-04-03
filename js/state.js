export const STATE = {
    currentLessonId: "lesson1",
    steps: [],
    currentStepIndex: 0,
    xp: parseInt(localStorage.getItem("tef_xp")) || 0,
    lessonProgress: JSON.parse(localStorage.getItem("tef_progress")) || {},
    correctAnswers: 0,
    totalQuizzes: 0,
    selectedOptionIndex: null,
    isTransitioning: false,
    theme: localStorage.getItem("tef_theme") || "light"
};

export function saveProgress() {
    STATE.lessonProgress[STATE.currentLessonId] = STATE.currentStepIndex;
    localStorage.setItem("tef_progress", JSON.stringify(STATE.lessonProgress));
}

export function addXP(amount, xpDisplay) {
    STATE.xp += amount;
    localStorage.setItem("tef_xp", STATE.xp);
    if (xpDisplay) {
        xpDisplay.textContent = STATE.xp;
        gsap.to(xpDisplay, { scale: 1.5, color: '#f59e0b', duration: 0.2, yoyo: true, repeat: 1 });
    }
}

export function updateXPDisplay(xpDisplay) {
    if (xpDisplay) xpDisplay.textContent = STATE.xp;
}
