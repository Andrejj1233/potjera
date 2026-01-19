let pitanja = [];
let nasumicnaPitanja = [];
let trenutnoP = 0;
let prednostKoraka = 2; // Default prednost igrača
let igracKoraci = 5; // Igrač počinje na polju 5
let lovacKoraci = 7; // Tragač počinje na polju 7 (najviše)
let igracOdgovor = null;
let lovacOdgovor = null;
let timerInterval = null;
let keyboardEnabled = false;

// Zvučni efekti
let backgroundMusic = new Audio('background_music.mp3');
backgroundMusic.volume = 0.3;
let dramaticMusic = new Audio('dramatic_music.mp3');
let tickingSound = new Audio('ticking.mp3');
let roundOverSound = new Audio('round_over.mp3');

// Postavi pozadinsku muziku da se ponavlja u krug
backgroundMusic.loop = true;
backgroundMusic.volume = 0.3;
dramaticMusic.loop = false;
dramaticMusic.volume = 0.3;

const fileInput = document.getElementById('file-input');
const startBtn = document.getElementById('start-button');
const loadScreen = document.getElementById('load-screen');
const gameScreen = document.getElementById('game-screen');

// Učitavanje fajla
if (fileInput) {
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const content = ev.target.result;
                    if (file.name.endsWith('.json')) {
                        pitanja = JSON.parse(content);
                    } else {
                        pitanja = parseTxt(content);
                    }
                    if (pitanja.length > 0) {
                        startBtn.disabled = false;
                        startBtn.textContent = `Započni igru (${pitanja.length} pitanja)`;
                    }
                } catch (err) {
                    alert('Greška pri učitavanju fajla: ' + err.message);
                }
            };
            reader.readAsText(file);
        }
    });
}

// Parsiranje TXT fajla
function parseTxt(content) {
    const lines = content.trim().split('\n');
    const q = [];
    for (let i = 0; i < lines.length; i += 5) {
        if (i + 4 < lines.length) {
            q.push({
                pitanje: lines[i].trim(),
                a: lines[i + 1].replace(/^a[:\)]?\s*/i, '').trim(),
                b: lines[i + 2].replace(/^b[:\)]?\s*/i, '').trim(),
                c: lines[i + 3].replace(/^c[:\)]?\s*/i, '').trim(),
                tacan: lines[i + 4].toLowerCase().trim()
            });
        }
    }
    return q;
}

// Funkcija za mešanje pitanja (Fisher-Yates algoritam)
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// Započni igru
if (startBtn) {
    startBtn.addEventListener('click', () => {
        if (pitanja.length === 0) return;
        
        // Uzmi izabranu prednost
        const prednostSelect = document.getElementById('prednost-select');
        if (prednostSelect) {
            prednostKoraka = parseInt(prednostSelect.value);
        }
        
        // Postavi početne pozicije - FIKSNO 7 polja
        lovacKoraci = 7;
        igracKoraci = lovacKoraci - prednostKoraka;
        
        nasumicnaPitanja = shuffleArray(pitanja);
        loadScreen.style.display = 'none';
        gameScreen.style.display = 'block';
        
        // Pokreni pozadinsku muziku
        backgroundMusic.play().catch(e => console.log('Audio play error:', e));
        
        setupKeyboardControls();
        startRound();
    });
}

// Započni rundu
function startRound() {
    if (trenutnoP >= nasumicnaPitanja.length) {
        endGame('igrac');
        return;
    }

    // Proveri da li je tragač stigao igrača
    if (lovacKoraci <= igracKoraci) {
        endGame('lovac');
        return;
    }

    igracOdgovor = null;
    lovacOdgovor = null;
    keyboardEnabled = false;

    updateAnswerIndicators();
    
    const p = nasumicnaPitanja[trenutnoP];
    
    // Prikaži pitanje i odgovore odmah
    const el = document.getElementById('question-text');
    el.textContent = p.pitanje;
    showAnswersResults(p);
    
    // Pokreni tajmer nakon 6s
    setTimeout(() => {
        keyboardEnabled = true;
        startTimer();
    }, 8000);
}

