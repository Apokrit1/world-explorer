/**
 * World Explorer - EFL Learning Games
 * Main Application JavaScript
 */

// =====================
// Data & State
// =====================

let factbookData = null;
let currentLevel = 'A1';
let currentGame = null;
let gameState = {
    questionIndex: 0,
    score: 0,
    correctAnswers: 0,
    totalQuestions: 10,
    questions: [],
    startTime: null,
    timerInterval: null
};

// User progress (persisted to localStorage)
let userProgress = {
    totalXP: 0,
    level: 1,
    streak: 0,
    lastPlayDate: null,
    gamesPlayed: 0,
    countriesLearned: new Set(),
    correctTotal: 0,
    incorrectTotal: 0,
    achievements: []
};

// CEFR Level configurations
const LEVEL_CONFIG = {
    A1: {
        name: 'Beginner',
        questionCount: 5,
        optionCount: 2,
        timeLimit: null,  // No time limit
        countries: 'popular',  // Well-known countries only
        xpMultiplier: 1
    },
    A2: {
        name: 'Elementary',
        questionCount: 8,
        optionCount: 3,
        timeLimit: null,
        countries: 'common',
        xpMultiplier: 1.2
    },
    B1: {
        name: 'Intermediate',
        questionCount: 10,
        optionCount: 4,
        timeLimit: 240,  // 4 minutes (doubled from 2 min)
        countries: 'all',
        xpMultiplier: 1.5
    },
    B2: {
        name: 'Upper-Intermediate',
        questionCount: 12,
        optionCount: 4,
        timeLimit: 180,  // 3 minutes (doubled from 90s)
        countries: 'all',
        xpMultiplier: 1.8
    },
    C1: {
        name: 'Advanced',
        questionCount: 15,
        optionCount: 5,
        timeLimit: 120,  // 2 minutes (doubled from 60s)
        countries: 'all',
        xpMultiplier: 2.0
    },
    C2: {
        name: 'Proficient',
        questionCount: 20,
        optionCount: 6,
        timeLimit: 90,  // 90 seconds (doubled from 45s)
        countries: 'all',
        xpMultiplier: 2.5
    }
};

// Popular countries for beginners
const POPULAR_COUNTRIES = [
    'United States', 'United Kingdom', 'France', 'Germany', 'Spain', 'Italy',
    'China', 'Japan', 'Brazil', 'Canada', 'Australia', 'India', 'Russia',
    'Mexico', 'Egypt', 'South Africa', 'Argentina', 'Greece', 'Turkey', 'Thailand'
];

// Common countries for elementary
const COMMON_COUNTRIES = [
    ...POPULAR_COUNTRIES,
    'Portugal', 'Netherlands', 'Belgium', 'Switzerland', 'Austria', 'Sweden',
    'Norway', 'Denmark', 'Poland', 'Ireland', 'New Zealand', 'South Korea',
    'Indonesia', 'Vietnam', 'Philippines', 'Malaysia', 'Singapore', 'Nigeria',
    'Kenya', 'Morocco', 'Chile', 'Colombia', 'Peru', 'Cuba', 'Jamaica'
];

