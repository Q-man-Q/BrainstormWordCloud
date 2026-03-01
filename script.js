document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const tabsContainer = document.getElementById('tabs-container');
    const addTeamBtn = document.getElementById('add-team-btn');
    const teamModal = document.getElementById('team-modal');
    const newTeamNameInput = document.getElementById('new-team-name');
    const saveTeamBtn = document.getElementById('save-team-btn');
    const cancelTeamBtn = document.getElementById('cancel-team-btn');

    // Timer Elements
    const timerSection = document.querySelector('.timer-section');
    const timerDisplay = document.getElementById('timer-display');
    const startBtn = document.getElementById('start-btn');
    const stopBtn = document.getElementById('stop-btn');
    const timeInput = document.getElementById('time-input');

    // Cloud & Input Elements
    const inputSection = document.getElementById('input-section');
    const wordInput = document.getElementById('word-input');
    const addWordBtn = document.getElementById('add-word-btn');
    const cloudContainer = document.getElementById('cloud-container');
    const cloudPlaceholder = document.getElementById('cloud-placeholder');
    const statusMessage = document.getElementById('status-message');

    // --- State ---
    const colors = [
        '#ef4444', '#f97316', '#f59e0b', '#84cc16',
        '#10b981', '#06b6d4', '#3b82f6', '#6366f1',
        '#8b5cf6', '#d946ef', '#f43f5e'
    ];
    let activeTeamId = null;
    let timerInterval = null;

    // Data structure holding team states
    // { id: { name, duration, remaining, status, wordsMap: {"word": count}, wordElements: {}, DOMContainer: null } }
    const teams = {};

    function generateId() {
        return Math.random().toString(36).substr(2, 9);
    }

    function createTeam(name) {
        const id = generateId();

        // Create container for team's words
        const teamDOMContainer = document.createElement('div');
        teamDOMContainer.style.width = '100%';
        teamDOMContainer.style.height = '100%';
        teamDOMContainer.style.position = 'absolute';
        teamDOMContainer.style.top = '0';
        teamDOMContainer.style.left = '0';
        teamDOMContainer.style.display = 'none'; // Hidden initially
        cloudContainer.appendChild(teamDOMContainer);

        teams[id] = {
            id,
            name,
            duration: parseInt(timeInput.value, 10) || 60,
            remaining: parseInt(timeInput.value, 10) || 60,
            status: 'idle', // idle, running, finished
            wordsMap: new Map(),
            wordElements: {},
            DOMContainer: teamDOMContainer
        };

        renderTabs();
        switchTeam(id);
    }

    // --- Tabs Management ---
    function renderTabs() {
        tabsContainer.innerHTML = '';
        Object.values(teams).forEach(team => {
            const tab = document.createElement('div');
            tab.className = `team-tab ${team.id === activeTeamId ? 'active' : ''}`;
            tab.textContent = team.name;

            // Add status indicator
            if (team.status === 'finished') {
                tab.textContent += ' ✅';
            } else if (team.status === 'running') {
                tab.textContent += ' ⌛';
            }

            tab.addEventListener('click', () => switchTeam(team.id));
            tabsContainer.appendChild(tab);
        });
    }

    function switchTeam(teamId) {
        if (!teams[teamId]) return;

        // Hide previous team's cloud
        if (activeTeamId && teams[activeTeamId]) {
            teams[activeTeamId].DOMContainer.style.display = 'none';
        }

        activeTeamId = teamId;
        const team = teams[activeTeamId];

        // Show current team's cloud
        team.DOMContainer.style.display = 'block';

        renderTabs();
        updateTimerUI();
    }

    // --- Timer Management ---
    function formatTime(seconds) {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    function updateTimerUI() {
        if (!activeTeamId) {
            // No team selected state
            timerSection.className = 'timer-section';
            timerDisplay.textContent = '00:00';
            startBtn.classList.add('hidden');
            stopBtn.classList.add('hidden');

            // Allow setting time for next team to be created
            const timeSettings = timeInput.parentElement;
            timeSettings.classList.remove('hidden');
            timeSettings.style.display = 'flex';

            inputSection.classList.add('hidden');
            cloudPlaceholder.style.display = 'block';
            cloudPlaceholder.textContent = 'Добавьте команду, чтобы начать штурм!';
            return;
        }

        const team = teams[activeTeamId];

        // Update Display Text
        timerDisplay.textContent = formatTime(team.remaining);

        // Update Classes
        timerSection.className = 'timer-section';
        if (team.status === 'running') timerSection.classList.add('running');
        if (team.status === 'finished') timerSection.classList.add('finished');

        // Update Buttons & Input
        if (team.status === 'idle') {
            startBtn.classList.remove('hidden');
            stopBtn.classList.add('hidden');

            // Re-show the time settings container
            const timeSettings = timeInput.parentElement;
            timeSettings.classList.remove('hidden');
            timeSettings.style.display = 'flex';

            timeInput.value = team.duration;

            inputSection.classList.add('hidden');
            cloudPlaceholder.style.display = (team.wordsMap.size === 0) ? 'block' : 'none';
        } else if (team.status === 'running') {
            startBtn.classList.add('hidden');
            stopBtn.classList.remove('hidden');
            timeInput.parentElement.style.display = 'none';

            // Ensure inputs are visible and enabled
            inputSection.classList.remove('hidden');
            wordInput.style.display = 'block';
            addWordBtn.style.display = 'block';

            statusMessage.textContent = 'Таймер запущен! Предлагайте идеи.';
            statusMessage.style.color = '#f59e0b';
            cloudPlaceholder.style.display = 'none';
        } else if (team.status === 'finished') {
            startBtn.classList.add('hidden');
            stopBtn.classList.add('hidden');
            timeInput.parentElement.style.display = 'none';

            // Allow viewing but not adding
            inputSection.classList.remove('hidden');
            wordInput.style.display = 'none';
            addWordBtn.style.display = 'none';
            statusMessage.textContent = 'Время вышло! Облако идей сформировано.';
            statusMessage.style.color = '#059669';
            cloudPlaceholder.style.display = (team.wordsMap.size === 0) ? 'block' : 'none';

            if (team.wordsMap.size === 0) {
                cloudPlaceholder.textContent = "Не добавлено ни одной идеи :(";
            }
        }
    }

    function syncTeamDuration() {
        if (!activeTeamId) return;
        const team = teams[activeTeamId];
        if (team.status === 'idle') {
            team.duration = parseInt(timeInput.value, 10);
            team.remaining = team.duration;
            timerDisplay.textContent = formatTime(team.remaining);
        }
    }

    function startTimer() {
        if (!activeTeamId) return;
        const team = teams[activeTeamId];
        if (team.status !== 'idle') return;

        team.status = 'running';

        // Stop any existing intervals to prevent overlap if we switch tabs rapidly
        clearInterval(timerInterval);

        updateTimerUI();
        wordInput.focus();

        timerInterval = setInterval(() => {
            // Because teams can run in backgrounds if we switch tabs (though we shouldn't necessarily allow it, we do track it)
            // Let's only decrement the *active* team for now to keep it simple, or we can decrement all running teams.
            // Let's decrement all running teams so it's a true timer.
            Object.values(teams).forEach(t => {
                if (t.status === 'running') {
                    t.remaining--;
                    if (t.remaining <= 0) {
                        t.remaining = 0;
                        t.status = 'finished';
                    }
                }
            });

            updateTimerUI(); // Update UI for the currently visible team
            renderTabs(); // Update indicator emojis

        }, 1000);
    }

    function stopTimerLocally() {
        if (!activeTeamId) return;
        const team = teams[activeTeamId];
        if (team.status === 'running') {
            team.status = 'finished';
            team.remaining = 0;
            updateTimerUI();
            renderTabs();
        }
    }

    // --- Cloud Logic ---
    function checkCollision(rect1, rect2) {
        return (
            rect1.left < rect2.right &&
            rect1.right > rect2.left &&
            rect1.top < rect2.bottom &&
            rect1.bottom > rect2.top
        );
    }

    function positionElement(el, teamContainer) {
        const containerRect = cloudContainer.getBoundingClientRect();

        el.style.left = '0px';
        el.style.top = '0px';
        const rectZero = el.getBoundingClientRect();

        const localBoundingLeft = rectZero.left - containerRect.left;
        const localBoundingTop = rectZero.top - containerRect.top;
        const boundingWidth = rectZero.width;
        const boundingHeight = rectZero.height;

        const padding = 20;

        const minLeft = padding - localBoundingLeft;
        const maxLeft = containerRect.width - padding - boundingWidth - localBoundingLeft;
        const minTop = padding - localBoundingTop;
        const maxTop = containerRect.height - padding - boundingHeight - localBoundingTop;

        const safeMinLeft = Math.min(minLeft, maxLeft);
        const safeMaxLeft = Math.max(minLeft, maxLeft);
        const safeMinTop = Math.min(minTop, maxTop);
        const safeMaxTop = Math.max(minTop, maxTop);

        let randomLeft, randomTop;
        let isOverlapping = true;
        let attempts = 0;
        const maxAttempts = 100;
        let bestRect = null;
        let minOverlaps = Infinity;

        const team = teams[activeTeamId];

        while (attempts < maxAttempts) {
            randomLeft = safeMinLeft + Math.random() * (safeMaxLeft - safeMinLeft);
            randomTop = safeMinTop + Math.random() * (safeMaxTop - safeMinTop);

            const prospectiveRect = {
                left: randomLeft + localBoundingLeft,
                top: randomTop + localBoundingTop,
                right: randomLeft + localBoundingLeft + boundingWidth,
                bottom: randomTop + localBoundingTop + boundingHeight
            };

            let overlapCount = 0;
            // Check against elements IN THE CURRENT TEAM ONLY
            for (const key in team.wordElements) {
                const otherEl = team.wordElements[key];
                if (otherEl !== el && otherEl.classList.contains('visible')) {
                    const otherGlobalRect = otherEl.getBoundingClientRect();
                    const otherRect = {
                        left: otherGlobalRect.left - containerRect.left - 5,
                        top: otherGlobalRect.top - containerRect.top - 5,
                        right: otherGlobalRect.right - containerRect.left + 5,
                        bottom: otherGlobalRect.bottom - containerRect.top + 5
                    };

                    if (checkCollision(prospectiveRect, otherRect)) {
                        overlapCount++;
                    }
                }
            }

            if (overlapCount === 0) {
                isOverlapping = false;
                break;
            }

            if (overlapCount < minOverlaps) {
                minOverlaps = overlapCount;
                bestRect = { left: randomLeft, top: randomTop };
            }

            attempts++;
        }

        if (isOverlapping && bestRect) {
            randomLeft = bestRect.left;
            randomTop = bestRect.top;
        }

        el.style.left = `${randomLeft}px`;
        el.style.top = `${randomTop}px`;
    }

    function renderWord(text, count, team) {
        let el = team.wordElements[text];

        if (!el) {
            el = document.createElement('div');
            el.className = 'cloud-word';
            el.textContent = text;
            el.style.color = colors[Math.floor(Math.random() * colors.length)];
            team.DOMContainer.appendChild(el);
            team.wordElements[text] = el;
        }

        el.style.transition = 'none';

        // Size scaling logic for projector
        const newSize = Math.min(36 + (count * 24), 160);
        el.style.fontSize = `${newSize}px`;

        let rotation = parseFloat(el.dataset.rotation);
        if (isNaN(rotation)) {
            rotation = (Math.random() - 0.5) * 30;
            el.dataset.rotation = rotation;
        }
        el.style.transform = `rotate(${rotation}deg)`;

        positionElement(el, team.DOMContainer);

        void el.offsetWidth;
        el.style.transition = '';
        el.classList.add('visible');
    }

    function processNewWord() {
        if (!activeTeamId) return;
        const team = teams[activeTeamId];

        // Block if not running
        if (team.status !== 'running') return;

        const text = wordInput.value.trim().toUpperCase();
        if (!text) return;

        const currentCount = team.wordsMap.get(text) || 0;
        team.wordsMap.set(text, currentCount + 1);

        renderWord(text, team.wordsMap.get(text), team);

        wordInput.value = '';
        wordInput.focus();
    }


    // --- Event Listeners ---
    addTeamBtn.addEventListener('click', () => {
        teamModal.classList.remove('hidden');
        newTeamNameInput.focus();
    });

    cancelTeamBtn.addEventListener('click', () => {
        teamModal.classList.add('hidden');
        newTeamNameInput.value = '';
    });

    saveTeamBtn.addEventListener('click', () => {
        const name = newTeamNameInput.value.trim();
        if (name) {
            createTeam(name);
            teamModal.classList.add('hidden');
            newTeamNameInput.value = '';
        }
    });

    newTeamNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') saveTeamBtn.click();
    });

    timeInput.addEventListener('input', syncTeamDuration);
    startBtn.addEventListener('click', startTimer);
    stopBtn.addEventListener('click', stopTimerLocally);

    addWordBtn.addEventListener('click', processNewWord);
    wordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') processNewWord();
    });

    // Render initial empty state properly
    updateTimerUI();
});
