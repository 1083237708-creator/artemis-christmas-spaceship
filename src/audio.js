const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
const carol = [
  [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2],
  [76, 1], [79, 1], [72, 1.4], [74, 0.6], [76, 3], [0, 1],
  [77, 1], [77, 1], [77, 1.4], [77, 0.6], [77, 1], [76, 1], [76, 1], [76, 0.5],
  [76, 0.5], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2], [0, 2],
];
export function createAudio() {
  let context, out, noiseBuffer, music, musicTimer = null, note = 0, nextNote = 0;
  const Audio = window.AudioContext || window.webkitAudioContext;
  function unlock() {
    if (!Audio) return;
    if (!context) {
      context = new Audio();
      const compressor = context.createDynamicsCompressor();
      out = context.createGain();
      out.gain.value = 0.32;
      out.connect(compressor).connect(context.destination);
      if (typeof context.createMediaStreamDestination === 'function') {
        const mediaDest = context.createMediaStreamDestination();
        compressor.connect(mediaDest);
        window.__artemisAudioStream = mediaDest.stream;
      }
      music = context.createGain();
      music.gain.value = 0;
      music.connect(out);
      noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.9), context.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }
  function tone(f, t, d, g, type = 'sine', fall = 1, bus = out) {
    const o = context.createOscillator(),
      e = context.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * fall, t + d);
    e.gain.setValueAtTime(0.0001, t);
    e.gain.exponentialRampToValueAtTime(g, t + 0.009);
    e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(e).connect(bus);
    o.start(t);
    o.stop(t + d + 0.012);
  }
  function bell(index, when, volume = 1) {
    const f = pentatonic[index % pentatonic.length];
    tone(f, when, 0.67, 0.2 * volume);
    tone(f * 2.76, when, 0.27, 0.035 * volume);
    tone(f * 4.05, when, 0.13, 0.014 * volume);
  }
  function texture(t, duration, frequency, endFrequency, gain, attack) {
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), envelope = context.createGain();
    source.buffer = noiseBuffer;
    filter.type = 'bandpass';
    filter.Q.value = 0.72;
    filter.frequency.setValueAtTime(frequency, t);
    filter.frequency.exponentialRampToValueAtTime(endFrequency, t + duration);
    envelope.gain.setValueAtTime(0.0001, t);
    envelope.gain.exponentialRampToValueAtTime(gain, t + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source.connect(filter).connect(envelope).connect(out);
    source.start(t);
    source.stop(t + duration);
  }
  function setVinyl(playing) {
    if (!context) return;
    clearInterval(musicTimer);
    musicTimer = null;
    const now = context.currentTime;
    music.gain.cancelScheduledValues(now);
    music.gain.setTargetAtTime(playing ? 0.69 : 0, now, playing ? 0.07 : 0.027);
    if (!playing) return;
    nextNote = now + 0.035;
    function schedule() {
      if (context.state !== 'running') return;
      if (nextNote < context.currentTime) nextNote = context.currentTime + 0.018;
      while (nextNote < context.currentTime + 0.12) {
        const [pitch, beats] = carol[note++ % carol.length];
        if (pitch) {
          const f = 440 * 2 ** ((pitch - 69) / 12);
          tone(f, nextNote, 0.61, 0.16, 'sine', 1, music);
          tone(f * 2, nextNote, 0.28, 0.032, 'sine', 1, music);
          tone(f * 3.01, nextNote, 0.14, 0.011, 'sine', 0.995, music);
        }
        nextNote += beats * 0.265;
      }
    }
    schedule();
    musicTimer = setInterval(schedule, 43);
  }
  function play(type, index = 0, strength = 1) {
    if (!context) return;
    if (context.state !== 'running') {
      if (context.state === 'suspended') {
        context
          .resume()
          .then(() => {
            if (context.state === 'running') play(type, index, strength);
          })
          .catch(() => {});
      }
      return;
    }
    const t = context.currentTime + 0.014;
    if (type === 'open') {
      tone(96, t, 0.32, 0.41, 'triangle', 0.39);
      tone(196, t, 0.2, 0.17, 'sine', 0.54);
      [0, 2, 3, 5].forEach((n, i) => bell(n + index, t + 0.06 + i * 0.08, 0.86));
    } else if (type === 'tree') {
      [0, 2, 3].forEach((n, i) => bell(index + n, t + i * 0.046, 0.82));
    } else if (type === 'gravity') {
      [0, 1, 3, 5].forEach((n, i) => bell(index ? 5 - n : n, t + i * 0.085, 0.59));
      tone(87, t, 0.81, 0.21, 'sine', index ? 0.75 : 1.47);
    } else if (type === 'sock') {
      [2, 3, 5].forEach((n, i) => bell(index + n, t + i * 0.067, 0.72));
    } else if (type === 'balloon') {
      tone(index ? 154 : 267, t, 0.23, index ? 0.27 : 0.18, 'triangle', 0.52);
      if (index) bell(5, t + 0.055, 0.68);
    } else if (type === 'flight') {
      tone(117, t, 1.23, 0.16, 'sine', index ? 0.58 : 1.58);
      bell(index ? 1 : 4, t + 0.27, 0.39);
    } else if (type === 'airlock') {
      texture(t, 0.72, 2840, 910, 0.26, 0.076);
      tone(109, t, 0.19, 0.072, 'triangle', 0.58);
    } else if (type === 'cloth') {
      texture(t, 0.43, 816, 436, 0.12, 0.105);
      texture(t + 0.13, 0.37, 1140, 579, 0.089, 0.045);
    } else if (type === 'cloth-press') {
      texture(t, 0.24, 640, 365, 0.083, 0.048);
    } else if (type === 'step') {
      texture(t, 0.115, 980 + index * 210, 360, 0.096 * strength, 0.014);
      tone(94 + index * 12, t, 0.13, 0.077 * strength, 'sine', 0.64);
      tone(310 + index * 27, t + 0.009, 0.082, 0.021 * strength, 'sine', 0.86);
    } else if (type === 'drawer') {
      texture(t, 0.44, 480, 231, 0.14, 0.075);
      tone(105, t + 0.36, 0.13, 0.11, 'triangle', 0.63);
    } else if (type === 'pop') {
      tone(420 + (index % 8) * 27, t, 0.095, 0.28, 'sine', 0.27);
      texture(t, 0.09, 3210, 1820, 0.11, 0.009);
      tone(1180 + (index % 8) * 19, t + 0.036, 0.23, 0.065);
    } else if (type === 'impact') {
      const f = 1060 + (index % 5) * 126;
      tone(f, t, 0.29, 0.14 * strength);
      tone(f * 2.49, t, 0.17, 0.075 * strength);
      tone(f * 3.22, t, 0.09, 0.034 * strength);
    } else if (type === 'mini') {
      [0, 2, 5].forEach((n, i) => bell(n, t + i * 0.055, 0.61));
    }
  }
  return { unlock, play, setVinyl };
}