// Vocabulary sets by level
const VOCABULARY = {
    A1: [
        { word: 'country', definition: 'A nation with its own government', example: 'France is a country in Europe.' },
        { word: 'capital', definition: 'The main city where the government is located', example: 'Paris is the capital of France.' },
        { word: 'flag', definition: 'A piece of cloth with colors or pictures representing a country', example: 'The American flag has stars and stripes.' },
        { word: 'continent', definition: 'A very large area of land (Africa, Asia, Europe, etc.)', example: 'Australia is both a country and a continent.' },
        { word: 'population', definition: 'The number of people living in a place', example: 'China has a very large population.' }
    ],
    A2: [
        { word: 'border', definition: 'The line that separates two countries', example: 'The border between the USA and Mexico is very long.' },
        { word: 'currency', definition: 'The money used in a country', example: 'The currency of Japan is the yen.' },
        { word: 'official language', definition: 'The language used by the government', example: 'English is the official language of the UK.' },
        { word: 'landmark', definition: 'A famous building or place', example: 'The Eiffel Tower is a famous landmark in Paris.' },
        { word: 'climate', definition: 'The usual weather in a place', example: 'Brazil has a tropical climate.' }
    ],
    B1: [
        { word: 'republic', definition: 'A country where people elect their leaders', example: 'France became a republic after the revolution.' },
        { word: 'monarchy', definition: 'A country ruled by a king or queen', example: 'The United Kingdom is a constitutional monarchy.' },
        { word: 'economy', definition: 'The system of money and trade in a country', example: 'Germany has the largest economy in Europe.' },
        { word: 'democracy', definition: 'A system where people vote for their leaders', example: 'India is the largest democracy in the world.' },
        { word: 'independence', definition: 'When a country becomes free from another country', example: 'The USA declared independence in 1776.' }
    ],
    B2: [
        { word: 'sovereignty', definition: 'The power of a country to govern itself', example: 'Nations protect their sovereignty carefully.' },
        { word: 'GDP (Gross Domestic Product)', definition: 'The total value of goods and services a country produces', example: 'The GDP of the USA is the largest in the world.' },
        { word: 'diplomatic relations', definition: 'The official connections between countries', example: 'The two countries established diplomatic relations.' },
        { word: 'infrastructure', definition: 'The basic systems a country needs (roads, power, water)', example: 'Good infrastructure is essential for economic growth.' },
        { word: 'geopolitical', definition: 'Related to politics between countries based on geography', example: 'The region has complex geopolitical issues.' }
    ],
    C1: [
        { word: 'bilateral', definition: 'Involving two countries', example: 'The two nations signed a bilateral trade agreement.' },
        { word: 'multilateral', definition: 'Involving more than two countries', example: 'The UN promotes multilateral cooperation.' },
        { word: 'hegemony', definition: 'Dominance of one country over others', example: 'Some fear economic hegemony by larger nations.' },
        { word: 'annexation', definition: 'When one country takes control of another territory', example: 'The annexation was condemned by the international community.' }
    ],
    C2: [
        { word: 'autarky', definition: 'Economic self-sufficiency, not depending on imports', example: 'Complete autarky is rare in the modern global economy.' },
        { word: 'irredentism', definition: 'Wanting to reclaim territory based on ethnic or historical ties', example: 'Irredentist claims have caused many conflicts.' },
        { word: 'supranational', definition: 'An organization with power over member nations', example: 'The EU is a supranational organization.' }
    ]
};

// =====================
// Initialization
// =====================

async function init() {
    loadUserProgress();
    await loadFactbookData();
    setupEventListeners();
    updateUI();
    showApp();
}

async function loadFactbookData() {
    // Use embedded data (from data.js) for portability - works without server
    if (typeof FACTBOOK_DATA !== 'undefined') {
        factbookData = FACTBOOK_DATA;
        console.log(`Loaded ${factbookData.countries.length} countries (embedded)`);
        return;
    }

    // Fallback to fetch (for server environments)
    try {
        const response = await fetch('data/factbook_data.json');
        factbookData = await response.json();
        console.log(`Loaded ${factbookData.countries.length} countries (fetched)`);
    } catch (error) {
        console.error('Error loading factbook data:', error);
    }
}

function loadUserProgress() {
    const saved = localStorage.getItem('worldExplorerProgress');
    if (saved) {
        const parsed = JSON.parse(saved);
        userProgress = {
            ...userProgress,
            ...parsed,
            countriesLearned: new Set(parsed.countriesLearned || [])
        };

        // Check streak
        const today = new Date().toDateString();
        const lastPlay = userProgress.lastPlayDate;
        if (lastPlay) {
            const lastDate = new Date(lastPlay);
            const diff = Math.floor((new Date() - lastDate) / (1000 * 60 * 60 * 24));
            if (diff > 1) {
                userProgress.streak = 0;
            }
        }
    }
}

function saveUserProgress() {
    const toSave = {
        ...userProgress,
        countriesLearned: Array.from(userProgress.countriesLearned)
    };
    localStorage.setItem('worldExplorerProgress', JSON.stringify(toSave));
}

function showApp() {
    document.getElementById('loading-screen').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
}

// =====================
// Event Listeners
// =====================

function setupEventListeners() {
    // Level buttons
    document.querySelectorAll('.level-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentLevel = btn.dataset.level;
        });
    });

    // Game cards
    document.querySelectorAll('.game-card').forEach(card => {
        card.addEventListener('click', () => {
            startGame(card.dataset.game);
        });
    });

    // Back button
    document.getElementById('back-btn').addEventListener('click', () => {
        endGame();
        showScreen('home-screen');
    });

    // Results buttons
    document.getElementById('play-again-btn').addEventListener('click', () => {
        if (currentGame) {
            startGame(currentGame);
        }
    });

    document.getElementById('home-btn').addEventListener('click', () => {
        showScreen('home-screen');
    });
}

