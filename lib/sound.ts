// Real ice. Every tap plays one of four cracks, usually with one of three crackles
// running after it, at a slightly different pitch, so no two taps sound the same.
const CRACKS = [1, 2, 3, 4].map((n) => `/assets/ice/crack-${n}.mp3`);
const CRACKLES = [1, 2, 3].map((n) => `/assets/ice/crackle-${n}.mp3`);

let audio: AudioContext | undefined;
let out: AudioNode;
const clips = new Map<string, Promise<AudioBuffer>>();

function clip(url: string) {
  let found = clips.get(url);
  if (!found) {
    found = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(url))))
      .then((data) => audio!.decodeAudioData(data));
    found.catch(() => clips.delete(url)); // try again on the next tap
    clips.set(url, found);
  }
  return found;
}

// Deals every clip once in a random order before any comes back, and never the same one twice in a row.
function dealer(urls: string[]) {
  let hand: string[] = [];
  let last = "";
  return () => {
    if (!hand.length) {
      hand = urls.map((url) => ({ url, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.url);
      if (hand[0] === last) hand.push(hand.shift()!);
    }
    last = hand.shift()!;
    return last;
  };
}
const nextCrack = dealer(CRACKS);
const nextCrackle = dealer(CRACKLES);

// Some browsers leave a little silence in front of an mp3; the crack must land with the tap.
const starts = new WeakMap<AudioBuffer, number>();
function startOf(buffer: AudioBuffer) {
  let at = starts.get(buffer);
  if (at === undefined) {
    const data = buffer.getChannelData(0);
    const first = data.findIndex((v) => Math.abs(v) > 0.02);
    at = Math.max(0, first / buffer.sampleRate - 0.002);
    starts.set(buffer, at);
  }
  return at;
}

function play(buffer: AudioBuffer, at: number, level: number, rate: number, side: number) {
  const source = audio!.createBufferSource();
  const gain = audio!.createGain();
  const pan = audio!.createStereoPanner();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  gain.gain.value = level;
  pan.pan.value = side;
  source.connect(gain).connect(pan).connect(out);
  source.start(at, startOf(buffer));
}

/** strength 0 to 1. side: -1 is the left edge of the lake, 1 the right. */
export async function crackIce(strength: number, side = 0) {
  if (!audio) {
    audio = new AudioContext();
    // keeps quick taps on top of each other from distorting
    out = audio.createDynamicsCompressor();
    out.connect(audio.destination);
    for (const url of [...CRACKS, ...CRACKLES]) void clip(url).catch(() => undefined);
  }
  void audio.resume();
  const pitch = 0.84 + Math.random() * 0.34; // lower sounds like thicker ice
  const crackle = Math.random() < 0.75 ? nextCrackle() : null;
  try {
    const [hit, run] = await Promise.all([clip(nextCrack()), crackle && clip(crackle)]);
    const now = audio.currentTime;
    play(hit, now, 0.8 * strength, pitch, side * 0.6);
    if (run) play(run, now + 0.04 + Math.random() * 0.14, strength * (0.6 + Math.random() * 0.4), 0.9 + Math.random() * 0.3, side * 0.8);
  } catch {
    // no sound is better than a broken page
  }
}