// Prikaži odgovore (samo jedan set)
function showAnswersResults(p) {
    const answersDiv = document.getElementById('answers-container');
    
    if (!answersDiv) {
        console.error('answers-container element not found');
        return;
    }
    
    answersDiv.innerHTML = '';
    
    ['a', 'b', 'c'].forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'answer-btn';
        btn.textContent = `${opt.toUpperCase()}) ${p[opt]}`;
        btn.style.animationDelay = `${idx * 0.15}s`;
        btn.dataset.answer = opt;
        answersDiv.appendChild(btn);
    });
}

// Odabir odgovora
function selectAnswer(player, ans) {
    if (!keyboardEnabled) return;
    
    if (player === 'igrac') {
        igracOdgovor = ans;
    } else {
        lovacOdgovor = ans;
    }
    
    updateAnswerIndicators();
}

// Ažuriraj indikatore odgovora
function updateAnswerIndicators() {
    const igracIndicator = document.getElementById('igrac-indicator');
    const lovacIndicator = document.getElementById('lovac-indicator');
    
    if (igracIndicator) {
        if (igracOdgovor) {
            igracIndicator.textContent = '✓ Odgovoreno';
            igracIndicator.classList.add('answered');
        } else {
            igracIndicator.textContent = 'Nije odgovoreno';
            igracIndicator.classList.remove('answered');
        }
    }
    
    if (lovacIndicator) {
        if (lovacOdgovor) {
            lovacIndicator.textContent = '✓ Odgovoreno';
            lovacIndicator.classList.add('answered');
        } else {
            lovacIndicator.textContent = 'Nije odgovoreno';
            lovacIndicator.classList.remove('answered');
        }
    }
}

// Postavljanje kontrola tastature
function setupKeyboardControls() {
    document.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        
        console.log('Taster pritisnut:', key); // DEBUG
        
        // Easter egg za čvarke
        if (!keys[key]) {
            keys[key] = true;
            
            if (keys['d'] && keys['b'] && keys['shift']) {
                alert('Bilo bi BEZOBRAZNO reći da najbolji čvarci nisu iz Miloševca!');
                keys = {};
            }
        }
        
        // Ako je prikazan pyramid overlay, slušaj za taster "n" od voditelja
        const pyramidOverlay = document.getElementById('pyramid-overlay');
        if (pyramidOverlay && pyramidOverlay.style.display === 'flex') {
            console.log('Pyramid overlay je prikazan'); // DEBUG
            if (key === 'n') {
                console.log('Pritisnut N na piramidi'); // DEBUG
                // Proveri da li je igra gotova pre nego što nastaviš
                if (lovacKoraci <= igracKoraci) {
                    // Tragač je stigao igrača - igra je gotova
                    pyramidOverlay.style.display = 'none';
                    endGame('lovac');
                    return;
                }
                
                if (trenutnoP >= nasumicnaPitanja.length - 1) {
                    // Nema više pitanja - igrač je pobijedio
                    pyramidOverlay.style.display = 'none';
                    endGame('igrac');
                    return;
                }
                
                // Fade out dramatic music i fade in background music
                fadeOutMusic(dramaticMusic, () => {
                    fadeInMusic(backgroundMusic);
                });
                
                pyramidOverlay.style.display = 'none';
                trenutnoP++;
                startRound();
            }
            return;
        }
        
        // Ako je prikazan result overlay (odgovori bez statusa), slušaj za taster "n"
        const resultOverlay = document.getElementById('result-overlay');
        if (resultOverlay && resultOverlay.style.display === 'flex') {
            console.log('Result overlay je prikazan'); // DEBUG
            if (key === 'n') {
                console.log('Pritisnut N na result overlay'); // DEBUG
                resultOverlay.style.display = 'none';
                showCorrectAnswer();
            }
            return;
        }
        
        // Ako je prikazan answer status overlay, slušaj za taster "n"
        const answerStatusOverlay = document.getElementById('answer-status-overlay');
        if (answerStatusOverlay && answerStatusOverlay.style.display === 'flex') {
            console.log('Answer status overlay je prikazan'); // DEBUG
            if (key === 'n') {
                console.log('Pritisnut N na answer status overlay'); // DEBUG
                answerStatusOverlay.style.display = 'none';
                showPyramid();
            }
            return;
        }
        
        // Normalne kontrole za odgovaranje
        if (!keyboardEnabled) return;
        
        // TRAGAČ kontrole: Q (a), R (b), U (c)
        if (key === '2') {
            selectAnswer('lovac', 'a');
        } else if (key === '5') {
            selectAnswer('lovac', 'b');
        } else if (key === '8') {
            selectAnswer('lovac', 'c');
        }
        
        // IGRAČ kontrole: A (a), F (b), J (c)
        if (key === '3') {
            selectAnswer('igrac', 'a');
        } else if (key === '6') {
            selectAnswer('igrac', 'b');
        } else if (key === '9') {
            selectAnswer('igrac', 'c');
        }
    });
}