// =====================
// UI Updates
// =====================

function updateUI() {
    document.getElementById('total-xp').textContent = userProgress.totalXP.toLocaleString();
    document.getElementById('user-level').textContent = userProgress.level;
    document.getElementById('streak-count').textContent = userProgress.streak;
    document.getElementById('countries-learned').textContent = userProgress.countriesLearned.size;
    document.getElementById('games-played').textContent = userProgress.gamesPlayed;

    const total = userProgress.correctTotal + userProgress.incorrectTotal;
    const accuracy = total > 0 ? Math.round((userProgress.correctTotal / total) * 100) : 0;
    document.getElementById('accuracy-rate').textContent = `${accuracy}%`;
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function showFeedback(isCorrect, detail = '') {
    const overlay = document.getElementById('feedback-overlay');
    const icon = document.getElementById('feedback-icon');
    const text = document.getElementById('feedback-text');
    const detailEl = document.getElementById('feedback-detail');

    icon.textContent = isCorrect ? '✓' : '✗';
    icon.className = 'feedback-icon ' + (isCorrect ? 'correct' : 'incorrect');
    text.textContent = isCorrect ? 'Correct!' : 'Incorrect';
    detailEl.textContent = detail;

    overlay.classList.remove('hidden');

    setTimeout(() => {
        overlay.classList.add('hidden');
        nextQuestion();
    }, 1500);
}

function showAchievement(title, desc) {
    const toast = document.getElementById('achievement-toast');
    document.getElementById('achievement-title').textContent = title;
    document.getElementById('achievement-desc').textContent = desc;

    toast.classList.remove('hidden');
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// =====================
// Game Engine
// =====================

function startGame(gameType) {
    currentGame = gameType;
    const config = LEVEL_CONFIG[currentLevel];

    gameState = {
        questionIndex: 0,
        score: 0,
        correctAnswers: 0,
        totalQuestions: config.questionCount,
        questions: [],
        startTime: Date.now(),
        timerInterval: null
    };

    // Generate questions based on game type
    switch (gameType) {
        case 'flag-quiz':
            gameState.questions = generateFlagQuestions(config);
            break;
        case 'capital-quiz':
            gameState.questions = generateCapitalQuestions(config);
            break;
        case 'map-quiz':
            gameState.questions = generateMapQuestions(config);
            break;
        case 'higher-lower':
            gameState.questions = generateHigherLowerQuestions(config);
            break;
        case 'vocab-builder':
            gameState.questions = generateVocabQuestions(config);
            break;
        case 'spelling':
            gameState.questions = generateSpellingQuestions(config);
            break;
        case 'reading':
            gameState.questions = generateReadingQuestions(config);
            break;
        case 'sentence':
            gameState.questions = generateSentenceQuestions(config);
            break;
    }

    document.getElementById('game-title').textContent = getGameTitle(gameType);
    showScreen('game-screen');

    // Start timer if level has time limit
    if (config.timeLimit) {
        startTimer(config.timeLimit);
    } else {
        document.getElementById('timer').textContent = '--:--';
    }

    renderQuestion();
}

function getGameTitle(gameType) {
    const titles = {
        'flag-quiz': 'Flag Quiz',
        'capital-quiz': 'Capital Cities',
        'map-quiz': 'Map Explorer',
        'higher-lower': 'Higher or Lower',
        'vocab-builder': 'Vocabulary Builder',
        'spelling': 'Spelling Bee',
        'reading': 'Reading Challenge',
        'sentence': 'Sentence Builder'
    };
    return titles[gameType] || 'Game';
}

function getFilteredCountries(config) {
    let countries = factbookData.countries.filter(c => c.capital); // Must have capital

    if (config.countries === 'popular') {
        countries = countries.filter(c => POPULAR_COUNTRIES.includes(c.name));
    } else if (config.countries === 'common') {
        countries = countries.filter(c => COMMON_COUNTRIES.includes(c.name));
    }

    return countries;
}

function shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function generateFlagQuestions(config) {
    const countries = shuffleArray(getFilteredCountries(config)).slice(0, config.questionCount);

    return countries.map(country => {
        const otherCountries = factbookData.countries
            .filter(c => c.code !== country.code && c.capital)
            .slice(0, 50);

        const wrongOptions = shuffleArray(otherCountries)
            .slice(0, config.optionCount - 1)
            .map(c => c.name);

        const options = shuffleArray([country.name, ...wrongOptions]);

        return {
            type: 'flag',
            image: country.flag,
            question: 'Which country has this flag?',
            options: options,
            correct: country.name,
            country: country.name
        };
    });
}

function generateCapitalQuestions(config) {
    const countries = shuffleArray(getFilteredCountries(config)).slice(0, config.questionCount);

    return countries.map(country => {
        const otherCountries = factbookData.countries
            .filter(c => c.code !== country.code && c.capital)
            .slice(0, 50);

        const wrongOptions = shuffleArray(otherCountries)
            .slice(0, config.optionCount - 1)
            .map(c => c.capital);

        const options = shuffleArray([country.capital, ...wrongOptions]);

        return {
            type: 'capital',
            question: `What is the capital of ${country.name}?`,
            options: options,
            correct: country.capital,
            country: country.name
        };
    });
}

function generateMapQuestions(config) {
    const countries = shuffleArray(getFilteredCountries(config)).slice(0, config.questionCount);

    return countries.map(country => {
        const otherCountries = factbookData.countries
            .filter(c => c.code !== country.code && c.capital)
            .slice(0, 50);

        const wrongOptions = shuffleArray(otherCountries)
            .slice(0, config.optionCount - 1)
            .map(c => c.name);

        const options = shuffleArray([country.name, ...wrongOptions]);

        return {
            type: 'map',
            image: country.map,
            question: 'Which country is shown on this map?',
            options: options,
            correct: country.name,
            country: country.name
        };
    });
}

function generateHigherLowerQuestions(config) {
    const countries = shuffleArray(getFilteredCountries(config).filter(c => c.gdp))
        .slice(0, config.questionCount * 2);

    const questions = [];
    for (let i = 0; i < countries.length - 1; i += 2) {
        if (questions.length >= config.questionCount) break;

        const c1 = countries[i];
        const c2 = countries[i + 1];

        questions.push({
            type: 'higher-lower',
            question: 'Which country has a larger economy (GDP)?',
            options: [c1.name, c2.name],
            correct: c1.gdp > c2.gdp ? c1.name : c2.name,
            detail: `${c1.name}: $${(c1.gdp / 1e9).toFixed(1)}B | ${c2.name}: $${(c2.gdp / 1e9).toFixed(1)}B`
        });
    }

    return questions;
}

function generateVocabQuestions(config) {
    const levelVocab = VOCABULARY[currentLevel] || VOCABULARY.A1;
    const questions = [];

    for (let i = 0; i < Math.min(config.questionCount, levelVocab.length); i++) {
        const vocab = levelVocab[i];
        const otherVocab = levelVocab.filter((_, idx) => idx !== i);
        const wrongOptions = shuffleArray(otherVocab)
            .slice(0, config.optionCount - 1)
            .map(v => v.definition);

        const options = shuffleArray([vocab.definition, ...wrongOptions]);

        questions.push({
            type: 'vocab',
            question: `What does "${vocab.word}" mean?`,
            options: options,
            correct: vocab.definition,
            example: vocab.example
        });
    }

    return questions;
}

function generateSpellingQuestions(config) {
    const countries = shuffleArray(getFilteredCountries(config)).slice(0, config.questionCount);

    return countries.map(country => ({
        type: 'spelling',
        question: `Spell the capital of ${country.name}`,
        hint: `It starts with "${country.capital[0]}" and has ${country.capital.length} letters`,
        correct: country.capital.toLowerCase(),
        country: country.name
    }));
}

function generateReadingQuestions(config) {
    const countries = shuffleArray(getFilteredCountries(config)).slice(0, Math.min(5, config.questionCount));

    return countries.map(country => {
        const passage = `${country.name} is a country located in ${country.region}. ` +
            `The capital city is ${country.capital}. ` +
            (country.gdp ? `It has an economy worth approximately $${(country.gdp / 1e9).toFixed(1)} billion. ` : '') +
            `${country.name} is known for its unique culture and history.`;

        const otherCountries = shuffleArray(factbookData.countries.filter(c => c.code !== country.code))
            .slice(0, 3);

        return {
            type: 'reading',
            passage: passage,
            question: `What is the capital of ${country.name}?`,
            options: shuffleArray([country.capital, ...otherCountries.map(c => c.capital).filter(Boolean)]),
            correct: country.capital,
            country: country.name
        };
    });
}

function generateSentenceQuestions(config) {
    const countries = shuffleArray(getFilteredCountries(config)).slice(0, config.questionCount);

    return countries.map(country => {
        const sentence = `The capital of ${country.name} is ${country.capital}.`;
        const words = sentence.replace('.', '').split(' ');

        return {
            type: 'sentence',
            instruction: 'Put the words in the correct order:',
            words: shuffleArray(words),
            correct: sentence.replace('.', ''),
            country: country.name
        };
    });
}

function renderQuestion() {
    const question = gameState.questions[gameState.questionIndex];
    if (!question) return endGame(true);

    updateQuestionCounter();

    const container = document.getElementById('game-content');

    switch (question.type) {
        case 'flag':
        case 'map':
        case 'capital':
        case 'higher-lower':
        case 'vocab':
        case 'reading':
            renderMultipleChoice(container, question);
            break;
        case 'spelling':
            renderSpelling(container, question);
            break;
        case 'sentence':
            renderSentenceBuilder(container, question);
            break;
    }
}

function renderMultipleChoice(container, question) {
    container.innerHTML = '';

    const questionContainer = document.createElement('div');
    questionContainer.className = 'question-container';

    if (question.image) {
        const img = document.createElement('img');
        img.src = question.image;
        img.alt = 'Question image';
        img.className = 'question-image';
        img.onerror = function() { this.style.display = 'none'; };
        questionContainer.appendChild(img);
    }

    if (question.passage) {
        const passageDiv = document.createElement('div');
        passageDiv.className = 'reading-passage';
        const p = document.createElement('p');
        p.textContent = question.passage;
        passageDiv.appendChild(p);
        questionContainer.appendChild(passageDiv);
    }

    const questionText = document.createElement('p');
    questionText.className = 'question-text';
    questionText.textContent = question.question;
    questionContainer.appendChild(questionText);

    const answersGrid = document.createElement('div');
    answersGrid.className = 'answers-grid';

    question.options.forEach((option) => {
        const btn = document.createElement('button');
        btn.className = 'answer-btn';
        btn.dataset.answer = option;
        btn.textContent = option;
        btn.addEventListener('click', () => handleAnswer(option, question));
        answersGrid.appendChild(btn);
    });

    questionContainer.appendChild(answersGrid);
    container.appendChild(questionContainer);
}

function renderSpelling(container, question) {
    container.innerHTML = '';

    const spellingContainer = document.createElement('div');
    spellingContainer.className = 'spelling-container';

    const questionText = document.createElement('p');
    questionText.className = 'question-text';
    questionText.textContent = question.question;
    spellingContainer.appendChild(questionText);

    const spellingHint = document.createElement('p');
    spellingHint.className = 'spelling-hint';
    spellingHint.textContent = question.hint;
    spellingContainer.appendChild(spellingHint);

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'spelling-input';
    input.id = 'spelling-input';
    input.placeholder = 'Type your answer...';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    spellingContainer.appendChild(input);

    const submitBtn = document.createElement('button');
    submitBtn.className = 'btn btn-primary';
    submitBtn.id = 'submit-spelling';
    submitBtn.textContent = 'Submit';
    spellingContainer.appendChild(submitBtn);

    container.appendChild(spellingContainer);

    input.focus();

    submitBtn.addEventListener('click', () => {
        handleSpellingAnswer(input.value, question);
    });

    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSpellingAnswer(input.value, question);
        }
    });
}

