const $ = (id) => document.getElementById(id);

let totalScore = 0;
let matchScore = 0;
let matchedCount = 0;
let selectedTribe = null;
let selectedRegion = null;
let memoryMoves = 0;
let memoryFound = 0;
let openedCards = [];
let lockBoard = false;
let toastTimer;
let crosswordScored = false;
let activeWord = null;
let crosswordCells = {};

const tribes = [
  { name: "Karo", image: "karo.jpg", clue: "Aku memiliki tradisi pesta kerja atau gotong royong yang disebut aron." },
  { name: "Pakpak", image: "pakpak.jpg", clue: "Aku memiliki kerajinan tradisional berupa anyaman tikar dan keranjang dari bahan alam." },
  { name: "Simalungun", image: "simalungun.jpg", clue: "Aku memiliki tradisi adat Rondang Bittang, perayaan yang berkaitan dengan kebahagiaan dan kebudayaan." },
  { name: "Melayu", image: "melayu.jpg", clue: "Aku memiliki tradisi pantun yang sering digunakan untuk menyampaikan nasihat atau pesan." },
  { name: "Jawa", image: "jawa.jpg", clue: "Aku memiliki tradisi sungkem kepada orang tua sebagai bentuk penghormatan dan meminta restu." },
  { name: "Mandailing", image: "mandailing.jpg", clue: "Aku memiliki alat musik tradisional bernama Gordang Sambilan." },
  { name: "Angkola", image: "angkola.jpg", clue: "Aku memiliki tradisi mangupa sebagai ungkapan syukur dan doa keselamatan." },
  { name: "Toba", image: "toba.jpg", clue: "Aku memiliki makanan khas berupa arsik, yaitu hidangan ikan dengan bumbu khas." },
  { name: "Nias", image: "nias.jpg", clue: "Aku terkenal dengan tradisi lompat batu yang dilakukan oleh para pemuda." }
];

const memoryPairs = [
  { id: "lompat", name: "Lompat Batu Nias", desc: "Tradisi Fahombo", image: "lompat-batu-nias.jpg", emoji: "🪨" },
  { id: "ulos", name: "Kain Ulos", desc: "Kain tradisional Batak", image: "ulos.jpg", emoji: "🧵" },
  { id: "tortor", name: "Tari Tortor", desc: "Tarian tradisional", image: "tortor.jpg", emoji: "💃" },
  { id: "tenun", name: "Tenun Tradisional", desc: "Kerajinan kain daerah", image: "tenun.jpg", emoji: "🪡" },
  { id: "gordang", name: "Gordang Sambilan", desc: "Alat musik Mandailing", image: "gordang-sambilan.jpg", emoji: "🥁" },
  { id: "busana", name: "Busana Adat", desc: "Pakaian adat Sumatera Utara", image: "busana-adat.jpg", emoji: "👑" }
];

// Semua jawaban TTS ditempatkan pada satu papan 12 x 9.
// Kata mendatar dan menurun saling berpotongan pada huruf yang sama.
const crosswordWords = [
  { id: "ulos", answer: "ULOS", direction: "across", row: 5, col: 2, number: 1, clue: "Kain tradisional yang menjadi simbol budaya Batak." },
  { id: "nias", answer: "NIAS", direction: "across", row: 3, col: 0, number: 2, clue: "Suku yang terkenal dengan tradisi lompat batu." },
  { id: "gordang", answer: "GORDANG", direction: "across", row: 9, col: 2, number: 3, clue: "Alat musik tradisional Mandailing yang terdiri dari sembilan gendang." },
  { id: "karo", answer: "KARO", direction: "down", row: 8, col: 6, number: 4, clue: "Suku yang memiliki rumah adat Siwaluh Jabu." },
  { id: "tortor", answer: "TORTOR", direction: "down", row: 4, col: 4, number: 5, clue: "Tarian tradisional Batak yang dilakukan dalam berbagai acara adat." },
  { id: "melayu", answer: "MELAYU", direction: "down", row: 0, col: 2, number: 6, clue: "Suku yang memiliki tradisi dan budaya di wilayah pesisir Sumatera Utara." }
];

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(screen => screen.classList.remove("active"));
  $(id).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateScore(points) {
  totalScore += points;
  $("totalScore").textContent = totalScore;
}