// Tajmer
function startTimer() {
    const timerBoxLeft = document.getElementById('timer-box-left');
    const timerBoxRight = document.getElementById('timer-box-right');
    const counterLeft = document.getElementById('timer-count-left');
    const counterRight = document.getElementById('timer-count-right');
    
    timerBoxLeft.style.display = 'block';
    timerBoxRight.style.display = 'block';
    
    let t = 5;
    counterLeft.textContent = t;
    counterRight.textContent = t;
    
    // Pusti prvi ticking zvuk
    tickingSound.play().catch(e => console.log('Audio play error:', e));
    
    timerInterval = setInterval(() => {
        t--;
        counterLeft.textContent = t;
        counterRight.textContent = t;
        
        // Za poslednje odbrojavanje (0) pusti ticking_end.mp3
        if (t === 0) {
            tickingSound.currentTime = 0;
            tickingSound.play().catch(e => console.log('Audio play error:', e));
        } else if (t > 0) {
            // Za ostala odbrojavanja pusti normalni ticking
            tickingSound.currentTime = 0;
            tickingSound.play().catch(e => console.log('Audio play error:', e));
        }
        
        if (t <= 0) {
            clearInterval(timerInterval);
            keyboardEnabled = false;
            timerBoxLeft.style.display = 'none';
            timerBoxRight.style.display = 'none';
            showAnswersResultsResults();
        }
    }, 1000);
}

// Prikaži odgovore igrača (bez statusa tačno/netačno)
function showAnswersResultsResults() {
    // Pusti zvuk za kraj runde
    roundOverSound.play().catch(e => console.log('Audio play error:', e));
    
    // Fade out background music i fade in dramatic music
    fadeOutMusic(backgroundMusic, () => {
        fadeInMusic(dramaticMusic);
    });
    
    const p = nasumicnaPitanja[trenutnoP];
    
    // Prikaži rezultate bez statusa
    const resultOverlay = document.getElementById('result-overlay');
    const lovacAnswerEl = document.getElementById('lovac-answer');
    const igracAnswerEl = document.getElementById('igrac-answer');
    
    // Tragač rezultat - samo odgovor
    if (lovacOdgovor) {
        lovacAnswerEl.textContent = `Odgovor: ${lovacOdgovor.toUpperCase()}`;
    } else {
        lovacAnswerEl.textContent = 'Nije odgovoreno';
    }
    
    // Igrač rezultat - samo odgovor
    if (igracOdgovor) {
        igracAnswerEl.textContent = `Odgovor: ${igracOdgovor.toUpperCase()}`;
    } else {
        igracAnswerEl.textContent = 'Nije odgovoreno';
    }
    
    console.log('Prikazujem result overlay');
    resultOverlay.style.display = 'flex';
}