function renderSentenceBuilder(container, question) {
    container.innerHTML = '';

    const builderContainer = document.createElement('div');
    builderContainer.className = 'sentence-builder';

    const questionText = document.createElement('p');
    questionText.className = 'question-text';
    questionText.textContent = question.instruction;
    builderContainer.appendChild(questionText);

    const wordBank = document.createElement('div');
    wordBank.className = 'word-bank';
    wordBank.id = 'word-bank';
    builderContainer.appendChild(wordBank);

    const sentenceArea = document.createElement('div');
    sentenceArea.className = 'sentence-area';
    sentenceArea.id = 'sentence-area';
    builderContainer.appendChild(sentenceArea);

    const submitBtn = document.createElement('button');
    submitBtn.className = 'btn btn-primary';
    submitBtn.id = 'submit-sentence';
    submitBtn.textContent = 'Check Answer';
    builderContainer.appendChild(submitBtn);

    container.appendChild(builderContainer);

    let selectedWords = [];

    question.words.forEach(w => {
        const chip = document.createElement('span');
        chip.className = 'word-chip';
        chip.dataset.word = w;
        chip.textContent = w;

        chip.addEventListener('click', () => {
            if (!chip.classList.contains('used')) {
                chip.classList.add('used');
                const word = chip.dataset.word;
                selectedWords.push(word);

                const newChip = document.createElement('span');
                newChip.className = 'word-chip';
                newChip.textContent = word;
                newChip.addEventListener('click', () => {
                    selectedWords = selectedWords.filter(wd => wd !== word);
                    chip.classList.remove('used');
                    newChip.remove();
                });
                sentenceArea.appendChild(newChip);
            }
        });

        wordBank.appendChild(chip);
    });

    submitBtn.addEventListener('click', () => {
        const answer = selectedWords.join(' ');
        handleAnswer(answer, question);
    });
}

