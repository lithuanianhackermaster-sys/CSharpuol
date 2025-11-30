const app = {
    state: {
        currentScreen: 'home',
        xp: 0,
        hearts: 5,
        streak: 1,
        gems: 0,
        completedLessons: [],
        currentLesson: null,
        currentStepIndex: 0
    },

    init: function() {
        this.loadState();
        this.renderHome();
        
        // Simulate loading
        setTimeout(() => {
            document.getElementById('loading-screen').style.display = 'none';
            document.getElementById('app').style.display = 'flex';
        }, 2000);

        this.updateStats();
    },

    loadState: function() {
        const saved = localStorage.getItem('csharpuolState');
        if (saved) {
            this.state = { ...this.state, ...JSON.parse(saved) };
        }
    },

    saveState: function() {
        localStorage.setItem('csharpuolState', JSON.stringify(this.state));
        this.updateStats();
    },

    updateStats: function() {
        document.getElementById('streak-count').innerText = this.state.streak;
        document.getElementById('gem-count').innerText = this.state.gems;
        document.getElementById('heart-count').innerText = this.state.hearts;
    },

    navigate: function(screenName) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.nav-links li').forEach(l => l.classList.remove('active'));
        
        document.getElementById(`${screenName}-screen`).classList.add('active');
        
        // Update nav highlight
        const navIndex = ['home', 'guidebook', 'playground'].indexOf(screenName);
        if (navIndex >= 0) {
            document.querySelectorAll('.nav-links li')[navIndex].classList.add('active');
        }

        if (screenName === 'guidebook') this.renderGuidebook();
    },

    renderHome: function() {
        const container = document.getElementById('path-container');
        container.innerHTML = '';

        curriculum.forEach((chapter, cIndex) => {
            const chapterDiv = document.createElement('div');
            chapterDiv.className = 'chapter';
            chapterDiv.innerHTML = `<div class="chapter-title">${chapter.title}</div>`;

            chapter.lessons.forEach((lesson, lIndex) => {
                const isLocked = cIndex > 0 && !this.isChapterComplete(cIndex - 1);
                // Simple unlock logic: if previous lesson in this chapter is done, or it's the first lesson of first chapter
                // For simplicity, let's just unlock everything for the user to explore, or strictly follow order.
                // Let's follow strict order.
                
                const globalIndex = this.getGlobalLessonIndex(chapter.id, lesson.id);
                const isCompleted = this.state.completedLessons.includes(lesson.id);
                const isNext = !isCompleted && (globalIndex === 0 || this.state.completedLessons.includes(this.getGlobalLessonId(globalIndex - 1)));
                
                const node = document.createElement('div');
                node.className = `lesson-node ${(!isCompleted && !isNext) ? 'locked' : ''}`;
                node.innerHTML = isCompleted ? '✓' : (lIndex + 1);
                node.title = isCompleted ? "Click to repeat lesson" : (isNext ? "Start lesson" : "Locked");
                
                if (isCompleted || isNext) {
                    node.onclick = () => this.startLesson(chapter.id, lesson.id);
                    node.style.cursor = 'pointer';
                } else {
                    node.style.cursor = 'not-allowed';
                }

                chapterDiv.appendChild(node);
            });

            container.appendChild(chapterDiv);
        });
    },

    getGlobalLessonIndex: function(chapterId, lessonId) {
        let count = 0;
        for (let c of curriculum) {
            for (let l of c.lessons) {
                if (l.id === lessonId) return count;
                count++;
            }
        }
        return -1;
    },

    getGlobalLessonId: function(index) {
        let count = 0;
        for (let c of curriculum) {
            for (let l of c.lessons) {
                if (count === index) return l.id;
                count++;
            }
        }
        return null;
    },

    isChapterComplete: function(chapterIndex) {
        const chapter = curriculum[chapterIndex];
        return chapter.lessons.every(l => this.state.completedLessons.includes(l.id));
    },

    startLesson: function(chapterId, lessonId) {
        const chapter = curriculum.find(c => c.id === chapterId);
        const lesson = chapter.lessons.find(l => l.id === lessonId);
        
        this.state.currentLesson = lesson;
        this.state.currentStepIndex = 0;
        
        this.navigate('lesson');
        this.renderStep();
    },

    quitLesson: function() {
        this.state.currentLesson = null;
        this.navigate('home');
    },

    renderStep: function() {
        const lesson = this.state.currentLesson;
        const step = lesson.steps[this.state.currentStepIndex];
        const container = document.getElementById('lesson-content-area');
        const progressBar = document.getElementById('lesson-progress');
        const checkBtn = document.getElementById('check-btn');
        const feedbackArea = document.getElementById('feedback-area');

        // Reset UI
        container.innerHTML = '';
        feedbackArea.style.display = 'none';
        feedbackArea.className = 'feedback-area';
        checkBtn.style.display = 'block';
        checkBtn.innerText = step.type === 'theory' ? 'Continue' : 'Check';
        checkBtn.onclick = () => this.checkAnswer();

        // Update Progress
        const progress = ((this.state.currentStepIndex) / lesson.steps.length) * 100;
        progressBar.style.width = `${progress}%`;

        // Render Content based on type
        const title = document.createElement('h2');
        title.innerText = lesson.title;
        container.appendChild(title);

        if (step.type === 'theory') {
            const box = document.createElement('div');
            box.className = 'explanation-box';
            // Simple markdown parser for bold and code
            let html = step.content
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/`(.*?)`/g, '<code style="background:#eee;padding:2px 4px;border-radius:4px;color:#d63384">$1</code>')
                .replace(/```csharp([\s\S]*?)```/g, '<div class="code-block">$1</div>')
                .replace(/\n/g, '<br>');
            
            box.innerHTML = html;
            container.appendChild(box);
        } 
        else if (step.type === 'quiz') {
            const question = document.createElement('div');
            question.className = 'explanation-box';
            question.innerText = step.question;
            container.appendChild(question);

            const grid = document.createElement('div');
            grid.className = 'options-grid';
            
            step.options.forEach((opt, idx) => {
                const card = document.createElement('div');
                card.className = 'option-card';
                card.innerText = opt;
                card.onclick = () => {
                    document.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));
                    card.classList.add('selected');
                    card.dataset.index = idx;
                };
                grid.appendChild(card);
            });
            container.appendChild(grid);
        }
        else if (step.type === 'code') {
            const instr = document.createElement('div');
            instr.className = 'explanation-box';
            instr.innerText = step.instruction;
            container.appendChild(instr);

            const input = document.createElement('textarea');
            input.className = 'input-area';
            input.id = 'code-input';
            input.value = step.initial || '';
            input.spellcheck = false;
            container.appendChild(input);
        }
    },

    checkAnswer: function() {
        const step = this.state.currentLesson.steps[this.state.currentStepIndex];
        let isCorrect = false;
        let message = "Correct!";

        if (step.type === 'theory') {
            isCorrect = true;
        }
        else if (step.type === 'quiz') {
            const selected = document.querySelector('.option-card.selected');
            if (!selected) return; // Do nothing if nothing selected
            
            const selectedIdx = parseInt(selected.dataset.index);
            if (selectedIdx === step.correct) {
                isCorrect = true;
            } else {
                isCorrect = false;
                message = step.explanation || "That's not quite right.";
            }
        }
        else if (step.type === 'code') {
            const userCode = document.getElementById('code-input').value;
            if (step.checkRegex.test(userCode)) {
                isCorrect = true;
            } else {
                isCorrect = false;
                // Show full solution if available, otherwise partial solution
                const solutionText = step.fullSolution ? step.fullSolution : step.solution;
                const explanation = step.explanation ? `\n\nWhy? ${step.explanation}` : "";
                message = `Not quite. Here is the correct code:\n\n${solutionText}${explanation}`;
            }
        }

        this.showFeedback(isCorrect, message);
    },

    showFeedback: function(isCorrect, message) {
        const feedbackArea = document.getElementById('feedback-area');
        const feedbackTitle = document.getElementById('feedback-title');
        const feedbackMsg = document.getElementById('feedback-message');
        const nextBtn = document.getElementById('next-btn');
        const checkBtn = document.getElementById('check-btn');

        checkBtn.style.display = 'none';
        feedbackArea.style.display = 'flex';
        
        if (isCorrect) {
            feedbackArea.className = 'feedback-area correct';
            feedbackTitle.innerText = "Excellent!";
            feedbackMsg.innerText = "";
            // Play sound?
            this.state.xp += 10;
            this.state.gems += 1;
        } else {
            feedbackArea.className = 'feedback-area wrong';
            feedbackTitle.innerText = "Incorrect";
            
            // Format message to hide backticks and show styled code
            let formatted = message
                .replace(/</g, "&lt;").replace(/>/g, "&gt;")
                .replace(/`(.*?)`/g, '<span style="font-weight:bold; font-family:Consolas, monospace;">$1</span>')
                .replace(/\n/g, '<br>');
            
            feedbackMsg.innerHTML = formatted;
            this.state.hearts = Math.max(0, this.state.hearts - 1);
        }
        
        // Add pupils for character effect
        document.getElementById('feedback-icon').innerHTML = '<div class="pupils"></div>';
        
        this.updateStats();

        nextBtn.onclick = () => {
            if (isCorrect) {
                this.nextStep();
            } else {
                // If wrong, for now we just let them try again or move on? 
                // Duolingo makes you retry.
                feedbackArea.style.display = 'none';
                checkBtn.style.display = 'block';
            }
        };
    },

    nextStep: function() {
        this.state.currentStepIndex++;
        if (this.state.currentStepIndex >= this.state.currentLesson.steps.length) {
            this.finishLesson();
        } else {
            this.renderStep();
        }
    },

    finishLesson: function() {
        if (!this.state.completedLessons.includes(this.state.currentLesson.id)) {
            this.state.completedLessons.push(this.state.currentLesson.id);
        }
        this.saveState();
        this.quitLesson();
        this.renderHome(); // Refresh locks
    },

    renderGuidebook: function() {
        const container = document.getElementById('guidebook-content');
        container.innerHTML = '<p>Here is a summary of what you have learned so far.</p>';
        
        // Generate guidebook from curriculum theory steps
        curriculum.forEach(chapter => {
            const chapterHeader = document.createElement('h3');
            chapterHeader.innerText = chapter.title;
            container.appendChild(chapterHeader);

            chapter.lessons.forEach(lesson => {
                lesson.steps.forEach(step => {
                    if (step.type === 'theory') {
                        const p = document.createElement('div');
                        p.className = 'explanation-box';
                        p.style.fontSize = '14px';
                        p.innerHTML = `<strong>${lesson.title}</strong><br>` + step.content.replace(/\n/g, '<br>');
                        container.appendChild(p);
                    }
                });
            });
        });
    },

    runPlayground: function() {
        const code = document.getElementById('playground-editor').value;
        const consoleOut = document.getElementById('playground-console');
        
        consoleOut.innerText = "> Running...\n";

        // Very basic simulation
        try {
            const lines = code.split('\n');
            let output = "";
            
            lines.forEach(line => {
                if (line.trim().startsWith('Console.WriteLine')) {
                    const match = line.match(/Console\.WriteLine\s*\(\s*"(.*?)"\s*\)/);
                    if (match) {
                        output += match[1] + "\n";
                    } else {
                        // Try to handle variables? Too complex for regex only.
                        // Just echo raw if it looks like a print
                        output += "[Output] " + line + "\n";
                    }
                }
            });

            if (output === "") {
                output = "Program finished with no output (or syntax not supported in playground simulation).";
            }

            setTimeout(() => {
                consoleOut.innerText += output;
            }, 500);

        } catch (e) {
            consoleOut.innerText += "Error: " + e.message;
        }
    }
};

// Start
window.onload = () => app.init();
