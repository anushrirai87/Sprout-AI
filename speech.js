/* ===========================================================
   speech.js — Web Speech API wrapper (read aloud / TTS)
   =========================================================== */

const Speech = (() => {
  const synth = window.speechSynthesis;
  let utterance = null;
  let voices = [];

  function loadVoices() {
    voices = synth ? synth.getVoices() : [];
    return voices;
  }

  if (synth) {
    synth.onvoiceschanged = loadVoices;
    loadVoices();
  }

  function speak(text, { voiceName, rate = 1, pitch = 1, volume = 1, onEnd } = {}) {
    if (!synth) {
      Utils.toast('Speech synthesis is not supported in this browser.', 'error');
      return;
    }
    stop();
    utterance = new SpeechSynthesisUtterance(text);
    const voice = voices.find(v => v.name === voiceName);
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;
    if (onEnd) utterance.onend = onEnd;
    synth.speak(utterance);
  }

  function pause() { if (synth && synth.speaking) synth.pause(); }
  function resume() { if (synth && synth.paused) synth.resume(); }
  function stop() { if (synth) synth.cancel(); }
  function isSpeaking() { return synth ? synth.speaking : false; }

  return { loadVoices, speak, pause, resume, stop, isSpeaking, get voices() { return voices; } };
})();