function handleAnswer(answer, question) {
    const isCorrect = answer === question.correct;

    // Disable all buttons
    document.querySelectorAll('.answer-btn').forEach(btn => {
        btn.disabled = true;
        if (btn.dataset.answer === question.correct) {
            btn.classList.add('correct');
        } else if (btn.dataset.answer === answer && !isCorrect) {
            btn.classList.add('incorrect');
        }
    });

    if (isCorrect) {
        gameState.score += 10 * LEVEL_CONFIG[currentLevel].xpMultiplier;
        gameState.correctAnswers++;
        userProgress.correctTotal++;
        if (question.country) {
            userProgress.countriesLearned.add(question.country);
        }
    } else {
        userProgress.incorrectTotal++;
    }

    const detail = question.detail || (question.correct ? `The answer was: ${question.correct}` : '');
    showFeedback(isCorrect, detail);
}

function handleSpellingAnswer(answer, question) {
    const isCorrect = answer.toLowerCase().trim() === question.correct;

    if (isCorrect) {
        gameState.score += 15 * LEVEL_CONFIG[currentLevel].xpMultiplier;
        gameState.correctAnswers++;
        userProgress.correctTotal++;
        if (question.country) {
            userProgress.countriesLearned.add(question.country);
        }
    } else {
        userProgress.incorrectTotal++;
    }

    showFeedback(isCorrect, `The correct spelling is: ${question.correct.charAt(0).toUpperCase() + question.correct.slice(1)}`);
}

