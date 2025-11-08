// script.js — updated: top Help README modal + live time badge + all previous features
const chat = document.getElementById('chat');
const input = document.getElementById('input');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearBtn');
const exportBtn = document.getElementById('exportBtn');
const suggestionsBox = document.getElementById('suggestions');
const themeToggle = document.getElementById('themeToggle');
const app = document.getElementById('app');
const timeBadge = document.getElementById('timeBadge');

const openHelpTop = document.getElementById('openHelpTop');
const helpModal = document.getElementById('helpModal');
const helpBackdrop = document.getElementById('helpBackdrop');
const closeHelp = document.getElementById('closeHelp');
const printHelp = document.getElementById('printHelp');
const helpBody = document.getElementById('helpBody');

const STORAGE_KEY = 'logix_history_v10';

// --- Q&A ---
const QNA_PAIRS = [
  { q: "what day is today", a: () => `Today is ${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}.` },
  { q: "what time is it", a: () => `The current time is ${new Date().toLocaleTimeString()}.` },
  { q: "tell me a joke", a: () => "Why do programmers prefer dark mode? Because light attracts bugs! 😄" },
  { q: "what is coding", a: () => "Coding is the process of writing instructions for computers to perform specific tasks." },
  { q: "what is internet", a: () => "The Internet is a global network connecting millions of computers for sharing information." },
  { q: "what is html", a: () => "HTML (HyperText Markup Language) is the standard language for creating web pages." },
  { q: "what can you do", a: () => "I’m LOGIX — I can answer questions, tell jokes, solve basic math, and chat with you!" },
  { q: "what is ai", a: () => "AI (Artificial Intelligence) means making computers think and learn like humans." },
  { q: "who is your creator", a: () => "My creators are Jagdish Sejpal & Vaibhav Chauhan — they built me using HTML, CSS, and JavaScript!" },
  { q: "creator's age", a: () => "As of 2025, Jagdish is 17 and Vaibhav is 19 years old." },
  { q: "hobby of jagdish", a: () => "Jagdish enjoys programming and designing!" },
  { q: "hobby of vaibhav", a: () => "Vaibhav enjoys gaming!" }
];

// --- Greetings & small-talk data ---
const GREETINGS = [
  "👋 Hello! I’m LOGIX — your friendly chatbot. Ask me anything!",
  "Hey there! I’m LOGIX, ready to answer your questions!",
  "Hi! LOGIX here. What would you like to know today?",
  "Greetings! I’m LOGIX, created by Jagdish & Vaibhav. Let’s chat!"
];

const SMALLTALK = {
  helloReplies: ["Hi!", "Hello!", "Hey! 👋", "Hi there!"],
  howAreReplies: ["I'm doing great — ready to help!", "I’m fine, thanks! How can I assist you?", "All good here — ask me anything!"],
  sorryReplies: ["No worries — all good!", "It's okay — don't worry about it.", "No problem at all!"],
  thanksReplies: ["You're welcome!", "Anytime! 😊", "Glad to help!"],
  byeReplies: ["Goodbye — see you later!", "Bye! Take care!", "See you soon!"],
  smallTalkMisc: ["Nice to meet you!", "What's up? I'm here to help."]
};

// Suggestions: Help first, then Qs
const SUGGESTIONS = ["Help"].concat(QNA_PAIRS.map(p => p.q.charAt(0).toUpperCase() + p.q.slice(1) + "?"));

// --- State & theme ---
let state = {
  history: JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'),
  theme: localStorage.getItem('logix_theme') || 'dark'
};
app.dataset.theme = state.theme;
if (themeToggle) themeToggle.textContent = state.theme === 'dark' ? 'Light' : 'Dark';

// theme toggle handler
if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const newTheme = app.dataset.theme === 'dark' ? 'light' : 'dark';
    app.dataset.theme = newTheme;
    themeToggle.textContent = newTheme === 'dark' ? 'Light' : 'Dark';
    localStorage.setItem('logix_theme', newTheme);
  });
}