function toast(message) {
  const element = $("toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("show"), 1900);
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

$("startBtn").addEventListener("click", () => showScreen("menuScreen"));
$("brandHome").addEventListener("click", event => {
  event.preventDefault();
  showScreen("homeScreen");
});
document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showScreen(button.dataset.go));
});
document.querySelectorAll("[data-game]").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.game === "match") { setupMatch(); showScreen("matchScreen"); }
    if (button.dataset.game === "memory") { setupMemory(); showScreen("memoryScreen"); }
    if (button.dataset.game === "crossword") { setupCrossword(); showScreen("crosswordScreen"); }
  });
});

// GAME 1: AKU SUKU APA?
function setupMatch() {
  matchedCount = 0;
  matchScore = 0;
  selectedTribe = null;
  selectedRegion = null;
  $("matchScore").textContent = "0";
  $("matchProgress").textContent = `0 dari ${tribes.length} jawaban benar`;
  $("matchNext").disabled = true;
  $("matchHint").textContent = "💡 Baca petunjuk pada gambar, lalu pilih nama suku yang sesuai.";

  const clueBox = $("tribeCards");
  const answerBox = $("regionCards");
  clueBox.innerHTML = "";
  answerBox.innerHTML = "";

  shuffle(tribes).forEach(tribe => {
    const card = document.createElement("button");
    card.className = "match-card clue-card";
    card.dataset.tribe = tribe.name;
    card.innerHTML = `
      <img src="images/${tribe.image}" alt="Pakaian adat ${tribe.name}" loading="eager">
      <span class="clue-question">Aku suku apa?</span>
      <small>${tribe.clue}</small>`;
    const image = card.querySelector("img");
    image.addEventListener("error", () => {
      image.alt = `Gambar ${tribe.name} tidak dapat dimuat`;
      card.classList.add("image-missing");
    });
    card.addEventListener("click", () => {
      if (card.classList.contains("correct")) return;
      document.querySelectorAll("#tribeCards .match-card").forEach(item => item.classList.remove("selected"));
      card.classList.add("selected");
      selectedTribe = tribe.name;
      tryMatch();
    });
    clueBox.appendChild(card);
  });

  shuffle(tribes).forEach(tribe => {
    const button = document.createElement("button");
    button.className = "match-card name-card";
    button.dataset.for = tribe.name;
    button.textContent = tribe.name;
    button.addEventListener("click", () => {
      if (button.classList.contains("correct")) return;
      document.querySelectorAll("#regionCards .match-card").forEach(item => item.classList.remove("selected"));
      button.classList.add("selected");
      selectedRegion = tribe.name;
      tryMatch();
    });
    answerBox.appendChild(button);
  });
}

function tryMatch() {
  if (!selectedTribe || !selectedRegion) return;
  const clueCard = [...document.querySelectorAll("#tribeCards .match-card")]
    .find(card => card.dataset.tribe === selectedTribe);
  const answerCard = [...document.querySelectorAll("#regionCards .match-card")]
    .find(card => card.dataset.for === selectedRegion);

  if (selectedTribe === selectedRegion) {
    clueCard.classList.remove("selected");
    answerCard.classList.remove("selected");
    clueCard.classList.add("correct");
    answerCard.classList.add("correct");
    clueCard.disabled = true;
    answerCard.disabled = true;
    matchedCount++;
    matchScore += 10;
    updateScore(10);
    $("matchScore").textContent = matchScore;
    $("matchProgress").textContent = `${matchedCount} dari ${tribes.length} jawaban benar`;
    toast("Tepat sekali! Kamu hebat! +10 poin ⭐");
    if (matchedCount === tribes.length) {
      $("matchNext").disabled = false;
      $("matchHint").textContent = "🎉 Semua suku berhasil ditebak. Ayo lanjut ke Memory Card!";
      toast("Luar biasa! Semua jawaban benar! 🎊");
    }
  } else {
    clueCard.classList.add("wrong");
    answerCard.classList.add("wrong");
    toast("Belum tepat. Coba baca petunjuknya lagi, ya! 😊");
    setTimeout(() => clueCard.classList.remove("wrong", "selected"), 450);
    setTimeout(() => answerCard.classList.remove("wrong", "selected"), 450);
  }
  selectedTribe = null;
  selectedRegion = null;
}

