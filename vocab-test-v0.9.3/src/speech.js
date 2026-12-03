/**
 * Speech synthesis & studio dictionary audio engine (UK English female default).
 * Never feeds phonetic respell hints (e.g. "HY pur spays") to TTS; always reads real orthography.
 * Protects against Chrome's silent GC on SpeechSynthesisUtterance and GFW-stalled Google remote TTS.
 */

let activeAudio = null;
let activeUtter = null;
let playSeq = 0;

const MALE_RE = /\b(george|ryan|thomas|daniel|oliver|arthur|alfie|elliot|david|mark|guy|christopher|eric|andrew|brian|roger|steffan|male)\b/i;
const REMOTE_GOOGLE_RE = /^google\s/i;
const PREMIUM_NEURAL_RE = /(natural|online|sonia|libby|maisie|serena|kate|stephanie|fiona|aria|jenny|ava|emma|michelle|samantha)/i;

function getVoicesSafe() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices() || [];
}

/**
 * Stop any in-flight MP3 audio or TTS utterance and invalidate pending completion callbacks.
 */
export function stopAllAudio() {
  playSeq += 1;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.removeAttribute('src');
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  activeUtter = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  return playSeq;
}

export function pickFemaleVoice(accent = 'uk', { strictNeural = false, excludeGoogle = false } = {}) {
  const voices = getVoicesSafe();
  if (!voices.length) return null;

  const usable = (v) => (!excludeGoogle || !REMOTE_GOOGLE_RE.test(v.name)) && !MALE_RE.test(v.name);

  if (accent === 'us') {
    const usPreds = [
      (v) => /en[-_]US/i.test(v.lang) && /(natural|online)/i.test(v.name) && usable(v),
      (v) => /en[-_]US/i.test(v.lang) && /(aria|jenny|ava|emma|michelle|samantha|victoria)/i.test(v.name) && usable(v),
      ...(strictNeural
        ? []
        : [
            (v) => /en[-_]US/i.test(v.lang) && usable(v),
            (v) => /en[-_]US/i.test(v.lang) && (!excludeGoogle || !REMOTE_GOOGLE_RE.test(v.name)),
          ]),
    ];
    for (const pred of usPreds) {
      const hit = voices.find(pred);
      if (hit) return hit;
    }
    return strictNeural ? null : voices.find((v) => /^en/i.test(v.lang) && usable(v)) || null;
  }

  const ukPreds = [
    (v) => /en[-_]GB/i.test(v.lang) && /sonia/i.test(v.name) && usable(v),
    (v) => /en[-_]GB/i.test(v.lang) && /(libby|maisie)/i.test(v.name) && usable(v),
    (v) => /en[-_]GB/i.test(v.lang) && /(natural|online)/i.test(v.name) && usable(v),
    (v) => /en[-_]GB/i.test(v.lang) && /(serena|kate|martha|stephanie|fiona)/i.test(v.name) && usable(v),
    ...(strictNeural
      ? []
      : [
          (v) => /google uk english female/i.test(v.name) && usable(v),
          (v) => /en[-_]GB/i.test(v.lang) && /(susan|hazel)/i.test(v.name) && usable(v),
          (v) => /en[-_]GB/i.test(v.lang) && usable(v),
          (v) => /^en/i.test(v.lang) && PREMIUM_NEURAL_RE.test(v.name) && usable(v),
        ]),
  ];
  for (const pred of ukPreds) {
    const hit = voices.find(pred);
    if (hit) return hit;
  }
  if (strictNeural) return null;
  return voices.find((v) => /^en/i.test(v.lang) && usable(v)) || voices.find((v) => /^en/i.test(v.lang)) || voices[0];
}

export function describeActiveUkVoice() {
  const neural = pickFemaleVoice('uk', { strictNeural: true, excludeGoogle: true });
  if (neural) return `${neural.name} (+ 有道原声)`;
  return 'Youdao 词典原声 + 本地英文 TTS 兜底';
}