// --- Utility functions ---
function normalize(s) { return (s || '').toLowerCase().replace(/[^\w\s]/g, '').trim(); }
function saveHistory() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history)); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// render / append
function renderMessage({ role, text, ts }) {
  const row = document.createElement('div');
  row.className = 'row';
  const bubble = document.createElement('div');
  bubble.className = 'msg ' + (role === 'user' ? 'user' : 'bot');
  bubble.innerHTML = text.replace(/\n/g, '<br>');
  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.textContent = (role === 'user' ? 'You • ' : 'LOGIX • ') + new Date(ts).toLocaleTimeString();
  const wrapper = document.createElement('div');
  wrapper.appendChild(bubble);
  wrapper.appendChild(meta);
  row.appendChild(wrapper);
  row.style.justifyContent = role === 'user' ? 'flex-end' : 'flex-start';
  chat.appendChild(row);
  chat.scrollTop = chat.scrollHeight;
}

function appendMessage(role, text) {
  const msg = { role, text, ts: Date.now() };
  state.history.push(msg);
  renderMessage(msg);
  saveHistory();
}

// --- Math evaluator (safe) ---
function tokenize(expr) {
  const tokens = [];
  const re = /\s*([()+\-*/]|\d+(\.\d+)?)/g;
  let m;
  while ((m = re.exec(expr)) !== null) tokens.push(m[1]);
  return tokens;
}
function toRPN(tokens) {
  const output = [], ops = [], prec = { '+': 1, '-': 1, '*': 2, '/': 2 };
  for (const t of tokens) {
    if (!isNaN(t)) output.push(t);
    else if ('+-*/'.includes(t)) {
      while (ops.length && '()+-*/'.includes(ops[ops.length - 1])) {
        const top = ops[ops.length - 1];
        if (top === '(') break;
        if (prec[top] >= prec[t]) output.push(ops.pop()); else break;
      }
      ops.push(t);
    } else if (t === '(') ops.push(t);
    else if (t === ')') {
      while (ops.length && ops[ops.length - 1] !== '(') output.push(ops.pop());
      if (ops.length && ops[ops.length - 1] === '(') ops.pop(); else throw new Error('Mismatched parentheses');
    } else throw new Error('Invalid token: ' + t);
  }
  while (ops.length) {
    const op = ops.pop();
    if (op === '(' || op === ')') throw new Error('Mismatched parentheses');
    output.push(op);
  }
  return output;
}
function evalRPN(rpn) {
  const st = [];
  for (const t of rpn) {
    if (!isNaN(t)) st.push(parseFloat(t));
    else {
      const b = st.pop(), a = st.pop();
      if (t === '+') st.push(a + b);
      else if (t === '-') st.push(a - b);
      else if (t === '*') st.push(a * b);
      else if (t === '/') {
        if (b === 0) throw new Error('Division by zero');
        st.push(a / b);
      } else throw new Error('Unknown operator ' + t);
    }
  }
  if (st.length !== 1) throw new Error('Invalid expression');
  return st[0];
}
function evaluateExpression(expr) {
  if (!/^[0-9+\-*/().\s]+$/.test(expr)) throw new Error('Expression contains invalid characters');
  const tokens = tokenize(expr);
  if (tokens.length === 0) throw new Error('Empty expression');
  const rpn = toRPN(tokens);
  return evalRPN(rpn);
}
function wordsToExpression(s) {
  let m;
  m = s.match(/add\s+(-?\d+(\.\d+)?)\s+(?:and|to)\s+(-?\d+(\.\d+)?)/i); if (m) return `${m[1]} + ${m[3]}`;
  m = s.match(/(-?\d+(\.\d+)?)\s+plus\s+(-?\d+(\.\d+)?)/i); if (m) return `${m[1]} + ${m[3]}`;
  m = s.match(/subtract\s+(-?\d+(\.\d+)?)\s+from\s+(-?\d+(\.\d+)?)/i); if (m) return `${m[3]} - ${m[1]}`;
  m = s.match(/(-?\d+(\.\d+)?)\s+minus\s+(-?\d+(\.\d+)?)/i); if (m) return `${m[1]} - ${m[3]}`;
  m = s.match(/multiply\s+(-?\d+(\.\d+)?)\s+(?:by|and)\s+(-?\d+(\.\d+)?)/i); if (m) return `${m[1]} * ${m[3]}`;
  m = s.match(/(-?\d+(\.\d+)?)\s+times\s+(-?\d+(\.\d+)?)/i); if (m) return `${m[1]} * ${m[3]}`;
  m = s.match(/divide\s+(-?\d+(\.\d+)?)\s+by\s+(-?\d+(\.\d+)?)/i); if (m) return `${m[1]} / ${m[3]}`;
  return null;
}
function tryMath(userText) {
  const s = userText.trim();
  const wordsExpr = wordsToExpression(s);
  if (wordsExpr) {
    try {
      const res = evaluateExpression(wordsExpr);
      const pretty = (Math.abs(res - Math.round(res)) < 1e-9) ? String(Math.round(res)) : String(Number(res.toFixed(8)));
      return `Result: ${pretty}`;
    } catch (err) { return `Math error: ${err.message}`; }
  }
  const symbolExpr = s.replace(/×/g, '*').replace(/x/g, '*').replace(/[^0-9+\-*/().\s]/g, (ch) => ch);
  const cleaned = symbolExpr.replace(/^(what is|calculate|compute|solve)\s*/i, '');
  if (/[+\-*/]/.test(cleaned)) {
    try {
      const sanitized = cleaned.replace(/[^0-9+\-*/().\s]/g, '');
      const res = evaluateExpression(sanitized);
      const pretty = (Math.abs(res - Math.round(res)) < 1e-9) ? String(Math.round(res)) : String(Number(res.toFixed(8)));
      return `Result: ${pretty}`;
    } catch (err) { return `Math error: ${err.message}`; }
  }
  return null;
}

