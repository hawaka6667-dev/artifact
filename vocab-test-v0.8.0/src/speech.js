/**
 * British-English-default female voice engine.
 * Modes:
 *   - 'uk-neural' : Prefers Edge/Chrome British Female Neural TTS (Sonia/Libby/Google UK Female/Hazel) and
 *                   automatically falls back to Youdao UK studio MP3 ('type=1') if no en-GB female voice is loaded.
 *   - 'uk-dict'   : Pure Youdao UK studio MP3 (type=1) + British female TTS fallback & sentence reader
 *   - 'uk-google' : Google Translate en-GB female MP3 + British female TTS fallback
 */

let activeAudio = null;
const MALE_RE = /\b(george|ryan|thomas|daniel|oliver|arthur|alfie|elliot|david|mark|guy|christopher|eric|andrew|brian|roger|steffan|male)\b/i;

function getVoicesSafe() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices() || [];
}

export function pickFemaleVoice(accent = 'uk', strictLocale = false) {
  const voices = getVoicesSafe();
  if (!voices.length) return null;

  if (accent === 'us') {
    const usPriority = [
      (v) => /en[-_]US/i.test(v.lang) && /aria|jenny|ava|emma|michelle|google us english/i.test(v.name) && !MALE_RE.test(v.name),
      (v) => /en[-_]US/i.test(v.lang) && /natural|online/i.test(v.name) && !MALE_RE.test(v.name),
      (v) => /en[-_]US/i.test(v.lang) && /zira|samantha|victoria/i.test(v.name),
      (v) => /en[-_]US/i.test(v.lang) && !MALE_RE.test(v.name),
    ];
    for (const pred of usPriority) {
      const hit = voices.find(pred);
      if (hit) return hit;
    }
    return strictLocale ? null : voices.find((v) => /^en/i.test(v.lang) && !MALE_RE.test(v.name)) || null;
  }

  const ukPriority = [
    (v) => /en[-_]GB/i.test(v.lang) && /sonia/i.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && /libby|maisie/i.test(v.name),
    (v) => /google uk english female/i.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && /natural|online/i.test(v.name) && !MALE_RE.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && /serena|kate|martha|stephanie|fiona/i.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && /susan|hazel/i.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && !MALE_RE.test(v.name),
  ];
  for (const pred of ukPriority) {
    const hit = voices.find(pred);
    if (hit) return hit;
  }
  if (strictLocale) return null;
  return voices.find((v) => /^en/i.test(v.lang) && !MALE_RE.test(v.name)) || voices[0];
}

export function describeActiveUkVoice() {
  const ukVoice = pickFemaleVoice('uk', true);
  return ukVoice ? `${ukVoice.name}` : 'Youdao UK 真人女声 (无本地神经声自动回退)';
}

export function speakViaTTS(text, accent = 'uk') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickFemaleVoice(accent, false);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = accent === 'us' ? 'en-US' : 'en-GB';
    }
    utter.rate = 0.92;
    utter.pitch = 1.03;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

function playAudioUrl(url, onFail) {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio = null;
    } catch {
      // ignore
    }
  }
  try {
    const audio = new Audio(url);
    activeAudio = audio;
    audio.addEventListener('error', onFail, { once: true });
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(onFail);
  } catch {
    onFail();
  }
}

/**
 * Pronounce headword using selected voiceMode, defaulting to British Female ('uk').
 */
export function speakTerm(word, respellHint = '', accent = 'uk', useHint = true, voiceMode = 'uk-neural') {
  const clean = (word || '').replace(/\*$/, '').trim();
  if (!clean) return;

  const ttsText = useHint && respellHint ? respellHint : clean;
  const ttsFallback = () => speakViaTTS(ttsText, accent);

  if (voiceMode === 'uk-neural') {
    const nativeFemale = pickFemaleVoice(accent, true);
    if (nativeFemale) {
      speakViaTTS(ttsText, accent);
      return;
    }
    // Fall back to Youdao UK/US studio audio instead of a non-UK robotic voice
  }

  if (voiceMode === 'uk-google' && accent === 'uk') {
    const gUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=${encodeURIComponent(clean)}`;
    playAudioUrl(gUrl, ttsFallback);
    return;
  }

  const type = accent === 'us' ? 2 : 1;
  const ydUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${type}`;
  playAudioUrl(ydUrl, ttsFallback);
}

/**
 * Pronounce full sentence in British English female audio.
 */
export function speakSentence(sentence, voiceMode = 'uk-neural') {
  const clean = (sentence || '').trim();
  if (!clean) return;
  if (voiceMode === 'uk-google') {
    const gUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=${encodeURIComponent(clean)}`;
    playAudioUrl(gUrl, () => speakViaTTS(clean, 'uk'));
    return;
  }
  const ukVoice = pickFemaleVoice('uk', true);
  if (!ukVoice && clean.length < 180) {
    const ydUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=1`;
    playAudioUrl(ydUrl, () => speakViaTTS(clean, 'uk'));
    return;
  }
  speakViaTTS(clean, 'uk');
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    pickFemaleVoice('uk', true);
    window.dispatchEvent(new Event('vocabtest-voices-updated'));
  };
}
