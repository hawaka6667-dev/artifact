/**
 * British-English-default female voice engine.
 * Modes:
 *   - 'uk-dict'   : Youdao UK studio MP3 (type=1) + British Female Neural/Desktop TTS fallback & sentences
 *   - 'uk-neural' : Browser British Female Neural/Desktop TTS (Sonia/Libby/Google UK Female/Susan/Hazel)
 *   - 'uk-google' : Google Translate en-GB female MP3 + British Female TTS fallback
 */

let activeAudio = null;
const MALE_RE = /\b(george|ryan|thomas|daniel|oliver|arthur|alfie|elliot|david|mark|guy|christopher|eric|andrew|brian|roger|steffan|male)\b/i;

function getVoicesSafe() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices() || [];
}

export function pickFemaleVoice(accent = 'uk') {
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
  }

  // British Female priority (Edge Natural Online -> Chrome Google UK Female -> macOS -> Windows Susan/Hazel)
  const ukPriority = [
    (v) => /en[-_]GB/i.test(v.lang) && /sonia/i.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && /libby|maisie/i.test(v.name),
    (v) => /google uk english female/i.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && /natural|online/i.test(v.name) && !MALE_RE.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && /serena|kate|martha|stephanie|fiona/i.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && /susan/i.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && /hazel/i.test(v.name),
    (v) => /en[-_]GB/i.test(v.lang) && !MALE_RE.test(v.name),
    (v) => /^en/i.test(v.lang) && !MALE_RE.test(v.name),
  ];
  for (const pred of ukPriority) {
    const hit = voices.find(pred);
    if (hit) return hit;
  }
  return voices[0];
}

export function describeActiveUkVoice() {
  const v = pickFemaleVoice('uk');
  return v ? `${v.name} (${v.lang})` : '默认英音';
}

export function speakViaTTS(text, accent = 'uk') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickFemaleVoice(accent);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = accent === 'us' ? 'en-US' : 'en-GB';
    }
    utter.rate = 0.9;
    utter.pitch = 1.02;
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
export function speakTerm(word, respellHint = '', accent = 'uk', useHint = true, voiceMode = 'uk-dict') {
  const clean = (word || '').replace(/\*$/, '').trim();
  if (!clean) return;

  const ttsFallback = () => speakViaTTS(useHint && respellHint ? respellHint : clean, accent);

  if (voiceMode === 'uk-neural') {
    ttsFallback();
    return;
  }

  if (voiceMode === 'uk-google' && accent === 'uk') {
    const gUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=${encodeURIComponent(clean)}`;
    playAudioUrl(gUrl, ttsFallback);
    return;
  }

  // Default 'uk-dict': Youdao UK (type=1) / US (type=2) MP3 with British female TTS fallback
  const type = accent === 'us' ? 2 : 1;
  const ydUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${type}`;
  playAudioUrl(ydUrl, ttsFallback);
}

/**
 * Pronounce full sentence (Google UK MP3 when in uk-google mode, otherwise British female TTS).
 */
export function speakSentence(sentence, voiceMode = 'uk-dict') {
  const clean = (sentence || '').trim();
  if (!clean) return;
  if (voiceMode === 'uk-google') {
    const gUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=${encodeURIComponent(clean)}`;
    playAudioUrl(gUrl, () => speakViaTTS(clean, 'uk'));
    return;
  }
  speakViaTTS(clean, 'uk');
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    pickFemaleVoice('uk');
  };
}
