/**
 * Speech synthesis & studio dictionary audio engine (UK English female default).
 * Priority:
 *   1. Bundled Microsoft Sonia/Jenny Neural MP3 assets (AUDIO_MANIFEST) for missing Youdao words & Example #1s.
 *   2. Native Edge/macOS Neural female voice OR Youdao Studio MP3 for dictionary-indexed words.
 *   3. Local OS voices (e.g. Windows Microsoft Hazel/Zira Desktop) prioritized BEFORE remote Google voices
 *      so Chinese-network Chrome never stalls on unreachable Google TTS endpoints.
 */

import { AUDIO_MANIFEST } from '../data/audio_manifest.js';
import { decodeHtmlEntities } from './reading.js?v=0.29.2';

let activeAudio = null;
let activeUtter = null;
let ttsTimer = null;
let playSeq = 0;
const failedAudioUrls = new Set();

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
  if (ttsTimer) {
    clearTimeout(ttsTimer);
    ttsTimer = null;
  }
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

/**
 * Pick best available English voice strictly preferring Neural / local OS voices over remote Google TTS.
 */
export function pickFemaleVoice(accent = 'uk', { strictNeural = false, excludeGoogle = false } = {}) {
  const voices = getVoicesSafe();
  const enVoices = voices.filter((v) => /^en/i.test(v.lang));
  if (!enVoices.length) return null;

  const allow = (v) => (!excludeGoogle || !REMOTE_GOOGLE_RE.test(v.name)) && !MALE_RE.test(v.name);
  const nonGoogle = (v) => !REMOTE_GOOGLE_RE.test(v.name);
  const isLocal = (v) => v.localService !== false && nonGoogle(v);

  if (accent === 'us') {
    const usPreds = [
      (v) => /en[-_]US/i.test(v.lang) && /(natural|online)/i.test(v.name) && allow(v),
      (v) => /en[-_]US/i.test(v.lang) && /(aria|jenny|ava|emma|michelle|samantha|victoria)/i.test(v.name) && allow(v),
      ...(strictNeural
        ? []
        : [
            (v) => /en[-_]US/i.test(v.lang) && isLocal(v) && allow(v),
            (v) => isLocal(v) && allow(v),
            (v) => /en[-_]US/i.test(v.lang) && isLocal(v),
            (v) => /en[-_]US/i.test(v.lang) && allow(v),
            (v) => !excludeGoogle && allow(v),
          ]),
    ];
    for (const pred of usPreds) {
      const hit = enVoices.find(pred);
      if (hit) return hit;
    }
    if (strictNeural) return null;
    return excludeGoogle ? enVoices.find(nonGoogle) || null : enVoices[0];
  }

  const ukPreds = [
    (v) => /en[-_]GB/i.test(v.lang) && /sonia/i.test(v.name) && allow(v),
    (v) => /en[-_]GB/i.test(v.lang) && /(libby|maisie)/i.test(v.name) && allow(v),
    (v) => /en[-_]GB/i.test(v.lang) && /(natural|online)/i.test(v.name) && allow(v),
    (v) => /en[-_]GB/i.test(v.lang) && /(serena|kate|martha|stephanie|fiona)/i.test(v.name) && allow(v),
    ...(strictNeural
      ? []
      : [
          (v) => /en[-_]GB/i.test(v.lang) && /(susan|hazel)/i.test(v.name) && isLocal(v) && allow(v),
          (v) => /en[-_]GB/i.test(v.lang) && isLocal(v) && allow(v),
          (v) => isLocal(v) && allow(v),
          (v) => isLocal(v),
          (v) => PREMIUM_NEURAL_RE.test(v.name) && !REMOTE_GOOGLE_RE.test(v.name) && allow(v),
          (v) => /google uk english female/i.test(v.name) && allow(v),
          (v) => !excludeGoogle && allow(v),
        ]),
  ];
  for (const pred of ukPreds) {
    const hit = enVoices.find(pred);
    if (hit) return hit;
  }
  if (strictNeural) return null;
  return excludeGoogle ? enVoices.find(nonGoogle) || null : enVoices[0];
}

