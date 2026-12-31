// KBC-style quiz game. Voice uses the browser's built-in speech synthesis.
const questions = [
  { category: "कम्प्युटर ज्ञान", question: "कम्प्युटरको मस्तिष्क भनेर कुन भागलाई चिनिन्छ?", options: ["मोनिटर", "सीपीयू", "किबोर्ड", "माउस"], answer: 1, explain: "सीपीयूले निर्देशनहरू प्रशोधन गर्छ र कम्प्युटरका कामहरू नियन्त्रण गर्छ।" },
  { category: "जाभास्क्रिप्ट", question: "JavaScript मा variable घोषणा गर्न तलका मध्ये कुन keyword प्रयोग गर्न सकिन्छ?", options: ["var", "int", "string", "define"], answer: 0, explain: "var JavaScript मा variable घोषणा गर्ने keyword हो। let र const पनि प्रयोग हुन्छन्।" },
  { category: "वेब विकास", question: "HTML को पूरा रूप के हो?", options: ["High Text Machine Language", "Hyper Text Markup Language", "Home Tool Markup Language", "Hyper Transfer Main Language"], answer: 1, explain: "HTML को पूरा रूप Hyper Text Markup Language हो।" },
  { category: "CSS", question: "वेबपेजको background color परिवर्तन गर्न कुन CSS property प्रयोग हुन्छ?", options: ["font-color", "text-style", "background-color", "border-color"], answer: 2, explain: "background-color property ले background को रङ सेट गर्छ।" },
  { category: "प्रोग्रामिङ", question: "JavaScript मा condition अनुसार निर्णय लिन कुन statement प्रयोग हुन्छ?", options: ["if...else", "print", "input", "style"], answer: 0, explain: "if...else ले condition अनुसार फरक code चलाउँछ।" },
  { category: "नेटवर्क", question: "LAN को पूरा रूप के हो?", options: ["Large Access Network", "Local Area Network", "Long Active Number", "Linked Application Network"], answer: 1, explain: "LAN को अर्थ Local Area Network हो।" },
  { category: "जाभास्क्रिप्ट", question: "JavaScript array को अन्त्यमा नयाँ item थप्न कुन method प्रयोग हुन्छ?", options: ["pop()", "shift()", "push()", "slice()"], answer: 2, explain: "push() method ले array को अन्त्यमा item थप्छ।" },
  { category: "HTML", question: "HTML मा hyperlink बनाउन कुन tag प्रयोग गरिन्छ?", options: ["<link>", "<a>", "<href>", "<url>"], answer: 1, explain: "a tag ले href attribute प्रयोग गरेर hyperlink बनाउँछ।" },
  { category: "डेटाबेस", question: "SQL मा database बाट data प्राप्त गर्न कुन command प्रयोग गरिन्छ?", options: ["DELETE", "UPDATE", "INSERT", "SELECT"], answer: 3, explain: "SELECT command ले database बाट data प्राप्त गर्छ।" },
  { category: "कम्प्युटर सुरक्षा", question: "Phishing भनेको के हो?", options: ["प्रोग्रामिङ भाषा", "नक्कली सन्देश वा वेबसाइटबाट व्यक्तिगत जानकारी चोर्ने प्रयास", "कम्प्युटर मनिटर", "डेटाबेस प्रणाली"], answer: 1, explain: "Phishing नक्कली सन्देश वा वेबसाइट प्रयोग गरेर व्यक्तिगत जानकारी चोर्ने प्रयास हो।" }
];

