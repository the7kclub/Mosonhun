// Frozen lakes sing: a crack travels through the ice sheet, high notes arrive
// before low ones, and you hear a falling "pew" with a long tail.
let audio: AudioContext | undefined;

export function singIce(strength: number) {
  audio ??= new AudioContext();
  void audio.resume();
  const t = audio.currentTime;
  const out = audio.createGain();
  out.gain.value = 0.22 * strength;
  const echo = audio.createDelay(1);
  echo.delayTime.value = 0.23;
  const feedback = audio.createGain();
  feedback.gain.value = 0.42;
  const dull = audio.createBiquadFilter();
  dull.type = "lowpass";
  dull.frequency.value = 900;
  out.connect(audio.destination);
  out.connect(echo).connect(dull).connect(feedback).connect(echo);
  feedback.connect(audio.destination);
  const base = 70 + Math.random() * 50;
  for (const [ratio, level, length] of [
    [1, 0.7, 1.1],
    [1.52, 0.3, 0.7],
    [2.7, 0.14, 0.4],
  ]) {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.setValueAtTime(base * ratio * 22, t);
    tone.frequency.exponentialRampToValueAtTime(base * ratio, t + 0.16 + length * 0.2);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    tone.connect(gain).connect(out);
    tone.start(t);
    tone.stop(t + length + 0.05);
  }
}