// Prikaži status odgovora i tačan odgovor (nakon pritiska "n")
function showCorrectAnswer() {
    console.log('showCorrectAnswer() pozvana'); // DEBUG
    
    const p = nasumicnaPitanja[trenutnoP];
    
    // Proveri tačnost
    const lovacTacan = lovacOdgovor === p.tacan;
    const igracTacan = igracOdgovor === p.tacan;
    
    console.log('Lovac tacan:', lovacTacan, 'Igrac tacan:', igracTacan); // DEBUG
    
    // Sačuvaj stare pozicije pre ažuriranja
    window.oldLovacKoraci = lovacKoraci;
    window.oldIgracKoraci = igracKoraci;
    
    // Proveri da li je igrač na polju 1 i odgovorio tačno (to znači pobjedu)
    const igracPobedio = (igracKoraci === 1 && igracTacan);
    
    console.log('Igrac pobedio:', igracPobedio); // DEBUG
    
    // Ažuriraj pozicije
    if (lovacTacan) {
        lovacKoraci--;
    }
    
    if (igracTacan && !igracPobedio) {
        // Samo ažuriraj poziciju ako igrač nije već pobijedio
        igracKoraci--;
    }
    
    // Sakrij result overlay
    const resultOverlay = document.getElementById('result-overlay');
    resultOverlay.style.display = 'none';
    
    const answerStatusOverlay = document.getElementById('answer-status-overlay');
    const lovacStatusEl = document.getElementById('lovac-status-final');
    const igracStatusEl = document.getElementById('igrac-status-final');
    const correctAnswerEl = document.getElementById('correct-answer-final');
    
    // Tragač status
    lovacStatusEl.textContent = lovacTacan ? '✓ TAČNO' : '✗ NETAČNO';
    lovacStatusEl.className = 'answer-status ' + (lovacTacan ? 'correct' : 'incorrect');
    
    // Igrač status
    igracStatusEl.textContent = igracTacan ? '✓ TAČNO' : '✗ NETAČNO';
    igracStatusEl.className = 'answer-status ' + (igracTacan ? 'correct' : 'incorrect');
    
    // Tačan odgovor
    correctAnswerEl.textContent = `${p.tacan.toUpperCase()}) ${p[p.tacan]}`;
    
    console.log('Prikazujem answer status overlay');
    answerStatusOverlay.style.display = 'flex';
    
    // Ako je igrač pobijedio, automatski pređi na piramidu nakon 3s
    if (igracPobedio) {
        console.log('Igrac je pobijedio - auto prelazak na piramidu'); // DEBUG
        setTimeout(() => {
            answerStatusOverlay.style.display = 'none';
            showPyramidAndEndGame();
        }, 3000);
    }
}

// Prikaži piramidu
function showPyramid() {
    console.log('showPyramid() pozvana'); // DEBUG
    
    // Uzmi stare pozicije iz window objekta
    const oldLovacKoraci = window.oldLovacKoraci;
    const oldIgracKoraci = window.oldIgracKoraci;
    
    console.log('Stare pozicije - Lovac:', oldLovacKoraci, 'Igrac:', oldIgracKoraci); // DEBUG
    console.log('Nove pozicije - Lovac:', lovacKoraci, 'Igrac:', igracKoraci); // DEBUG
    
    // Sakrij answer status overlay
    const answerStatusOverlay = document.getElementById('answer-status-overlay');
    answerStatusOverlay.style.display = 'none';
    
    // Prikaži piramidu sa starim pozicijama prvo
    const overlay = document.getElementById('pyramid-overlay');
    const pyramidEl = document.getElementById('pyramid');
    
    pyramidEl.innerHTML = '';
    
    // FIKSNA PIRAMIDA SA 7 POLJA (od 7 do 1)
    const totalSteps = 7;
    
    // Generiši piramidu (od najvišeg ka najnižem, samo do 1)
    for (let i = totalSteps; i >= 1; i--) {
        const row = document.createElement('div');
        row.className = 'pyramid-row';
        
        const cell = document.createElement('div');
        cell.className = 'pyramid-cell';
        cell.textContent = i;
        cell.dataset.step = i;
        
        // Dodaj igrače na njihovim STARIM pozicijama
        if (i === oldLovacKoraci && i === oldIgracKoraci) {
            cell.classList.add('both-players');
            cell.innerHTML = `${i}<br><span class="player-icon">🦅🃏</span>`;
        } else if (i === oldLovacKoraci) {
            cell.classList.add('lovac-position');
            cell.innerHTML = `${i}<br><span class="player-icon lovac-icon">🦅</span>`;
        } else if (i === oldIgracKoraci) {
            cell.classList.add('igrac-position');
            cell.innerHTML = `${i}<br><span class="player-icon igrac-icon">🃏</span>`;
        }
        
        row.appendChild(cell);
        pyramidEl.appendChild(row);
    }
    
    console.log('Prikazujem pyramid overlay');
    overlay.style.display = 'flex';
    
    // Animiraj pomjeranje nakon 1.5s
    setTimeout(() => {
        animateMovement(oldLovacKoraci, lovacKoraci, oldIgracKoraci, igracKoraci, 1, totalSteps);
    }, 1500);
}

