/**
 * Browser Web Speech pronunciation helper with phonetic respelling fallback
 * for Latin/Arabic constellation & star names.
 */

let cachedVoice = null;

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

export function speakTerm(word, respellHint = '', useHint = true) {
  if (!('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    // Web Speech reads Latin/Arabic astronomy words far better with respelling hint when available
    const spoken = useHint && respellHint ? respellHint : word;
    const utter = new SpeechSynthesisUtterance(spoken);
    const voice = pickEnglishVoice();
    if (voice) utter.voice = voice;
    utter.lang = 'en-US';
    utter.rate = 0.88;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null;
    pickEnglishVoice();
  };
}