function cleanSpeechText(raw) {
  return String(raw || '')
    .replace(/\*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speakViaTTS(text, accent = 'uk', { seq = playSeq, onDone = null, excludeGoogle = false } = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    if (seq === playSeq && onDone) onDone();
    return false;
  }
  const clean = cleanSpeechText(text);
  if (!clean) {
    if (seq === playSeq && onDone) onDone();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    const voice = pickFemaleVoice(accent, { strictNeural: false, excludeGoogle });
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = accent === 'us' ? 'en-US' : 'en-GB';
    }
    utter.rate = clean.length > 35 ? 0.94 : 0.9;
    utter.pitch = 1.02;
    activeUtter = utter;

    let finished = false;
    let watchdog = null;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (watchdog) clearTimeout(watchdog);
      if (activeUtter === utter) activeUtter = null;
      if (seq === playSeq && onDone) onDone();
    };

    // Guard against blocked remote Google TTS voices hanging silently behind proxies/firewalls
    if (voice && REMOTE_GOOGLE_RE.test(voice.name) && !excludeGoogle) {
      watchdog = setTimeout(() => {
        if (finished || seq !== playSeq) return;
        finished = true;
        activeUtter = null;
        speakViaTTS(clean, accent, { seq, onDone, excludeGoogle: true });
      }, 900);
      utter.addEventListener('start', () => {
        if (watchdog) clearTimeout(watchdog);
      }, { once: true });
    }

    utter.addEventListener('end', finish, { once: true });
    utter.addEventListener('error', finish, { once: true });
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    if (seq === playSeq && onDone) onDone();
    return false;
  }
}

function playAudioUrl(url, seq, onDone, onFail) {
  try {
    const audio = new Audio(url);
    activeAudio = audio;
    let settled = false;

    const fail = (err) => {
      if (settled) return;
      settled = true;
      if (activeAudio === audio) activeAudio = null;
      if (seq !== playSeq) return;
      onFail(err);
    };

    audio.addEventListener(
      'ended',
      () => {
        if (settled) return;
        settled = true;
        if (activeAudio === audio) activeAudio = null;
        if (seq === playSeq && onDone) onDone();
      },
      { once: true }
    );
    audio.addEventListener('error', fail, { once: true });

    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch((err) => {
        // Browser autoplay policy before first user gesture: fail cleanly without cascading duplicate TTS errors
        if (err && err.name === 'NotAllowedError') {
          settled = true;
          if (activeAudio === audio) activeAudio = null;
          return;
        }
        fail(err);
      });
    }
  } catch (err) {
    if (seq === playSeq) onFail(err);
  }
}

/**
 * Pronounce headword using authentic studio MP3 or reliable neural voice on real word text.
 */
export function speakTerm(word, _respellHint = '', accent = 'uk', _useHint = false, voiceMode = 'uk-neural', onDone = null) {
  const clean = cleanSpeechText(word);
  if (!clean) return;

  const seq = stopAllAudio();
  const ttsFallback = () => speakViaTTS(clean, accent, { seq, onDone });

  if (voiceMode === 'uk-google' && accent === 'uk') {
    const gUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=${encodeURIComponent(clean)}`;
    playAudioUrl(gUrl, seq, onDone, ttsFallback);
    return;
  }

  // Prefer genuine Edge/macOS offline/Azure Neural female voice when available cleanly in uk-neural mode
  if (voiceMode === 'uk-neural') {
    const premiumNeural = pickFemaleVoice(accent, { strictNeural: true, excludeGoogle: true });
    if (premiumNeural) {
      speakViaTTS(clean, accent, { seq, onDone, excludeGoogle: true });
      return;
    }
  }

  // Studio Youdao dictionary pronunciation for real words (auto-falls back cleanly on 404/500 e.g. neologisms)
  const type = accent === 'us' ? 2 : 1;
  const ydUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=${type}`;
  playAudioUrl(ydUrl, seq, onDone, ttsFallback);
}

/**
 * Pronounce full English sentence naturally (with Youdao/TTS auto-fallback and end callback).
 */
export function speakSentence(sentence, voiceMode = 'uk-neural', onDone = null) {
  const clean = cleanSpeechText(sentence);
  if (!clean) return;

  const seq = stopAllAudio();
  const ttsFallback = () => speakViaTTS(clean, 'uk', { seq, onDone });

  if (voiceMode === 'uk-google') {
    const gUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=${encodeURIComponent(clean)}`;
    playAudioUrl(gUrl, seq, onDone, ttsFallback);
    return;
  }

  const premiumNeural = pickFemaleVoice('uk', { strictNeural: true, excludeGoogle: true });
  if (premiumNeural) {
    speakViaTTS(clean, 'uk', { seq, onDone, excludeGoogle: true });
    return;
  }

  // Only attempt Youdao MP3 for clean short sentences without tricky contractions; fallback seamlessly to local TTS
  if (clean.length <= 120 && !clean.includes("'")) {
    const ydUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=1`;
    playAudioUrl(ydUrl, seq, onDone, ttsFallback);
    return;
  }

  ttsFallback();
}

export function getAudioSequence() {
  return playSeq;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    pickFemaleVoice('uk', { strictNeural: true, excludeGoogle: true });
    window.dispatchEvent(new Event('vocabtest-voices-updated'));
  };
}