// Nova funkcija za prikaz piramide i završetak igre (kada igrač pobedi)
function showPyramidAndEndGame() {
    console.log('showPyramidAndEndGame() pozvana'); // DEBUG
    
    // Uzmi stare pozicije iz window objekta
    const oldLovacKoraci = window.oldLovacKoraci;
    const oldIgracKoraci = window.oldIgracKoraci;
    
    // Prikaži piramidu sa starim pozicijama prvo
    const overlay = document.getElementById('pyramid-overlay');
    const pyramidEl = document.getElementById('pyramid');
    
    pyramidEl.innerHTML = '';
    
    // FIKSNA PIRAMIDA SA 7 POLJA (od 7 do 1)
    const totalSteps = 7;
    
    // Generiši piramidu (od najvišeg ka najnižem, samo do 1)
    for (let i = totalSteps; i >= 1; i--) {
        const row = document.createElement('div');
        row.className = 'pyramid-row';
        
        const cell = document.createElement('div');
        cell.className = 'pyramid-cell';
        cell.textContent = i;
        cell.dataset.step = i;
        
        // Dodaj igrače na njihovim STARIM pozicijama
        if (i === oldLovacKoraci && i === oldIgracKoraci) {
            cell.classList.add('both-players');
            cell.innerHTML = `${i}<br><span class="player-icon">🦅🃏</span>`;
        } else if (i === oldLovacKoraci) {
            cell.classList.add('lovac-position');
            cell.innerHTML = `${i}<br><span class="player-icon lovac-icon">🦅</span>`;
        } else if (i === oldIgracKoraci) {
            cell.classList.add('igrac-position');
            cell.innerHTML = `${i}<br><span class="player-icon igrac-icon">🃏</span>`;
        }
        
        row.appendChild(cell);
        pyramidEl.appendChild(row);
    }
    
    console.log('Prikazujem pyramid overlay pre pobjede');
    overlay.style.display = 'flex';
    
    // Animiraj pomjeranje nakon 1.5s
    setTimeout(() => {
        animateMovementToZero(oldLovacKoraci, lovacKoraci, oldIgracKoraci);
        
        // Nakon animacije, prikaži pobjedu posle 3s
        setTimeout(() => {
            overlay.style.display = 'none';
            endGame('igrac');
        }, 3500);
    }, 1500);
}

// Animiraj pomjeranje igrača
function animateMovement(oldLovac, newLovac, oldIgrac, newIgrac, startStep, endStep) {
    const cells = document.querySelectorAll('.pyramid-cell');
    
    // Ukloni stare pozicije
    cells.forEach(cell => {
        const step = parseInt(cell.dataset.step);
        
        if (step === oldLovac || step === oldIgrac) {
            const icons = cell.querySelectorAll('.player-icon');
            icons.forEach(icon => {
                icon.classList.add('move-out');
            });
        }
    });
    
    // Nakon animacije uklanjanja (0.5s), dodaj na nove pozicije
    setTimeout(() => {
        cells.forEach(cell => {
            const step = parseInt(cell.dataset.step);
            cell.className = 'pyramid-cell';
            
            // Postavi nove pozicije
            if (step === newLovac && step === newIgrac) {
                cell.classList.add('both-players');
                cell.innerHTML = `${step}<br><span class="player-icon move-in">🦅🃏</span>`;
            } else if (step === newLovac) {
                cell.classList.add('lovac-position');
                cell.innerHTML = `${step}<br><span class="player-icon lovac-icon move-in">🦅</span>`;
            } else if (step === newIgrac) {
                cell.classList.add('igrac-position');
                cell.innerHTML = `${step}<br><span class="player-icon igrac-icon move-in">🃏</span>`;
            } else {
                cell.textContent = step;
            }
        });
    }, 500);
}