// --- time-of-day helper ---
function timeOfDay() {
  const hr = new Date().getHours();
  if (hr >= 5 && hr < 12) return 'morning';
  if (hr >= 12 && hr < 17) return 'afternoon';
  if (hr >= 17 && hr < 21) return 'evening';
  return 'night';
}

// --- Small-talk detection & replies (expanded & time-aware) ---
function smallTalkReply(userText) {
  const n = normalize(userText);

  // explicit good morning / afternoon / evening / night
  if (/\b(good morning|morning)\b/.test(n)) return `Good ${timeOfDay()}! How can I help you today?`;
  if (/\b(good afternoon|afternoon)\b/.test(n)) return `Good ${timeOfDay()} — what can I do for you?`;
  if (/\b(good evening|evening)\b/.test(n)) return `Good ${timeOfDay()}! Hope your day was great — how can I help?`;
  if (/\b(good night|night)\b/.test(n)) return `Good night! Sleep well — ask me when you wake up.`;

  // greetings
  if (/\b(hi|hello|hey|hiya|yo|sup|what's up|whats up)\b/.test(n)) {
    const r = SMALLTALK.helloReplies[Math.floor(Math.random() * SMALLTALK.helloReplies.length)];
    return `${r} I'm LOGIX — how can I help you?`;
  }

  // how are you (localized)
  if (/\bhow are you\b/.test(n) || /\bhow r you\b/.test(n) || /\bhow are u\b/.test(n)) {
    const tod = timeOfDay();
    const base = SMALLTALK.howAreReplies[Math.floor(Math.random() * SMALLTALK.howAreReplies.length)];
    return `${base} (Good ${tod}!)`;
  }

  // thanks
  if (/\b(thank|thanks|thank you)\b/.test(n)) {
    return SMALLTALK.thanksReplies[Math.floor(Math.random() * SMALLTALK.thanksReplies.length)];
  }

  // sorry
  if (/\b(sorry|sry)\b/.test(n)) {
    return SMALLTALK.sorryReplies[Math.floor(Math.random() * SMALLTALK.sorryReplies.length)];
  }

  // bye / see you
  if (/\b(bye|goodbye|see you|see ya)\b/.test(n)) {
    return SMALLTALK.byeReplies[Math.floor(Math.random() * SMALLTALK.byeReplies.length)];
  }

  // nice to meet you / pleasure
  if (/\b(nice to meet you|nice meeting you|pleasure)\b/.test(n)) {
    return SMALLTALK.smallTalkMisc[Math.floor(Math.random() * SMALLTALK.smallTalkMisc.length)];
  }

  return null;
}

// --- Help response (time-of-day specific examples) ---
function showHelpResponse() {
  const tod = timeOfDay();
  const examples = {
    morning: [
      '"What time is it?"',
      '"What day is today?"',
      '"Tell me a joke"'
    ],
    afternoon: [
      '"What can you do?"',
      '"Tell me a joke"',
      '"What is HTML?"'
    ],
    evening: [
      '"What is AI?"',
      '"Tell me a joke"',
      '"Add 12 and 30"'
    ],
    night: [
      '"Good night"',
      '"Tell me a joke"',
      '"What time is it?"'
    ]
  };
  const ex = examples[tod] || examples.afternoon;
  return `Good ${tod}! I’m LOGIX and I can:
• Answer predefined FAQs (click suggestions),
• Do basic math (e.g. 2+3, multiply 4 by 5, divide 10 by 2),
• Tell jokes and small talk.

Try these examples for ${tod}:
• ${ex[0]}
• ${ex[1]}
• ${ex[2]}`;
}

// --- Find answer: small-talk first, then math, then Q&A, then fallback ---
function findAnswer(input) {
  const st = smallTalkReply(input);
  if (st !== null) return st;

  const mathAns = tryMath(input);
  if (mathAns !== null) return mathAns;

  const normalized = normalize(input);
  for (const pair of QNA_PAIRS) {
    if (normalized === normalize(pair.q)) return typeof pair.a === 'function' ? pair.a() : pair.a;
  }

  return "Sorry, I don't know the answer to that yet. Try 'Help' for examples.";
}

// --- Typing animation & send handler ---
async function typeOutBotResponse(text) {
  const placeholder = { role: 'bot', text: '', ts: Date.now() };
  state.history.push(placeholder);
  saveHistory();
  renderMessage(placeholder);
  const bubbles = chat.querySelectorAll('.msg');
  const lastBubble = bubbles[bubbles.length - 1];
  let displayed = '';
  for (let i = 0; i < text.length; i++) {
    displayed += text[i];
    lastBubble.innerHTML = displayed + '<span class="muted">▌</span>';
    chat.scrollTop = chat.scrollHeight;
    await sleep(12 + Math.random() * 22);
  }
  lastBubble.innerHTML = text;
  state.history[state.history.length - 1].text = text;
  saveHistory();
}

async function handleSend() {
  const raw = input.value.trim();
  if (!raw) return;
  appendMessage('user', raw);
  input.value = '';

  // Random "thinking" delay 2-7s
  const delay = 2000 + Math.random() * 5000;
  appendMessage('bot', "LOGIX is thinking...");
  await sleep(delay);

  // remove thinking bubble
  if (chat.lastChild) chat.lastChild.remove();
  if (state.history.length) state.history.pop();

  // "help" exact match: show help text via chat
  if (/^\s*help\s*$/i.test(raw)) {
    const helpText = showHelpResponse();
    await typeOutBotResponse(helpText);
    return;
  }

  const answer = findAnswer(raw);
  await typeOutBotResponse(answer);
}

// --- Events ---
sendBtn.addEventListener('click', handleSend);
input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } });

clearBtn.addEventListener('click', () => {
  if (confirm('Clear chat history?')) {
    state.history = [];
    saveHistory();
    chat.innerHTML = '';
    showGreeting();
  }
});

exportBtn.addEventListener('click', () => {
  const data = JSON.stringify(state.history, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'logix_chat_history.json';
  a.click();
  URL.revokeObjectURL(a.href);
});

// --- Suggestions rendering (Help first) ---
function renderSuggestions() {
  suggestionsBox.innerHTML = '';
  SUGGESTIONS.forEach(item => {
    const el = document.createElement('div');
    el.className = 'suggestion';
    el.textContent = item;
    el.addEventListener('click', () => {
      if (item.toLowerCase() === 'help') {
        appendMessage('user', 'Help');
        (async () => {
          const delay = 2000 + Math.random() * 5000;
          appendMessage('bot', "LOGIX is thinking...");
          await sleep(delay);
          if (chat.lastChild) chat.lastChild.remove();
          if (state.history.length) state.history.pop();
          await typeOutBotResponse(showHelpResponse());
        })();
      } else {
        input.value = item;
        handleSend();
      }
    });
    suggestionsBox.appendChild(el);
  });
}

// --- Greeting ---
function showGreeting() {
  const greeting = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
  appendMessage('bot', greeting);
}

// --- Live time badge update (updates every 30s) ---
function updateTimeBadge() {
  if (!timeBadge) return;
  const now = new Date();
  const hh = now.getHours().toString().padStart(2, '0');
  const mm = now.getMinutes().toString().padStart(2, '0');
  timeBadge.textContent = `${hh}:${mm}`;
}
updateTimeBadge();
setInterval(updateTimeBadge, 30 * 1000); // update every 30 seconds

// --- HELP modal content builder ---
function buildHelpContent() {
  // build README-like content with sections
  const examples = QNA_PAIRS.map(p => {
    const q = p.q.charAt(0).toUpperCase() + p.q.slice(1) + '?';
    // evaluate answer example if function
    let a;
    try { a = typeof p.a === 'function' ? p.a() : p.a; } catch { a = '(example answer)'; }
    return { q, a };
  });

  const mathExamples = [
    { q: '2 + 3', a: 'Result: 5' },
    { q: 'multiply 4 by 6', a: 'Result: 24' },
    { q: 'divide 10 by 4', a: 'Result: 2.5' },
    { q: '5*(2+1)', a: 'Result: 15' }
  ];

  // HTML
  const html = [];

  html.push(`<div class="help-section"><h3>Quick Start</h3>
  <p>LOGIX is a local, preprogrammed chatbot. Use the input area to type questions or click the suggested prompts below the input. LOGIX supports small-talk, FAQs, and basic math (add / subtract / multiply / divide).</p>
  </div>`);

  html.push(`<div class="help-section"><h3>Time-of-day Help</h3>
  <p>The Help examples are time-aware. If you open the Help in the morning you'll see morning examples (e.g. "What time is it?").</p>
  </div>`);

  html.push(`<div class="help-section"><h3>Preprogrammed Prompts & Example Answers</h3>
  <ul>${examples.map(e => `<li><strong>${e.q}</strong><div style="margin-top:6px" class="help-code">${escapeHtml(e.a)}</div></li>`).join('')}</ul>
  </div>`);

  html.push(`<div class="help-section"><h3>Math Examples</h3>
  <ul>${mathExamples.map(m => `<li><strong>${m.q}</strong> → <span class="help-code">${m.a}</span></li>`).join('')}</ul>
  <p>You can use symbols (<code>2+3</code>) or words (<code>add 2 and 3</code> / <code>divide 10 by 2</code>).</p>
  </div>`);

  html.push(`<div class="help-section"><h3>Small Talk Examples</h3>
  <ul>
    <li><strong>Hi</strong> → LOGIX replies with a friendly greeting.</li>
    <li><strong>How are you?</strong> → LOGIX responds (time-of-day aware).</li>
    <li><strong>Good morning</strong> / <strong>Good night</strong> → LOGIX returns a suitable reply.</li>
    <li><strong>Thanks</strong> / <strong>Sorry</strong> → polite replies.</li>
  </ul>
  </div>`);

  html.push(`<div class="help-section"><h3>Tips</h3>
  <ul>
    <li>Click a suggestion to send it immediately.</li>
    <li>Use parentheses for math: <code>(2+3)*4</code>.</li>
    <li>Clear chat with the <em>Clear</em> button; export with <em>Export</em>.</li>
    <li>Switch Light/Dark with the theme button.</li>
  </ul>
  </div>`);

  html.push(`<div class="help-section"><h3>Developer Notes</h3>
  <ul>
    <li>All Q&A live in <code>script.js</code> inside the <code>QNA_PAIRS</code> array — edit to add/remove prompts.</li>
    <li>Math is evaluated safely (no <code>eval()</code> on arbitrary strings).</li>
  </ul>
  </div>`);

  helpBody.innerHTML = html.join('');
}

function escapeHtml(text) {
  if (text === undefined || text === null) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// --- HELP modal handlers ---
function openHelp() {
  buildHelpContent();
  helpModal.classList.add('open');
  helpModal.setAttribute('aria-hidden', 'false');
}
function closeHelpModal() {
  helpModal.classList.remove('open');
  helpModal.setAttribute('aria-hidden', 'true');
}
if (openHelpTop) openHelpTop.addEventListener('click', openHelp);
if (helpBackdrop) helpBackdrop.addEventListener('click', closeHelpModal);
if (closeHelp) closeHelp.addEventListener('click', closeHelpModal);
if (printHelp) printHelp.addEventListener('click', () => { window.print(); });

// keyboard: Esc closes help
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (helpModal.classList.contains('open')) closeHelpModal();
  }
});