function nextQuestion() {
    gameState.questionIndex++;

    if (gameState.questionIndex >= gameState.totalQuestions) {
        endGame(true);
    } else {
        renderQuestion();
    }
}

function updateQuestionCounter() {
    document.getElementById('question-counter').textContent =
        `${gameState.questionIndex + 1}/${gameState.totalQuestions}`;
    document.getElementById('current-score').textContent =
        `Score: ${Math.round(gameState.score)}`;
}

function startTimer(seconds) {
    let remaining = seconds;
    updateTimerDisplay(remaining);

    gameState.timerInterval = setInterval(() => {
        remaining--;
        updateTimerDisplay(remaining);

        if (remaining <= 0) {
            clearInterval(gameState.timerInterval);
            endGame(true);
        }
    }, 1000);
}

function updateTimerDisplay(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    document.getElementById('timer').textContent =
        `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function endGame(completed = false) {
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
    }

    if (completed) {
        // Calculate results
        const xpEarned = Math.round(gameState.score);
        userProgress.totalXP += xpEarned;
        userProgress.gamesPlayed++;

        // Update streak
        const today = new Date().toDateString();
        if (userProgress.lastPlayDate !== today) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            if (userProgress.lastPlayDate === yesterday.toDateString()) {
                userProgress.streak++;
            } else if (userProgress.lastPlayDate !== today) {
                userProgress.streak = 1;
            }
        }
        userProgress.lastPlayDate = today;

        // Level up check
        const newLevel = Math.floor(userProgress.totalXP / 500) + 1;
        if (newLevel > userProgress.level) {
            userProgress.level = newLevel;
            showAchievement('Level Up!', `You reached level ${newLevel}!`);
        }

        saveUserProgress();

        // Show results
        document.getElementById('final-score').textContent = Math.round(gameState.score);
        document.getElementById('correct-answers').textContent =
            `${gameState.correctAnswers}/${gameState.totalQuestions}`;
        document.getElementById('xp-earned').textContent = `+${xpEarned} XP`;

        const accuracy = gameState.correctAnswers / gameState.totalQuestions;
        let medal = '🥉';
        if (accuracy >= 0.9) medal = '🥇';
        else if (accuracy >= 0.7) medal = '🥈';
        document.getElementById('results-medal').textContent = medal;

        showScreen('results-screen');
        updateUI();
    }
}

// =====================
// Start App
// =====================

document.addEventListener('DOMContentLoaded', init);
