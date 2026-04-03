import { STATE, saveProgress, addXP, updateXPDisplay } from './state.js';
import { renderStep, populateSidebarLessons, closeSidebar } from './ui.js';

document.addEventListener("DOMContentLoaded", () => {
    
    // --- DOM Elements ---
    const EL = {
        cardContainer: document.getElementById("card-container"),
        nextBtn: document.getElementById("next-btn"),
        progressBar: document.getElementById("progress-bar"),
        lessonTitleDisplay: document.getElementById("lesson-title-display"),
        xpDisplay: document.getElementById("xp-display"),
        feedbackArea: document.getElementById("feedback-area"),
        menuBtn: document.getElementById("menu-btn"),
        sidebar: document.getElementById("sidebar"),
        sidebarOverlay: document.getElementById("sidebar-overlay"),
        closeMenuBtn: document.getElementById("close-menu-btn"),
        lessonList: document.getElementById("lesson-list"),
        themeToggle: document.getElementById("theme-toggle"),
        progressText: document.getElementById("progress-text")
    };

    // --- Initialization ---
    init();

    async function init() {
        updateXPDisplay(EL.xpDisplay);
        setupSidebarHandlers();
        setupTheme();

        const savedLesson = localStorage.getItem("tef_last_lesson") || "lesson1";
        
        if (STATE.lessonProgress[savedLesson] > 0) {
            const result = await Swal.fire({
                title: 'Reprendre la session ?',
                text: "Master-FR a sauvegardé votre progression locale.",
                icon: 'info',
                showCancelButton: true,
                confirmButtonColor: '#10b981',
                cancelButtonColor: '#94a3b8',
                confirmButtonText: 'REPRENDRE',
                cancelButtonText: 'RECOMMENCER',
                background: STATE.theme === 'dark' ? '#0f172a' : '#fff',
                color: STATE.theme === 'dark' ? '#fff' : '#000'
            });

            if (result.isConfirmed) {
                STATE.currentStepIndex = STATE.lessonProgress[savedLesson];
                loadLesson(savedLesson);
            } else {
                STATE.currentStepIndex = 0;
                loadLesson(savedLesson);
            }
        } else {
            loadLesson(savedLesson);
        }
    }

    // --- Theme Logic ---
    function setupTheme() {
        if (STATE.theme === "dark") {
            document.documentElement.classList.add("dark");
        }
        
        EL.themeToggle.onclick = () => {
            if (document.documentElement.classList.contains("dark")) {
                document.documentElement.classList.remove("dark");
                STATE.theme = "light";
            } else {
                document.documentElement.classList.add("dark");
                STATE.theme = "dark";
            }
            localStorage.setItem("tef_theme", STATE.theme);
            gsap.from(EL.themeToggle, { scale: 1.5, rotate: 180, duration: 0.5, ease: "back.out" });
        };
    }

    // --- Data Loading ---
    async function loadLesson(lessonId) {
        try {
            STATE.isTransitioning = true;
            document.getElementById("loading-spinner").style.display = "flex";
            EL.cardContainer.innerHTML = "";
            localStorage.setItem("tef_last_lesson", lessonId);

            const res = await fetch(`data/lessons/${lessonId}.json`);
            if (!res.ok) throw new Error("Erreur de chargement");
            const data = await res.json();
            
            STATE.steps = data.steps;
            STATE.currentLessonId = data.id;
            STATE.correctAnswers = 0;
            STATE.totalQuizzes = data.steps.filter(s => s.type === "quiz").length;
            
            EL.lessonTitleDisplay.textContent = data.title;
            
            const allModules = [
                { id: "lesson1", title: "Structure & Méthodologie" },
                { id: "lesson2", title: "Compréhension Écrite" },
                { id: "lesson3", title: "Compréhension Orale" },
                { id: "lesson4", title: "Lexique et Structure" },
                { id: "lesson5", title: "Expression Écrite & Orale" }
            ];
            populateSidebarLessons(allModules, STATE, EL, loadLesson);

            document.getElementById("loading-spinner").style.display = "none";
            STATE.isTransitioning = false;
            callRender();

        } catch (error) {
            console.error(error);
            Swal.fire('Erreur', 'Impossible de charger les données.', 'error');
            document.getElementById("loading-spinner").style.display = "none";
        }
    }

    function callRender() {
        renderStep(STATE, EL, {
            handleOptionSelect,
            handleNextAction: () => handleNextAction(EL),
            showModuleResults: () => showModuleResults(EL)
        });
    }

    function handleOptionSelect(selected, all) {
        if (STATE.isTransitioning || EL.nextBtn.textContent.includes("CONTINUER")) return;

        all.forEach(o => o.classList.remove("selected", "border-accent-500", "bg-blue-50", "dark:bg-blue-900/10"));
        selected.classList.add("selected", "border-accent-500", "bg-blue-50", "dark:bg-blue-900/10");
        
        STATE.selectedOptionIndex = parseInt(selected.dataset.index);
        EL.nextBtn.disabled = false;
        EL.nextBtn.className = "w-full py-4 px-8 rounded-2xl font-black shadow-lg bg-brand-600 text-white flex justify-center items-center hover:bg-brand-700";
    }

    function handleNextAction(EL) {
        if (STATE.isTransitioning) return;
        
        const step = STATE.steps[STATE.currentStepIndex];

        if (step.type === "theory" || EL.nextBtn.innerHTML.includes("CONTINUER")) {
            STATE.isTransitioning = true;
            gsap.to(".card-enter", {
                x: -50,
                opacity: 0,
                duration: 0.3,
                onComplete: () => {
                    STATE.currentStepIndex++;
                    STATE.isTransitioning = false;
                    saveProgress();
                    callRender();
                }
            });
        } else if (step.type === "quiz") {
            const isCorrect = STATE.selectedOptionIndex === step.correctAnswerIndex;
            const options = document.querySelectorAll(".quiz-option");
            const selected = options[STATE.selectedOptionIndex];
            const icon = selected.querySelector(".status-icon");

            EL.feedbackArea.classList.remove("hidden");
            EL.nextBtn.innerHTML = '<span>CONTINUER</span> <i class="fa-solid fa-arrow-right ml-2"></i>';
            icon.style.opacity = "1";

            if (isCorrect) {
                STATE.correctAnswers++;
                selected.classList.add("correct", "bg-brand-50", "border-brand-500", "text-brand-700", "dark:bg-brand-900/20");
                icon.className = "fa-solid fa-circle-check text-brand-500 text-xl";
                
                EL.feedbackArea.innerHTML = `
                    <div class="text-brand-700 dark:text-brand-400 font-black text-[10px] uppercase tracking-widest flex items-center bg-brand-50/50 dark:bg-brand-900/20 p-3 rounded-xl border border-brand-100 dark:border-brand-800">
                        <i class="fa-solid fa-check-double mr-2"></i> 
                        ${step.explanation || "Correct !"}
                    </div>
                `;
                addXP(step.xpReward || 10, EL.xpDisplay);
            } else {
                selected.classList.add("incorrect", "bg-red-50", "border-red-500", "text-red-700", "dark:bg-red-900/20");
                icon.className = "fa-solid fa-circle-xmark text-red-500 text-xl";
                
                EL.feedbackArea.innerHTML = `
                    <div class="text-red-700 dark:text-red-400 font-black text-[10px] uppercase tracking-widest flex items-center bg-red-50/50 dark:bg-red-900/20 p-3 rounded-xl border border-red-100 dark:border-red-800">
                        <i class="fa-solid fa-circle-xmark mr-2"></i> 
                        ${step.explanation || "Erreur..."}
                    </div>
                `;
                gsap.to(selected, { x: 5, yoyo: true, repeat: 3, duration: 0.05 });
            }
        }
    }

    function showModuleResults(EL) {
        const score = Math.round((STATE.correctAnswers / STATE.totalQuizzes) * 100);
        let grade = "C";
        let gradeClass = "grade-c";
        
        if (score >= 95) { grade = "A+"; gradeClass = "grade-a-plus"; }
        else if (score >= 85) { grade = "A"; gradeClass = "grade-a"; }
        else if (score >= 70) { grade = "B"; gradeClass = "grade-b"; }

        EL.cardContainer.innerHTML = `
            <div class="result-card p-10 card-enter shadow-2xl relative overflow-hidden bg-white dark:bg-slate-800 rounded-3xl">
                <div class="absolute top-0 right-0 w-32 h-32 bg-brand-500/5 -mr-16 -mt-16 rounded-full"></div>
                
                <h2 class="text-center text-3xl font-black text-slate-800 dark:text-white mb-10">Bilan du Module</h2>
                
                <div class="flex justify-around items-center mb-10">
                    <div class="text-center">
                        <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Précision</p>
                        <p class="text-4xl font-black text-slate-900 dark:text-white">${score}%</p>
                    </div>
                    <div class="w-px h-12 bg-slate-100 dark:bg-slate-700"></div>
                    <div class="text-center">
                        <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Grade Expert</p>
                        <p class="text-5xl font-black ${gradeClass} tracking-tight">${grade}</p>
                    </div>
                </div>

                <div class="space-y-4 mb-10">
                    <button id="restart-module" class="w-full py-4 text-slate-400 dark:text-slate-500 font-bold hover:text-slate-800 transition-colors uppercase text-[10px] tracking-widest">
                        <i class="fa-solid fa-rotate mr-2"></i> Recommencer ce module
                    </button>
                    <a href="https://ko-fi.com/karlito08" target="_blank" class="ko-fi-btn w-full justify-center text-sm">
                        <i class="fa-solid fa-coffee mr-2"></i> Soutenir Master-FR
                    </a>
                </div>
            </div>
        `;

        EL.nextBtn.innerHTML = '<span>MODULE SUIVANT</span> <i class="fa-solid fa-chevron-right ml-2 opacity-40"></i>';
        EL.nextBtn.disabled = false;
        
        EL.nextBtn.onclick = () => {
            const nextNum = parseInt(STATE.currentLessonId.replace('lesson', '')) + 1;
            STATE.currentStepIndex = 0;
            loadLesson(nextNum <= 5 ? `lesson${nextNum}` : "lesson1");
        };

        document.getElementById("restart-module").onclick = () => {
            STATE.currentStepIndex = 0;
            callRender();
        };

        gsap.from(".result-card", { scale: 0.9, opacity: 0, duration: 0.8, ease: "back.out(1.4)" });
    }

    function setupSidebarHandlers() {
        EL.menuBtn.onclick = () => {
            EL.sidebar.classList.remove("-translate-x-full");
            EL.sidebarOverlay.classList.remove("hidden");
            setTimeout(() => EL.sidebarOverlay.style.opacity = "1", 10);
        };

        EL.closeMenuBtn.onclick = () => closeSidebar(EL);
        EL.sidebarOverlay.onclick = () => closeSidebar(EL);

        document.getElementById("btn-privacy").onclick = () => {
            Swal.fire({
                title: 'Confidentialité Master-FR',
                html: `
                    <div class="text-left text-sm space-y-3 dark:text-slate-300">
                        <p><strong>Zéro Serveur :</strong> Aucune donnée n'est envoyée sur internet.</p>
                        <p><strong>Stockage Local :</strong> Tout est sauvegardé sur votre appareil (LocalStorage).</p>
                    </div>
                `,
                icon: 'shield-halved',
                confirmButtonColor: '#10b981',
                confirmButtonText: 'COMPRIS',
                background: STATE.theme === 'dark' ? '#0f172a' : '#fff',
                color: STATE.theme === 'dark' ? '#fff' : '#000'
            });
        };
    }
});