const prizes = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 500000, 1000000, 10000000];
let lang = "ne";
let picked = null;
let lastWin = false;
const T = () => LANGS[lang];
const t = (key, v = {}) => T()[key].replace(/\{(\w)\}/g, (m, k) => v[k]);
const getQuestion = i => {
  if (lang === "ne") return questions[i];
  const [category, question, options, explain] = T().questions[i];
  return { category, question, options, explain, answer: questions[i].answer };
};
const nepaliDigits = value => String(value).replace(/\d/g, d => "०१२३४५६७८९"[Number(d)]);
const num = value => lang === "ne" ? nepaliDigits(value) : String(value);
const formatPrize = value => T().currency + num(value.toLocaleString("en-IN"));
let currentQuestion = 0;
let wonAmount = 0;
let answered = false;
let soundOn = true;

const $ = id => document.getElementById(id);
const startScreen = $("startScreen");
const gameScreen = $("gameScreen");
const resultScreen = $("resultScreen");

function speak(text) {
  if (!soundOn || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = T().code;
  utterance.rate = 0.88;
  utterance.pitch = 1;
  const voices = window.speechSynthesis.getVoices();
  // Prefer natural/neural voices; Nepali falls back to a Hindi voice.
  const find = p => {
    const list = voices.filter(v => v.lang.toLowerCase().startsWith(p));
    return list.find(v => /natural|neural|online|google/i.test(v.name)) || list[0];
  };
  const voice = T().voice.map(find).find(Boolean);
  if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
  window.speechSynthesis.speak(utterance);
}

function renderLadder() {
  $("prizeLadder").innerHTML = "";
  prizes.slice().reverse().forEach((prize, reverseIndex) => {
    const questionIndex = prizes.length - 1 - reverseIndex;
    const li = document.createElement("li");
    li.textContent = `${num(questionIndex + 1)}. ${formatPrize(prize)}`;
    li.dataset.index = questionIndex;
    $("prizeLadder").appendChild(li);
  });
}

function updateLadder() {
  document.querySelectorAll(".prize-ladder li").forEach(li => {
    const index = Number(li.dataset.index);
    li.classList.toggle("active", index === currentQuestion);
    li.classList.toggle("passed", index < currentQuestion && wonAmount >= prizes[index]);
  });
}

function startGame() {
  currentQuestion = 0;
  wonAmount = 0;
  answered = false;
  startScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  renderLadder();
  showQuestion();
  speak(t("sStart"));
}

function showQuestion() {
  answered = false;
  picked = null;
  const q = getQuestion(currentQuestion);
  $("questionNumber").textContent = `${num(currentQuestion + 1)} / ${num(questions.length)}`;
  $("currentPrize").textContent = formatPrize(wonAmount);
  $("category").textContent = q.category;
  $("questionText").textContent = q.question;
  $("feedback").className = "feedback hidden";
  $("feedback").textContent = "";
  $("nextButton").classList.add("hidden");
  $("optionsContainer").innerHTML = "";
  q.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-btn";
    const letter = document.createElement("span");
    letter.className = "answer-letter";
    letter.textContent = "ABCD"[index];
    const text = document.createElement("span");
    text.textContent = option;
    button.append(letter, text);
    button.addEventListener("click", () => checkAnswer(index));
    $("optionsContainer").appendChild(button);
  });
  updateLadder();
}

function paintAnswer() {
  const q = getQuestion(currentQuestion);
  const buttons = [...$("optionsContainer").querySelectorAll(".answer-btn")];
  buttons.forEach(button => button.disabled = true);
  if (picked === q.answer) {
    buttons[picked].classList.add("correct");
    $("currentPrize").textContent = formatPrize(wonAmount);
    $("feedback").textContent = t("right", { e: q.explain, p: formatPrize(wonAmount) });
    $("feedback").className = "feedback success";
    updateLadder();
    $("nextButton").textContent = t(currentQuestion === questions.length - 1 ? "seeFinal" : "next");
    $("nextButton").classList.remove("hidden");
  } else {
    buttons[picked].classList.add("incorrect");
    buttons[q.answer].classList.add("correct");
    $("feedback").textContent = t("wrong", { a: q.options[q.answer], e: q.explain });
    $("feedback").className = "feedback failure";
  }
}