// Animacija pomjeranja kada igrač pobjeđuje (ostaje na polju 1 sa specijalnim efektom)
function animateMovementToZero(oldLovac, newLovac, oldIgrac) {
    const cells = document.querySelectorAll('.pyramid-cell');
    
    // Ukloni stare pozicije
    cells.forEach(cell => {
        const step = parseInt(cell.dataset.step);
        
        if (step === oldLovac || step === oldIgrac) {
            const icons = cell.querySelectorAll('.player-icon');
            icons.forEach(icon => {
                icon.classList.add('move-out');
            });
        }
    });
    
    // Nakon animacije uklanjanja (0.5s), dodaj na nove pozicije
    setTimeout(() => {
        cells.forEach(cell => {
            const step = parseInt(cell.dataset.step);
            cell.className = 'pyramid-cell';
            
            // Postavi nove pozicije
            if (step === newLovac && step === 1) {
                // Oboje na polju 1 (nije moguće jer igrač pobjeđuje)
                cell.classList.add('both-players');
                cell.innerHTML = `${step}<br><span class="player-icon move-in">🦅🃏✨</span>`;
            } else if (step === newLovac) {
                cell.classList.add('lovac-position');
                cell.innerHTML = `${step}<br><span class="player-icon lovac-icon move-in">🦅</span>`;
            } else if (step === 1) {
                // Igrač ostaje na polju 1 sa pobjedničkim efektom
                cell.classList.add('igrac-victory');
                cell.innerHTML = `${step}<br><span class="player-icon igrac-icon move-in victory-pulse">🃏✨</span>`;
            } else {
                cell.textContent = step;
            }
        });
    }, 500);
}

// Pracenje pritisnutih tastera
let keys = {};

// Slusaj kada je taster otpusten
document.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
});

// Funkcije za fade in/out muzike
function fadeOutMusic(audio, callback) {
    if (!audio || audio.paused) {
        if (callback) callback();
        return;
    }
    
    const fadeOutInterval = setInterval(() => {
        if (audio.volume > 0.05) {
            audio.volume = Math.max(0, audio.volume - 0.05);
        } else {
            audio.volume = 0;
            audio.pause();
            clearInterval(fadeOutInterval);
            if (callback) callback();
        }
    }, 50);
}

function fadeInMusic(audio) {
    if (!audio) return;
    
    audio.volume = 0;
    audio.play().catch(e => console.log('Audio play error:', e));
    
    const fadeInInterval = setInterval(() => {
        if (audio.volume < 0.25) {
            audio.volume = Math.min(0.3, audio.volume + 0.05);
        } else {
            audio.volume = 0.3;
            clearInterval(fadeInInterval);
        }
    }, 50);
}

// Kraj igre
function endGame(winner) {
    const overlay = document.getElementById('endgame-overlay');
    const winnerText = document.getElementById('winner-text');
    
    if (winner === 'igrac') {
        winnerText.textContent = '🎉 POBJEDA IGRAČA! 🎉';
        winnerText.style.color = '#51cf66';
    } else {
        winnerText.textContent = '🦅 POBJEDA TRAGAČA! 🦅';
        winnerText.style.color = '#ff6b6b';
    }
    
    document.getElementById('final-lovac').textContent = lovacKoraci;
    document.getElementById('final-igrac').textContent = igracKoraci;
    
    overlay.style.display = 'flex';
}