$("resetMatch").addEventListener("click", setupMatch);
$("matchNext").addEventListener("click", () => { setupMemory(); showScreen("memoryScreen"); });

// GAME 2: MEMORY CARD BUDAYA
function setupMemory() {
  memoryMoves = 0;
  memoryFound = 0;
  openedCards = [];
  lockBoard = false;
  $("memoryPairs").textContent = "0/6";
  $("memoryMoves").textContent = "0";
  $("memoryNext").disabled = true;

  const deck = shuffle(memoryPairs.flatMap(pair => [
    { ...pair, type: "picture" },
    { ...pair, type: "name" }
  ]));
  const board = $("memoryBoard");
  board.innerHTML = "";

  deck.forEach(item => {
    const card = document.createElement("button");
    card.className = "memory-card";
    card.setAttribute("aria-label", "Kartu tertutup");
    const front = item.type === "picture"
      ? `<span class="memory-face memory-front"><img src="images/${item.image}" alt="${item.name}" loading="eager" decoding="async"><strong>${item.name}</strong><small>${item.desc}</small><span class="image-fallback" hidden>${item.emoji}</span></span>`
      : `<span class="memory-face memory-front name-front"><span class="memory-emoji">${item.emoji}</span><strong>${item.name}</strong><small>${item.desc}</small></span>`;
    card.innerHTML = `<span class="memory-face memory-back">✿<small>BUKA AKU</small></span>${front}`;
    const image = card.querySelector(".memory-front img");
    if (image) {
      image.addEventListener("error", () => {
        image.hidden = true;
        const fallback = card.querySelector(".image-fallback");
        if (fallback) fallback.hidden = false;
      });
    }
    card.addEventListener("click", () => flipCard(card, item));
    board.appendChild(card);
  });
}

function flipCard(card, item) {
  if (lockBoard || card.classList.contains("flipped") || card.classList.contains("matched")) return;
  card.classList.add("flipped");
  card.setAttribute("aria-label", item.name);
  openedCards.push({ card, item });

  if (openedCards.length !== 2) return;
  memoryMoves++;
  $("memoryMoves").textContent = memoryMoves;
  const [first, second] = openedCards;

  if (first.item.id === second.item.id && first.item.type !== second.item.type) {
    first.card.classList.add("matched");
    second.card.classList.add("matched");
    memoryFound++;
    $("memoryPairs").textContent = `${memoryFound}/6`;
    updateScore(15);
    openedCards = [];
    toast("Pasangan ditemukan! +15 poin 🌟");
    if (memoryFound === 6) {
      $("memoryNext").disabled = false;
      toast("Hebat! Semua kartu sudah berpasangan! 🎉");
    }
  } else {
    lockBoard = true;
    setTimeout(() => {
      first.card.classList.remove("flipped");
      second.card.classList.remove("flipped");
      first.card.setAttribute("aria-label", "Kartu tertutup");
      second.card.setAttribute("aria-label", "Kartu tertutup");
      openedCards = [];
      lockBoard = false;
    }, 1000);
  }
}