function checkAnswer(selectedIndex) {
  if (answered) return;
  answered = true;
  picked = selectedIndex;
  const correct = selectedIndex === questions[currentQuestion].answer;
  if (correct) wonAmount = prizes[currentQuestion];
  paintAnswer();
  if (correct) {
    speak(t("sRight", { n: num(wonAmount.toLocaleString("en-IN")) }));
  } else {
    speak(t("sWrong", { p: formatPrize(wonAmount) }));
    window.setTimeout(() => showResult(false), 3600);
  }
}

function nextQuestion() {
  if (!answered) return;
  if (currentQuestion === questions.length - 1) {
    showResult(true);
    return;
  }
  currentQuestion++;
  showQuestion();
  speak(t("sNext", { n: num(currentQuestion + 1) }));
}

function showResult(wonCrore, silent) {
  lastWin = wonCrore;
  gameScreen.classList.add("hidden");
  resultScreen.classList.remove("hidden");
  if (wonCrore) {
    $("resultTitle").textContent = t("winTitle");
    $("resultMessage").textContent = t("winMsg");
    wonAmount = 10000000;
    if (!silent) speak(t("sWin"));
  } else {
    $("resultTitle").textContent = t("loseTitle");
    $("resultMessage").textContent = t("loseMsg");
  }
  $("wonAmount").textContent = formatPrize(wonAmount);
}

function restartGame() {
  window.speechSynthesis?.cancel();
  resultScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
  speak(t("sAgain"));
}

$("startButton").addEventListener("click", startGame);
$("nextButton").addEventListener("click", nextQuestion);
$("restartButton").addEventListener("click", restartGame);
$("soundToggle").addEventListener("click", () => {
  soundOn = !soundOn;
  $("soundToggle").textContent = t(soundOn ? "on" : "off");
  $("soundToggle").setAttribute("aria-pressed", String(soundOn));
  if (!soundOn) window.speechSynthesis?.cancel();
  else speak(t("sOn"));
});

// Load available browser voices. Nepali voice availability depends on the device/browser.
if ("speechSynthesis" in window) window.speechSynthesis.onvoiceschanged = () => {};

// Language switcher: redraws the current screen without restarting the game.
function setText(selector, value) { document.querySelector(selector).textContent = value; }

function applyLanguage() {
  const L = T();
  document.documentElement.lang = lang;
  document.title = L.title;
  const map = {
    ".topbar h1": "h1", "#startScreen .eyebrow": "welcome", ".start-screen h2 span": "crorepati", ".intro": "intro",
    ".start-facts div:nth-child(1) strong": "ten", ".start-facts div:nth-child(1) small": "qs",
    ".start-facts div:nth-child(2) strong": "crore", ".start-facts div:nth-child(2) small": "final",
    ".start-facts div:nth-child(3) strong": "langName", ".start-facts div:nth-child(3) small": "voiceFact",
    "#startButton": "start", ".voice-note": "note", ".game-topline .eyebrow": "qs", ".current-prize small": "current",
    ".ladder-panel h3": "ladder", ".bottom-hint": "hint", "#resultScreen .eyebrow": "over", ".won-card small": "wonLabel",
    "#restartButton": "again", "footer": "footer"
  };
  Object.entries(map).forEach(([selector, key]) => setText(selector, L[key]));
  document.querySelector(".start-screen h2").firstChild.textContent = L.ask;
  $("soundToggle").textContent = t(soundOn ? "on" : "off");
  if (!gameScreen.classList.contains("hidden")) {
    const wasPicked = picked;
    renderLadder();
    showQuestion();
    if (wasPicked !== null) { picked = wasPicked; answered = true; paintAnswer(); }
  } else if (!resultScreen.classList.contains("hidden")) {
    showResult(lastWin, true);
  }
}

$("languageSelect").addEventListener("change", event => {
  window.speechSynthesis?.cancel();
  lang = event.target.value;
  applyLanguage();
});
