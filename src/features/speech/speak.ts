/** English voices of the device. Chrome loads the list late, so the first answer may be empty. */
function findVoice(voices: SpeechSynthesisVoice[]) {
  const english = voices.filter((voice) => /^en\b/i.test(voice.lang));
  return (
    english.find((voice) => voice.lang.replace("_", "-") === "en-US") ??
    english[0]
  );
}

const VOICES_LIMIT_MS = 1500;
const START_LIMIT_MS = 4000;

function loadVoices(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const ready = synth.getVoices();
  if (ready.length > 0) return Promise.resolve(ready);
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      synth.removeEventListener?.("voiceschanged", finish);
      resolve(synth.getVoices());
    };
    const timer = setTimeout(finish, VOICES_LIMIT_MS);
    synth.addEventListener?.("voiceschanged", finish);
  });
}

/**
 * Reads an English phrase with the voice of the device: free and without a server.
 * Resolves to `false` when the device cannot do it: the apps on Android have no speech in WebView,
 * and some computers have no English voice.
 */
export async function speak(phrase: string): Promise<boolean> {
  const synth = window.speechSynthesis;
  if (!synth) return false;
  const voice = findVoice(await loadVoices(synth));
  if (!voice) return false;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(phrase);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = 0.9;
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), START_LIMIT_MS);
    const finish = (works: boolean) => {
      clearTimeout(timer);
      resolve(works);
    };
    utterance.onstart = () => finish(true);
    // Another phrase was started: it is not a fault of the device.
    utterance.onerror = ({ error }) =>
      finish(error === "canceled" || error === "interrupted");
    synth.speak(utterance);
  });
}