export function describeActiveUkVoice() {
  const neural = pickFemaleVoice('uk', { strictNeural: true, excludeGoogle: true });
  if (neural) return `${neural.name} + Studio MP3`;
  const localEn = pickFemaleVoice('uk', { strictNeural: false, excludeGoogle: true });
  if (localEn) return `Studio Sonia/Youdao + ${localEn.name}`;
  return 'Studio Sonia/Youdao MP3 + 系统英文朗读';
}

function cleanSpeechText(raw) {
  return String(raw || '')
    .replace(/\*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const SPEECH_TERM_ALIAS = {
  xi: 'sigh',
  'capital xi': 'capital sigh',
};

function resolveTermAudioQuery(cleanWord) {
  const mapped = SPEECH_TERM_ALIAS[String(cleanWord || '').toLowerCase()];
  return mapped || cleanWord;
}

function resolveSentenceTtsText(cleanSentence) {
  // Decode HTML entities so TTS never reads "&lt;", then prevent reading Greek "xi" as Roman numeral XI
  return decodeHtmlEntities(cleanSentence).replace(/\bxi\b/gi, 'sigh');
}

export function speakViaTTS(text, accent = 'uk', { seq = playSeq, onDone = null, onBlocked = null, excludeGoogle = false } = {}) {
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
    const ss = window.speechSynthesis;
    const wasBusy = Boolean(ss.speaking || ss.pending);
    ss.cancel();
    if (ss.paused) ss.resume();

    const startSpeak = () => {
      if (seq !== playSeq) return;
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
      const finish = (errEvt) => {
        if (finished) return;
        finished = true;
        if (watchdog) clearTimeout(watchdog);
        if (activeUtter === utter) activeUtter = null;
        if (seq !== playSeq) return;
        if (errEvt?.error === 'not-allowed') {
          onBlocked?.();
          return;
        }
        onDone?.();
      };

      if (voice && REMOTE_GOOGLE_RE.test(voice.name) && !excludeGoogle) {
        watchdog = setTimeout(() => {
          if (finished || seq !== playSeq) return;
          finished = true;
          activeUtter = null;
          speakViaTTS(clean, accent, { seq, onDone, onBlocked, excludeGoogle: true });
        }, 650);
        utter.addEventListener(
          'start',
          () => {
            if (watchdog) clearTimeout(watchdog);
          },
          { once: true }
        );
      }

      utter.addEventListener('end', () => finish(null), { once: true });
      utter.addEventListener('error', (e) => finish(e), { once: true });
      ss.speak(utter);
    };

    if (wasBusy) {
      ttsTimer = setTimeout(startSpeak, 30);
    } else {
      startSpeak();
    }
    return true;
  } catch {
    if (seq === playSeq && onDone) onDone();
    return false;
  }
}

function playAudioUrl(url, seq, onDone, onFail, onBlocked = null) {
  if (failedAudioUrls.has(url)) {
    onFail();
    return;
  }
  try {
    const audio = new Audio(url);
    activeAudio = audio;
    let settled = false;

    const fail = (err) => {
      if (settled) return;
      settled = true;
      failedAudioUrls.add(url);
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
        if (err && err.name === 'NotAllowedError') {
          settled = true;
          if (activeAudio === audio) activeAudio = null;
          if (seq === playSeq && onBlocked) onBlocked();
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
 * Pronounce headword using bundled studio MP3 / Youdao studio MP3 / local or neural TTS.
 */
export function speakTerm(
  word,
  _respellHint = '',
  accent = 'uk',
  _useHint = false,
  voiceMode = 'uk-neural',
  onDone = null,
  onBlocked = null
) {
  const clean = cleanSpeechText(word);
  if (!clean) return;

  const seq = stopAllAudio();
  const audioWord = resolveTermAudioQuery(clean);
  const ttsFallback = () => speakViaTTS(audioWord, accent, { seq, onDone, onBlocked });
  const bucket = accent === 'us' ? AUDIO_MANIFEST?.us : AUDIO_MANIFEST?.uk;
  const localAsset = bucket?.[clean];

  if (voiceMode === 'uk-google' && accent === 'uk') {
    const gUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=${encodeURIComponent(audioWord)}`;
    playAudioUrl(gUrl, seq, onDone, localAsset ? () => playAudioUrl(localAsset, seq, onDone, ttsFallback, onBlocked) : ttsFallback, onBlocked);
    return;
  }

  // Always prefer bundled Sonia/Jenny Neural MP3s for words missing from Youdao dictionary audio
  if (localAsset && voiceMode !== 'uk-google') {
    playAudioUrl(localAsset, seq, onDone, ttsFallback, onBlocked);
    return;
  }

  if (voiceMode === 'uk-neural') {
    const premiumNeural = pickFemaleVoice(accent, { strictNeural: true, excludeGoogle: true });
    if (premiumNeural) {
      speakViaTTS(audioWord, accent, { seq, onDone, onBlocked, excludeGoogle: true });
      return;
    }
  }

  const type = accent === 'us' ? 2 : 1;
  const ydUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(audioWord)}&type=${type}`;
  playAudioUrl(ydUrl, seq, onDone, ttsFallback, onBlocked);
}

/**
 * Pronounce full English sentence using bundled Sonia Neural MP3 (Example #1) or local/neural TTS.
 */
export function speakSentence(sentence, voiceMode = 'uk-neural', onDone = null, { onBlocked = null, preferAudio = false } = {}) {
  const clean = cleanSpeechText(sentence);
  if (!clean) return;

  const seq = stopAllAudio();
  const ttsClean = resolveSentenceTtsText(clean);
  const ttsFallback = () => speakViaTTS(ttsClean, 'uk', { seq, onDone, onBlocked });
  const localAsset = AUDIO_MANIFEST?.ex?.[clean];

  if (voiceMode === 'uk-google') {
    const gUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-GB&q=${encodeURIComponent(ttsClean)}`;
    playAudioUrl(gUrl, seq, onDone, localAsset ? () => playAudioUrl(localAsset, seq, onDone, ttsFallback, onBlocked) : ttsFallback, onBlocked);
    return;
  }

  // Use bundled Microsoft Sonia Neural MP3 first for every Example #1 sentence
  if (localAsset) {
    playAudioUrl(localAsset, seq, onDone, ttsFallback, onBlocked);
    return;
  }

  const premiumNeural = pickFemaleVoice('uk', { strictNeural: true, excludeGoogle: true });
  if (premiumNeural) {
    speakViaTTS(ttsClean, 'uk', { seq, onDone, onBlocked, excludeGoogle: true });
    return;
  }

  if (preferAudio && ttsClean.length <= 120 && !ttsClean.includes("'")) {
    const ydUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(ttsClean)}&type=1`;
    playAudioUrl(ydUrl, seq, onDone, ttsFallback, onBlocked);
    return;
  }

  ttsFallback();
}

export function getAudioSequence() {
  return playSeq;
}

let chimeCtx = null;

/**
 * Play a subtle tactile micro-chime for Maimemo-style 1/2/3/wellFamiliar responses.
 */
export function playGradeChime(rating = 'know') {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    if (!chimeCtx) chimeCtx = new AudioCtx();
    if (chimeCtx.state === 'suspended') chimeCtx.resume().catch(() => {});
    const now = chimeCtx.currentTime;
    const tones =
      rating === 'wellFamiliar'
        ? [587.33, 880]
        : rating === 'know'
        ? [523.25, 659.25]
        : rating === 'fuzzy'
        ? [415.3]
        : [311.13, 246.94];
    tones.forEach((freq, idx) => {
      const osc = chimeCtx.createOscillator();
      const gain = chimeCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.048);
      gain.gain.setValueAtTime(0.001, now + idx * 0.048);
      gain.gain.exponentialRampToValueAtTime(0.05, now + idx * 0.048 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.048 + 0.09);
      osc.connect(gain);
      gain.connect(chimeCtx.destination);
      osc.start(now + idx * 0.048);
      osc.stop(now + idx * 0.048 + 0.095);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    pickFemaleVoice('uk', { strictNeural: true, excludeGoogle: true });
    window.dispatchEvent(new Event('vocabtest-voices-updated'));
  };
}