$("resetMemory").addEventListener("click", setupMemory);
$("memoryNext").addEventListener("click", () => { setupCrossword(); showScreen("crosswordScreen"); });

// GAME 3: TTS YANG MENYATU DAN SALING BERPOTONGAN
function cellKey(row, col) { return `${row}-${col}`; }

function setupCrossword() {
  crosswordScored = false;
  activeWord = null;
  crosswordCells = {};
  $("crosswordFeedback").textContent = "";
  $("crosswordFeedback").className = "feedback";
  $("crosswordProgress").textContent = "0/6 benar";
  $("finishBtn").disabled = true;

  crosswordWords.forEach(word => {
    word.cells = [];
    [...word.answer].forEach((letter, index) => {
      const row = word.row + (word.direction === "down" ? index : 0);
      const col = word.col + (word.direction === "across" ? index : 0);
      const key = cellKey(row, col);
      if (!crosswordCells[key]) crosswordCells[key] = { row, col, letter, words: [] };
      if (crosswordCells[key].letter !== letter) {
        throw new Error(`Susunan TTS bertabrakan pada kotak ${key}`);
      }
      crosswordCells[key].words.push(word.id);
      word.cells.push(key);
    });
  });

  const grid = $("crosswordGrid");
  grid.innerHTML = "";
  for (let row = 0; row < 12; row++) {
    for (let col = 0; col < 9; col++) {
      const key = cellKey(row, col);
      const cell = crosswordCells[key];
      const box = document.createElement("div");
      box.className = cell ? "crossword-cell" : "crossword-cell empty";
      if (cell) {
        const startWord = crosswordWords.find(word => word.row === row && word.col === col);
        if (startWord) {
          const badge = document.createElement("span");
          badge.className = "cell-number";
          badge.textContent = startWord.number;
          box.appendChild(badge);
        }
        const input = document.createElement("input");
        input.maxLength = 1;
        input.autocomplete = "off";
        input.setAttribute("aria-label", `Kotak baris ${row + 1} kolom ${col + 1}`);
        input.dataset.key = key;
        input.addEventListener("input", () => {
          input.value = input.value.toUpperCase().replace(/[^A-Z]/g, "").slice(-1);
          box.classList.remove("correct", "incorrect");
          if (input.value) moveToNextCell(key);
        });
        input.addEventListener("keydown", event => handleGridKey(event, key));
        input.addEventListener("focus", () => highlightCellWords(key));
        box.appendChild(input);
      }
      grid.appendChild(box);
    }
  }
  renderClues("across", "acrossClues");
  renderClues("down", "downClues");
}

function renderClues(direction, targetId) {
  const list = $(targetId);
  list.innerHTML = "";
  crosswordWords.filter(word => word.direction === direction)
    .sort((a, b) => a.number - b.number)
    .forEach(word => {
      const item = document.createElement("li");
      item.value = word.number;
      item.dataset.word = word.id;
      item.textContent = `${word.number}. ${word.clue} (${word.answer.length} huruf)`;
      item.addEventListener("click", () => {
        activeWord = word;
        highlightWord(word);
        const firstInput = document.querySelector(`[data-key="${word.cells[0]}"]`);
        if (firstInput) firstInput.focus();
      });
      list.appendChild(item);
    });
}

function highlightWord(word) {
  document.querySelectorAll(".clue-group li").forEach(item => item.classList.toggle("active-clue", item.dataset.word === word.id));
  document.querySelectorAll(".crossword-cell").forEach(box => box.classList.remove("active-cell"));
  word.cells.forEach(key => {
    const input = document.querySelector(`[data-key="${key}"]`);
    if (input) input.parentElement.classList.add("active-cell");
  });
}

function highlightCellWords(key) {
  const cell = crosswordCells[key];
  if (!cell) return;
  const word = activeWord && cell.words.includes(activeWord.id)
    ? activeWord
    : crosswordWords.find(item => item.id === cell.words[0]);
  if (word) {
    activeWord = word;
    highlightWord(word);
  }
}

