
// GAME INITIALIZATION

document.addEventListener("DOMContentLoaded", () => {

    // GAME CONFIGURATION

    const CHOICES = {
        rock: {
            emoji: "🪨",
            beats: "scissors"
        },

        paper: {
            emoji: "📄",
            beats: "rock"
        },

        scissors: {
            emoji: "✂️",
            beats: "paper"
        }
    };

    const STORAGE_KEY = "rps_pro_game_v1";

    let scores = {
        player: 0,
        computer: 0,
        draws: 0
    };

    let history = [];
    let mode = "5";
    let soundEnabled = true;
    let gameOver = false;
    let audioContext = null;

    // DOM ELEMENTS

    const playerScore = document.getElementById("player-score");
    const computerScore = document.getElementById("computer-score");
    const drawScore = document.getElementById("draw-score");

    const playerDisplay = document.getElementById("player-display");
    const computerDisplay = document.getElementById("computer-display");

    const resultBanner = document.getElementById("result-banner");
    const resultTitle = document.getElementById("result-title");
    const resultDetail = document.getElementById("result-detail");

    const winRate = document.getElementById("win-rate");
    const totalRounds = document.getElementById("total-rounds");

    const historyList = document.getElementById("history-list");
    const historyCount = document.getElementById("history-count");

    const progressText = document.getElementById("progress-text");
    const progressFill = document.getElementById("progress-fill");

    const modeSelect = document.getElementById("game-mode");
    const choiceButtons = document.querySelectorAll(".choice-btn");


    // LOCAL STORAGE

    function saveData() {

        const data = {
            scores,
            history,
            mode
        };

        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }


    function loadData() {

        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (!saved) return;

            if (
                saved.scores &&
                Number.isInteger(saved.scores.player) &&
                Number.isInteger(saved.scores.computer) &&
                Number.isInteger(saved.scores.draws) &&
                saved.scores.player >= 0 &&
                saved.scores.computer >= 0 &&
                saved.scores.draws >= 0
            ) {
                scores = saved.scores;
            }

            if (Array.isArray(saved.history)) {
                history = saved.history
                    .filter(item =>
                        item &&
                        typeof item.player === "string" &&
                        typeof item.computer === "string" &&
                        ["win", "lose", "draw"].includes(item.result)
                    )
                    .slice(0, 50);
            }

            if (["5", "10", "unlimited"].includes(saved.mode)) {
                mode = saved.mode;
            }

        } catch (error) {
            console.error("Unable to load saved game:", error);
        }
    }


    // COMPUTER CHOICE

    function getComputerChoice() {

        const choices = Object.keys(CHOICES);

        const randomIndex = Math.floor(Math.random() * choices.length);

        return choices[randomIndex];
    }


    // WINNER LOGIC

    function determineWinner(player, computer) {

        if (player === computer) {
            return "draw";
        }

        if (CHOICES[player].beats === computer) {
            return "win";
        }

        return "lose";
    }


    // SOUND EFFECTS

    function playSound(type) {

        if (!soundEnabled) return;

        try {

            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClass) return;

            if (!audioContext) {
                audioContext = new AudioContextClass();
            }

            if (audioContext.state === "suspended") {
                audioContext.resume();
            }

            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();

            const frequencies = {
                win: 700,
                lose: 220,
                draw: 440
            };

            oscillator.frequency.value = frequencies[type] || 440;
            oscillator.type = "sine";

            gain.gain.setValueAtTime(
                0.12,
                audioContext.currentTime
            );

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                audioContext.currentTime + 0.25
            );

            oscillator.connect(gain);
            gain.connect(audioContext.destination);

            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.25);

        } catch (error) {
            console.error("Sound error:", error);
        }
    }


    // ANIMATION

    function animate(element) {

        element.classList.remove("animate");

        void element.offsetWidth;

        element.classList.add("animate");
    }


    // UPDATE SCOREBOARD

    function updateScores() {

        playerScore.textContent = scores.player;
        computerScore.textContent = scores.computer;
        drawScore.textContent = scores.draws;

        const decisiveRounds = scores.player + scores.computer;

        const percentage = decisiveRounds === 0
            ? 0
            : Math.round((scores.player / decisiveRounds) * 100);

        winRate.textContent = percentage + "%";

        totalRounds.textContent =
            scores.player + scores.computer + scores.draws;

        updateProgress();
    }


    // MATCH PROGRESS

    function getTarget() {

        return mode === "5" ? 5 : mode === "10" ? 10 : null;
    }


    function updateProgress() {

        const target = getTarget();

        if (target === null) {
            progressText.textContent = "Unlimited";
            progressFill.style.width = "0%";
            return;
        }

        const completed = scores.player + scores.computer;

        const requiredWins = Math.ceil(target / 2);

        const progress = Math.min(
            (Math.max(scores.player, scores.computer) / requiredWins) * 100,
            100
        );

        progressText.textContent =
            completed + " decisive rounds";

        progressFill.style.width = progress + "%";
    }


    // GAME HISTORY

    function updateHistory() {

        historyList.innerHTML = "";

        if (history.length === 0) {

            historyList.innerHTML =
                '<div class="empty-history">No rounds played yet.</div>';

            return;
        }

        history.forEach(item => {

            const row = document.createElement("div");

            row.className = "history-item";

            const left = document.createElement("strong");

            left.textContent =
                "Round " + item.round + " · " +
                CHOICES[item.player].emoji + " vs " +
                CHOICES[item.computer].emoji;

            const right = document.createElement("strong");

            right.textContent =
                item.result === "win" ? "WIN" :
                item.result === "lose" ? "LOSE" : "DRAW";

            right.className =
                item.result === "win" ? "win-text" :
                item.result === "lose" ? "lose-text" : "draw-text";

            row.append(left, right);

            historyList.appendChild(row);

        });
    }


    // MATCH RESULT

    function checkMatchWinner() {

        const target = getTarget();

        if (target === null) return false;

        const requiredWins = Math.ceil(target / 2);

        if (scores.player >= requiredWins) {

            finishMatch("You Won the Match!", "win");

            return true;
        }

        if (scores.computer >= requiredWins) {

            finishMatch("Computer Won the Match!", "lose");

            return true;
        }

        return false;
    }


    function finishMatch(title, type) {

        gameOver = true;

        resultBanner.className = "result-banner " + type;

        resultTitle.textContent = title;

        resultDetail.textContent =
            "Select New Match to play again.";

        playSound(type);
        setButtonsDisabled(true);
    }


    function setButtonsDisabled(disabled) {

        choiceButtons.forEach(button => {
            button.disabled = disabled;
        });
    }


    // PLAY ROUND

    function playRound(playerChoice) {

        if (gameOver || !CHOICES[playerChoice]) return;

        const computerChoice = getComputerChoice();

        const outcome = determineWinner(
            playerChoice,
            computerChoice
        );

        if (outcome === "win") {
            scores.player++;
        }

        else if (outcome === "lose") {
            scores.computer++;
        }

        else {
            scores.draws++;
        }

        // Update arena

        playerDisplay.textContent = CHOICES[playerChoice].emoji;
        computerDisplay.textContent = CHOICES[computerChoice].emoji;

        animate(playerDisplay);
        animate(computerDisplay);

        // Update result

        resultBanner.className = "result-banner " + outcome;

        if (outcome === "win") {

            resultTitle.textContent = "You Win!";

            resultDetail.textContent =
                playerChoice.toUpperCase() +
                " beats " + computerChoice.toUpperCase();

        }

        else if (outcome === "lose") {

            resultTitle.textContent = "You Lose!";

            resultDetail.textContent =
                computerChoice.toUpperCase() +
                " beats " + playerChoice.toUpperCase();

        }

        else {

            resultTitle.textContent = "It's a Draw!";

            resultDetail.textContent =
                "Both selected " + playerChoice.toUpperCase();

        }

        playSound(outcome);

        // Save history

        const roundNumber = scores.player +
            scores.computer +
            scores.draws;

        history.unshift({
            round: roundNumber,
            player: playerChoice,
            computer: computerChoice,
            result: outcome
        });

        history = history.slice(0, 50);

        updateScores();
        updateHistory();

        checkMatchWinner();

        saveData();
    }


    // NEW MATCH

    function newMatch() {

        scores = {
            player: 0,
            computer: 0,
            draws: 0
        };

        history = [];

        gameOver = false;

        playerDisplay.textContent = "❔";
        computerDisplay.textContent = "❔";

        resultBanner.className = "result-banner";

        resultTitle.textContent = "New Match Started!";

        resultDetail.textContent = "Choose your move.";

        setButtonsDisabled(false);

        updateScores();
        updateHistory();

        saveData();
    }


    // RESET ALL DATA

    function resetAll() {

        const confirmReset = confirm(
            "Are you sure you want to delete all saved scores and history?"
        );

        if (!confirmReset) return;

        localStorage.removeItem(STORAGE_KEY);

        mode = "5";
        modeSelect.value = "5";

        newMatch();
    }


    // BUTTON EVENTS

    choiceButtons.forEach(button => {

        button.addEventListener("click", () => {

            const choice = button.dataset.choice;

            playRound(choice);

        });

    });


    document.getElementById("new-match")
        .addEventListener("click", newMatch);


    document.getElementById("reset-all")
        .addEventListener("click", resetAll);


    // GAME MODE CHANGE

    modeSelect.addEventListener("change", () => {

        mode = modeSelect.value;

        newMatch();

    });


    // SOUND TOGGLE

    document.getElementById("sound-btn")
        .addEventListener("click", function() {

            soundEnabled = !soundEnabled;

            this.textContent = soundEnabled
                ? "Sound: ON"
                : "Sound: OFF";

        });


    // KEYBOARD CONTROLS

    document.addEventListener("keydown", event => {

        if (
            event.repeat ||
            event.ctrlKey ||
            event.altKey ||
            event.metaKey ||
            event.target.matches("input, textarea, select")
        ) {
            return;
        }

        const key = event.key.toLowerCase();

        const keyboardChoices = {
            r: "rock",
            p: "paper",
            s: "scissors"
        };

        if (keyboardChoices[key]) {
            playRound(keyboardChoices[key]);
        }

    });


    // INITIALIZE GAME

    loadData();

    modeSelect.value = mode;

    const target = getTarget();

    if (target !== null) {
        const requiredWins = Math.ceil(target / 2);

        if (
            scores.player >= requiredWins ||
            scores.computer >= requiredWins
        ) {
            gameOver = true;

            if (scores.player >= requiredWins) {
                finishMatch("You Won the Match!", "win");
            } else {
                finishMatch("Computer Won the Match!", "lose");
            }
        }
    }

    updateScores();
    updateHistory();

});
