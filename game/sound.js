// Sounds made on the spot: brush noise that follows the sweep, and a granite knock as loud as the hit.
export class Sound {
  wake() {
    if (this.audio) { this.audio.resume(); return; }
    const audio = this.audio = new AudioContext(), noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.out = audio.createGain(); this.out.gain.value = this.muted ? 0 : 0.5; this.out.connect(audio.destination);
    this.glide = this.hiss(noise, 'lowpass', 180); this.scrub = this.hiss(noise, 'bandpass', 3100);
  }

  hiss(noise, type, frequency) {
    const source = this.audio.createBufferSource(), filter = this.audio.createBiquadFilter(), gain = this.audio.createGain();
    Object.assign(source, { buffer: noise, loop: true }); filter.type = type; filter.frequency.value = frequency; gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.out); source.start();
    return gain.gain;
  }

  follow(speed, sweep, clock) {
    if (!this.audio) return;
    const now = this.audio.currentTime;
    this.glide.setTargetAtTime(Math.min(0.8, speed * 0.12), now, 0.08);
    this.scrub.setTargetAtTime(sweep * (0.17 + 0.12 * Math.sin(clock * 48)), now, 0.012);
  }

  knock(closing) {
    if (!this.audio) return;
    const now = this.audio.currentTime;
    for (const [frequency, long] of [[190, 0.18], [470, 0.09], [1130, 0.04]]) {
      const tone = this.audio.createOscillator(), gain = this.audio.createGain();
      tone.frequency.setValueAtTime(frequency, now); tone.frequency.exponentialRampToValueAtTime(frequency * 0.7, now + long);
      gain.gain.setValueAtTime(Math.min(0.6, 0.08 + closing * 0.12), now); gain.gain.exponentialRampToValueAtTime(0.001, now + long);
      tone.connect(gain).connect(this.out); tone.start(now); tone.stop(now + long);
    }
  }

  toggle() { this.muted = !this.muted; if (this.audio) this.out.gain.value = this.muted ? 0 : 0.5; }
}