function moveToNextCell(key) {
  const cell = crosswordCells[key];
  if (!cell) return;
  const word = activeWord && cell.words.includes(activeWord.id)
    ? activeWord
    : crosswordWords.find(item => item.id === cell.words[0]);
  if (!word) return;
  const index = word.cells.indexOf(key);
  const nextKey = word.cells[index + 1];
  if (nextKey) {
    const nextInput = document.querySelector(`[data-key="${nextKey}"]`);
    if (nextInput) nextInput.focus();
  }
}

function handleGridKey(event, key) {
  const cell = crosswordCells[key];
  if (!cell) return;
  const word = activeWord && cell.words.includes(activeWord.id)
    ? activeWord
    : crosswordWords.find(item => item.id === cell.words[0]);
  if (!word) return;
  const index = word.cells.indexOf(key);
  if (event.key === "Backspace" && !event.target.value && index > 0) {
    event.preventDefault();
    const previous = document.querySelector(`[data-key="${word.cells[index - 1]}"]`);
    if (previous) { previous.focus(); previous.value = ""; }
  }
}

function checkCrossword() {
  let correctWords = 0;
  crosswordWords.forEach(word => {
    const typed = word.cells.map(key => document.querySelector(`[data-key="${key}"]`)?.value.toUpperCase() || "").join("");
    const isCorrect = typed === word.answer;
    if (isCorrect) correctWords++;
    const clue = document.querySelector(`[data-word="${word.id}"]`);
    if (clue) clue.classList.toggle("done-clue", isCorrect);
  });

  Object.keys(crosswordCells).forEach(key => {
    const input = document.querySelector(`[data-key="${key}"]`);
    if (!input) return;
    const cell = crosswordCells[key];
    const allWordsCorrect = cell.words.every(id => {
      const word = crosswordWords.find(item => item.id === id);
      return word.cells.map(cellKeyValue => document.querySelector(`[data-key="${cellKeyValue}"]`)?.value.toUpperCase() || "").join("") === word.answer;
    });
    input.parentElement.classList.toggle("correct", allWordsCorrect);
    input.parentElement.classList.toggle("incorrect", !allWordsCorrect && input.value !== "");
  });

  $("crosswordProgress").textContent = `${correctWords}/6 benar`;
  if (correctWords === crosswordWords.length) {
    $("crosswordFeedback").textContent = "Semua jawaban benar! Kamu hebat sekali! +60 poin 🎉";
    $("crosswordFeedback").className = "feedback good";
    if (!crosswordScored) { updateScore(60); crosswordScored = true; }
    $("finishBtn").disabled = false;
    toast("TTS selesai! Kamu juara budaya! 🏆");
  } else {
    $("crosswordFeedback").textContent = `${correctWords} dari 6 jawaban benar. Periksa kotak yang belum tepat, ya!`;
    $("crosswordFeedback").className = "feedback bad";
  }
}

function clearCrossword() {
  document.querySelectorAll(".crossword-cell input").forEach(input => {
    input.value = "";
    input.parentElement.classList.remove("correct", "incorrect");
  });
  document.querySelectorAll(".clue-group li").forEach(item => item.classList.remove("done-clue"));
  $("crosswordFeedback").textContent = "";
  $("crosswordFeedback").className = "feedback";
  $("crosswordProgress").textContent = "0/6 benar";
  $("finishBtn").disabled = true;
  crosswordScored = false;
}

$("checkCrossword").addEventListener("click", checkCrossword);
$("clearCrossword").addEventListener("click", clearCrossword);
$("finishBtn").addEventListener("click", () => {
  $("finalScore").textContent = totalScore;
  showScreen("resultScreen");
});
$("playAgain").addEventListener("click", () => {
  totalScore = 0;
  $("totalScore").textContent = "0";
  setupMatch();
  showScreen("matchScreen");
});




