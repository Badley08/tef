/**
 * UI Rendering and Animation for Master-FR
 */

export function renderStep(STATE, EL, callbacks) {
    const { handleOptionSelect, handleNextAction, showModuleResults } = callbacks;

    if (STATE.currentStepIndex >= STATE.steps.length) {
        showModuleResults();
        return;
    }

    const step = STATE.steps[STATE.currentStepIndex];
    STATE.selectedOptionIndex = null;
    
    // Update Progress
    const percent = (STATE.currentStepIndex / STATE.steps.length) * 100;
    gsap.to(EL.progressBar, { width: `${percent}%`, duration: 0.8, ease: "power2.out" });
    if (EL.progressText) EL.progressText.textContent = `${Math.round(percent)}%`;
    
    EL.cardContainer.innerHTML = "";
    EL.feedbackArea.classList.add("hidden");
    
    const card = document.createElement("div");
    card.className = "bg-white dark:bg-slate-800 rounded-3xl shadow-xl dark:shadow-2xl border border-slate-100 dark:border-slate-800 p-8 w-full card-enter relative overflow-hidden";
    
    let innerHTML = "";
    if (step.type === "theory") {
        innerHTML = `
            <div class="absolute top-0 left-0 w-1.5 bg-brand-500 h-full"></div>
            <h2 class="text-2xl font-black text-slate-800 dark:text-white mb-6 flex items-center">
                <i class="fa-solid fa-book-bookmark text-brand-500 mr-3"></i>
                ${step.title}
            </h2>
            <div class="theory-scroll dark:text-slate-300">
                <div class="text-slate-600 dark:text-slate-300 prose prose-slate dark:prose-invert max-w-none leading-relaxed">
                    ${step.content || ""}
                </div>
            </div>
        `;
        EL.nextBtn.innerHTML = '<span>CONTINUER</span> <i class="fa-solid fa-arrow-right ml-2 opacity-30"></i>';
        EL.nextBtn.disabled = false;
        EL.nextBtn.className = "w-full py-4 px-8 rounded-2xl font-black shadow-lg bg-brand-600 hover:bg-brand-700 text-white flex justify-center items-center";
    } else if (step.type === "quiz") {
        innerHTML = `
            <div class="absolute top-0 left-0 w-1.5 bg-accent-500 h-full"></div>
            <div class="flex justify-between items-start mb-6">
                <h2 class="text-xl font-black text-slate-800 dark:text-white flex items-center">
                    <i class="fa-solid fa-lightbulb text-yellow-400 mr-3"></i>
                    Vérification
                </h2>
                <span class="text-[10px] uppercase font-bold bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-3 py-1 rounded-full">+${step.xpReward || 10} XP</span>
            </div>
            <p class="text-lg text-slate-700 dark:text-slate-100 font-bold mb-8 italic leading-snug">« ${step.question || ""} »</p>
            <div class="flex flex-col space-y-4" id="options-container">
                ${(step.options || []).map((opt, i) => `
                    <button class="quiz-option text-left w-full p-5 border-2 border-slate-200 dark:border-slate-700 rounded-2xl font-bold text-slate-700 dark:text-slate-300 flex justify-between items-center group relative overflow-hidden" data-index="${i}">
                        <span class="flex-1 relative z-10">${opt}</span>
                        <i class="fa-solid fa-check-circle text-xl opacity-0 status-icon relative z-10"></i>
                    </button>
                `).join('')}
            </div>
        `;
        EL.nextBtn.innerHTML = '<span>VÉRIFIER</span> <i class="fa-solid fa-magnifying-glass ml-2 opacity-30"></i>';
        EL.nextBtn.disabled = true;
        EL.nextBtn.className = "w-full py-4 px-8 rounded-2xl font-black shadow-lg bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-600 flex justify-center items-center disabled:opacity-40";
    }

    card.innerHTML = innerHTML;
    EL.cardContainer.appendChild(card);

    gsap.fromTo(card, 
        { opacity: 0, x: 30, scale: 0.98 }, 
        { opacity: 1, x: 0, scale: 1, duration: 0.5, ease: "power2.out" }
    );

    if (step.type === "quiz") {
        const options = card.querySelectorAll(".quiz-option");
        options.forEach(opt => {
            opt.onclick = () => handleOptionSelect(opt, options);
        });
    }
    
    EL.nextBtn.onclick = handleNextAction;
}

export function closeSidebar(EL) {
    EL.sidebar.classList.add("-translate-x-full");
    EL.sidebarOverlay.style.opacity = "0";
    setTimeout(() => EL.sidebarOverlay.classList.add("hidden"), 300);
}

export function populateSidebarLessons(lessons, STATE, EL, loadLesson) {
    EL.lessonList.innerHTML = lessons.map((l, i) => `
        <button class="w-full text-left p-4 rounded-xl mb-3 flex items-center transition-all ${l.id === STATE.currentLessonId ? 'bg-brand-600 shadow-lg text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'} module-switch-btn" data-id="${l.id}">
            <div class="w-8 h-8 rounded-full flex items-center justify-center mr-3 font-bold text-sm ${l.id === STATE.currentLessonId ? 'bg-white text-brand-600' : 'bg-slate-700 text-slate-300'}">
                ${i + 1}
            </div>
            <div class="flex-1">
                <h4 class="font-bold text-sm leading-tight">${l.title}</h4>
                <p class="text-[10px] uppercase font-bold tracking-widest opacity-60">Module ${i + 1}</p>
            </div>
        </button>
    `).join('');

    document.querySelectorAll(".module-switch-btn").forEach(btn => {
        btn.onclick = () => {
            const id = btn.dataset.id;
            if (id !== STATE.currentLessonId) {
                STATE.currentStepIndex = 0;
                loadLesson(id);
                closeSidebar(EL);
            }
        };
    });
}