// --- Find answer: small-talk first, then math, then Q&A, then fallback ---
function findAnswer(input) {
  const st = smallTalkReply(input);
  if (st !== null) return st;

  const mathAns = tryMath(input);
  if (mathAns !== null) return mathAns;

  const normalized = normalize(input);
  for (const pair of QNA_PAIRS) {
    if (normalized === normalize(pair.q)) return typeof pair.a === 'function' ? pair.a() : pair.a;
  }

  return "Sorry, I don't know the answer to that yet. Click the top Help button to see examples.";
}

// (remaining functions unchanged): smallTalkReply, tryMath, tokenize, toRPN, evalRPN, wordsToExpression, showHelpResponse, typeOutBotResponse, handleSend, renderSuggestions, showGreeting, updateTimeBadge, init

// For brevity: attach previously defined helper & handlers unchanged below
// (these are the same functions already defined above in prior versions)
// We need to ensure smallTalkReply, tryMath, tokenize, etc. exist — they are defined earlier in this file.
// Continue with events, suggestions, and initialization:

// --- Suggestions rendering (Help first) ---
function renderSuggestions() {
  suggestionsBox.innerHTML = '';
  SUGGESTIONS.forEach(item => {
    const el = document.createElement('div');
    el.className = 'suggestion';
    el.textContent = item;
    el.addEventListener('click', () => {
      if (item.toLowerCase() === 'help') {
        // open top-level help modal instead of typing into prompt
        openHelp();
      } else {
        input.value = item;
        handleSend();
      }
    });
    suggestionsBox.appendChild(el);
  });
}

// --- Init & remaining hookups (use earlier functions for typing & math) ---
function showGreeting() { appendMessage('bot', GREETINGS[Math.floor(Math.random() * GREETINGS.length)]); }

// live time badge
function updateTimeBadge() {
  if (!timeBadge) return;
  const now = new Date();
  const hh = now.getHours().toString().padStart(2, '0');
  const mm = now.getMinutes().toString().padStart(2, '0');
  timeBadge.textContent = `${hh}:${mm}`;
}
updateTimeBadge();
setInterval(updateTimeBadge, 30 * 1000);

// events: send / input / clear / export
sendBtn.addEventListener('click', handleSend);
input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } });

clearBtn.addEventListener('click', () => {
  if (confirm('Clear chat history?')) {
    state.history = [];
    saveHistory();
    chat.innerHTML = '';
    showGreeting();
  }
});

exportBtn.addEventListener('click', () => {
  const data = JSON.stringify(state.history, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'logix_chat_history.json';
  a.click();
  URL.revokeObjectURL(a.href);
});

// init
(function init() {
  if (state.history.length === 0) showGreeting();
  else state.history.forEach(renderMessage);
  renderSuggestions();
  updateTimeBadge();
})();
