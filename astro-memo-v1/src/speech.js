/**
 * Real dictionary MP3 pronunciation (Youdao dictvoice US/UK) with Web Speech API fallback.
 */

let cachedVoice = null;
let activeAudio = null;

function pickEnglishVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  if (cachedVoice && voices.includes(cachedVoice)) return cachedVoice;

  cachedVoice =
    voices.find((v) => v.lang === 'en-US' && /natural|google|aria|zira|david/i.test(v.name)) ||
    voices.find((v) => v.lang.startsWith('en-US')) ||
    voices.find((v) => v.lang.startsWith('en')) ||
    voices[0];
  return cachedVoice;
}

export function speakViaTTS(text) {
  if (!('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickEnglishVoice();
    if (voice) utter.voice = voice;
    utter.lang = 'en-US';
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

/**
 * Play US (type=2) or UK (type=1) audio via Youdao dictvoice, falling back to TTS if playback fails.
 */
export function speakTerm(word, respellHint = '', accent = 'us', useHint = true) {
  const clean = (word || '').replace(/\*$/, '').trim();
  if (!clean) return;

  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio = null;
    } catch {
      // ignore
    }
  }

  const type = accent === 'uk' ? 1 : 2;
  const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${type}`;

  try {
    const audio = new Audio(url);
    activeAudio = audio;
    const fallback = () => speakViaTTS(useHint && respellHint ? respellHint : clean);
    audio.addEventListener('error', fallback, { once: true });
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(fallback);
    }
  } catch {
    speakViaTTS(useHint && respellHint ? respellHint : clean);
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null;
    pickEnglishVoice();
  };
}
