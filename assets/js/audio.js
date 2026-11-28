// Sound layer: background music (10 CC0 tracks, played in order and looped) plus quiet UI blips.
// Nothing plays until the user opts in (the "進入 Re·Bo" button, the sound button or the next button).
// The <audio> element goes through Web Audio (gain node) so mute/unmute can fade, and because
// iOS Safari ignores audio.volume.

// All tracks are CC0 1.0 (public domain) from OpenGameArt; see assets/audio/bgm/CREDITS.txt.
export const TRACKS = [
  { id: 'plains-of-luminescence', title: 'Plains of Luminescence', artist: 'vitalezzz' },
  { id: 'through-the-universe', title: 'Through The Universe', artist: 'vitalezzz' },
  { id: 'peace', title: 'Peace', artist: 'vitalezzz' },
  { id: 'another-august', title: 'Another August', artist: 'The Cynic Project' },
  { id: 'specular-city', title: 'Specular City', artist: 'vitalezzz' },
  { id: 'stop-for-a-moment', title: 'Stop For A Moment', artist: 'vitalezzz' },
  { id: 'sirens-in-darkness', title: 'Sirens in Darkness', artist: 'The Cynic Project' },
  { id: 'celestial-harmony', title: 'Celestial Harmony', artist: 'vitalezzz' },
  { id: 'gravity-turn-calm', title: 'Gravity Turn (calm)', artist: 'vitalezzz' },
  { id: 'solar-sail', title: 'Solar Sail', artist: 'vitalezzz' },
];
const trackUrl = (t) => `./assets/audio/bgm/${t.id}.mp3`;
const MUSIC_LEVEL = 0.6;

let ctx = null;
let master = null;
let el = null;
let muted = true;
let started = false;
let index = 0;
let pauseTimer = 0;
const listeners = new Set();

export async function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  try {
    await ctx.resume();
  } catch (_) {
    /* autoplay policy; stays suspended until another gesture */
  }
}

/** state for the UI: is music on, which track */
export function musicState() {
  return { started, muted, index, track: TRACKS[index] };
}
/** fn(state) runs whenever the track or the mute state changes; returns an unsubscribe function */
export function onMusicChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function notify() {
  const s = musicState();
  listeners.forEach((fn) => fn(s));
}

function ensureElement() {
  if (el) return el;
  el = new Audio();
  el.preload = 'none';
  el.addEventListener('ended', () => playIndex(index + 1)); // loop through the list
  el.addEventListener('error', () => {
    // a track failed to load: move on instead of going silent
    if (started && !muted) setTimeout(() => playIndex(index + 1), 600);
  });
  if (ctx) {
    const src = ctx.createMediaElementSource(el);
    const g = ctx.createGain();
    g.gain.value = MUSIC_LEVEL;
    src.connect(g).connect(master);
  } else {
    el.volume = MUSIC_LEVEL;
  }
  return el;
}

function playIndex(i) {
  const n = TRACKS.length;
  index = ((i % n) + n) % n;
  const a = ensureElement();
  a.src = trackUrl(TRACKS[index]);
  if (!muted) a.play().catch(() => {});
  updateMediaSession();
  notify();
}

/** start the playlist (call from a click/tap); starts on a random track, then plays in order */
export function startMusic() {
  if (started) return setMuted(false);
  started = true;
  muted = false;
  playIndex(Math.floor(Math.random() * TRACKS.length));
  setMuted(false);
}

/** skip to the next track (also turns the music on) */
export function nextTrack() {
  if (!started) return startMusic();
  if (muted) muted = false;
  playIndex(index + 1);
  setMuted(false);
}

export function setMuted(value) {
  muted = value;
  if (ctx && master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.2);
  if (el) {
    clearTimeout(pauseTimer);
    if (muted) {
      if (!ctx) el.muted = true;
      pauseTimer = setTimeout(() => muted && el.pause(), 800); // pause after the fade (saves data/battery)
    } else {
      el.muted = false;
      if (el.src) el.play().catch(() => {});
    }
  }
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = muted ? 'paused' : 'playing';
  notify();
}

export function isMuted() {
  return muted;
}

// lock-screen / headset controls on phones
function updateMediaSession() {
  if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
  const t = TRACKS[index];
  navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: 'Re·Bo' });
  try {
    navigator.mediaSession.setActionHandler('play', () => setMuted(false));
    navigator.mediaSession.setActionHandler('pause', () => setMuted(true));
    navigator.mediaSession.setActionHandler('nexttrack', () => nextTrack());
  } catch (_) {
    /* unsupported action */
  }
}

export function blip(freq = 880, dur = 0.07) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.025, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}
