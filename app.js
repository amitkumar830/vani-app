
// VANI - Personal AI Assistant

const statusEl = document.getElementById('status');
const replyEl = document.getElementById('reply');
const heardEl = document.getElementById('heard');
const messageEl = document.getElementById('message');
const mic = document.getElementById('mic');

function localAnswer(text) {
  const t = text.toLowerCase().trim();

  if (/hi|hello|hey|namaste|नमस्ते/i.test(t)) {
    return 'Namaste! Main VANI hoon. Aapki kya madad kar sakti hoon?';
  }

  if (t.includes('your name') || t.includes('naam')) {
    return 'Mera naam VANI hai. Main aapki personal AI assistant hoon.';
  }

  if (t.includes('help') || t.includes('madad')) {
    return 'Zaroor! Aap mujhse Hindi ya English mein sawaal pooch sakte hain.';
  }

  return 'Internet AI abhi connect nahi hai. Main abhi preview mode mein hoon.';
}

async function getReply(text) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: text })
  });

  if (!response.ok) throw new Error('AI service unavailable');

  const data = await response.json();

  if (typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new Error('Empty reply');
  }

  return data.reply;
}

async function submitText(text) {
  if (!text || !text.trim()) return;

  heardEl.textContent = text;
  heardEl.classList.remove('hidden');

  statusEl.textContent = 'VANI is thinking...';
  replyEl.textContent = '...';

  try {
    replyEl.textContent = await getReply(text);
    statusEl.textContent = 'Online AI connected.';
  } catch (error) {
    replyEl.textContent = localAnswer(text);
    statusEl.textContent = 'Offline preview - online AI is not configured.';
  }

  messageEl.value = '';
}

// Select a Hindi or English voice, preferring feminine-sounding voices.
function chooseVoice(language) {
  const voices = speechSynthesis.getVoices();

  if (!voices.length) return null;

  if (language === 'hi-IN') {
    const femaleHindi = voices.find(v =>
      /^hi/i.test(v.lang) &&
      /(lekha|aditi|heera|kalpana|female)/i.test(v.name)
    );

    if (femaleHindi) return femaleHindi;

    return voices.find(v => /^hi/i.test(v.lang)) || null;
  }

  const femaleEnglish = voices.find(v =>
    /^en/i.test(v.lang) &&
    /(samantha|karen|veena|female)/i.test(v.name)
  );

  return femaleEnglish ||
    voices.find(v => /en-IN/i.test(v.lang)) ||
    voices.find(v => /^en/i.test(v.lang)) ||
    null;
}

// Speak VANI's reply
function speak() {
  if (!('speechSynthesis' in window)) {
    statusEl.textContent = 'Speech is not supported in this browser.';
    return;
  }

  const text = replyEl.textContent.trim();

  if (!text || text === '...') {
    statusEl.textContent = 'VANI has no reply yet.';
    return;
  }

  speechSynthesis.cancel();

  const language = /[\u0900-\u097F]/.test(text)
    ? 'hi-IN'
    : 'en-IN';

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.lang = language;
  utterance.rate = 0.94;
  utterance.pitch = 1.08;

  const voice = chooseVoice(language);

  if (voice) utterance.voice = voice;

  speechSynthesis.speak(utterance);
}

// Send button
document.getElementById('send').addEventListener('click', () => {
  submitText(messageEl.value);
});

// Enter key
messageEl.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    submitText(messageEl.value);
  }
});

// Speak reply button
document.getElementById('speak').addEventListener('click', speak);

// Microphone / voice input
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

mic.addEventListener('click', () => {
  if (!SpeechRecognition) {
    statusEl.textContent =
      'Voice input may not be supported. Please type your message.';
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = 'hi-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  document.body.classList.add('listening');
  statusEl.textContent = 'Listening...';

  recognition.onresult = event => {
    submitText(event.results[0][0].transcript);
  };

  recognition.onerror = () => {
    statusEl.textContent = 'Could not hear that. Please try again.';
  };

  recognition.onend = () => {
    document.body.classList.remove('listening');

    if (statusEl.textContent === 'Listening...') {
      statusEl.textContent = 'Tap the microphone and talk to me.';
    }
  };

  recognition.start();
});

// Register service worker
if ('serviceWorker' in navigator &&
    location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Load available device voices
if ('speechSynthesis' in window) {
  speechSynthesis.getVoices();
}
