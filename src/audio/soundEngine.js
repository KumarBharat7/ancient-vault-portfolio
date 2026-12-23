/**
 * Soothing procedural Web Audio API soundscape & situational foley engine.
 * Uses softly filtered organic noise, wood/paper transients, and warm low harmonics
 * (zero harsh high-pitched "ting" tones).
 */
class VaultSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambientNodes = null;
    this.muted = false;
    this.unlocked = false;
    this.visibilityHandler = null;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.78;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended' && !this.muted) {
      this.ctx.resume().catch(() => { });
    }
    return this.ctx;
  }

  unlock(initialLitCount = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;
    this.startAmbient(initialLitCount);
    if (!this.visibilityHandler && typeof document !== 'undefined') {
      this.visibilityHandler = () => {
        if (!this.ctx || this.muted) return;
        if (document.hidden && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => { });
        } else if (!document.hidden && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => { });
        }
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);
    }
  }

  setMuted(mute) {
    this.muted = Boolean(mute);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.78, now);
    }
    if (this.muted) {
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => { });
      }
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => { });
    }
  }

  dispose() {
    if (this.visibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.initialMusicTimeout) {
      clearTimeout(this.initialMusicTimeout);
      this.initialMusicTimeout = null;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => { });
    }
    this.ctx = null;
    this.masterGain = null;
    this.ambientNodes = null;
  }

  createNoiseBuffer(duration = 1.0) {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Smooth brown-pink noise for warm, non-harsh air & parchment textures
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.045) * 2.1;
    }
    return buffer;
  }

  createCrackleBuffer(duration = 3.0) {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const rnd = Math.random();
      const spark = rnd > 0.9992 ? (Math.random() * 2 - 1) * 0.2 : 0;
      const bed = (Math.random() * 2 - 1) * 0.008;
      lp = lp * 0.8 + (bed + spark) * 0.2;
      data[i] = lp;
    }
    return buffer;
  }

  startAmbient(litCount = 0) {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientNodes) return;
    const now = ctx.currentTime;

    // 1. Ultra-soft distant sanctuary air (never noisy)
    const breezeSrc = ctx.createBufferSource();
    breezeSrc.buffer = this.createNoiseBuffer(4.0);
    breezeSrc.loop = true;

    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.value = 145;
    breezeFilter.Q.value = 0.6;

    const breezeLfo = ctx.createOscillator();
    const breezeLfoGain = ctx.createGain();
    breezeLfo.frequency.value = 0.07;
    breezeLfoGain.gain.value = 32;
    breezeLfo.connect(breezeLfoGain);
    breezeLfoGain.connect(breezeFilter.frequency);

    const breezeGain = ctx.createGain();
    breezeGain.gain.setValueAtTime(0.0001, now);
    breezeGain.gain.linearRampToValueAtTime(0.016, now + 2.2);

    breezeSrc.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(this.masterGain);
    breezeSrc.start(now);
    breezeLfo.start(now);

    // 2. Soft low tanpura root drone (D2 + A2)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 185;

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.0001, now);

    const freqs = [73.42, 110.0];
    const oscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.value = idx === 1 ? 0.3 : 0.48;
      osc.connect(g);
      g.connect(droneFilter);
      osc.start(now);
      return osc;
    });

    droneFilter.connect(droneGain);
    droneGain.connect(this.masterGain);

    const padLfo = ctx.createOscillator();
    const padLfoGain = ctx.createGain();
    padLfo.frequency.value = 0.055;
    padLfoGain.gain.value = 0.005;
    padLfo.connect(padLfoGain);
    padLfoGain.connect(droneGain.gain);
    padLfo.start(now);

    // 3. Very low cozy background fire warmth (softened so it never sounds like static)
    const crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = this.createCrackleBuffer(3.5);
    crackleSrc.loop = true;

    const crackleFilter = ctx.createBiquadFilter();
    crackleFilter.type = 'bandpass';
    crackleFilter.frequency.value = 720;
    crackleFilter.Q.value = 1.1;

    const crackleGain = ctx.createGain();
    crackleGain.gain.setValueAtTime(0.0001, now);

    crackleSrc.connect(crackleFilter);
    crackleFilter.connect(crackleGain);
    crackleGain.connect(this.masterGain);
    crackleSrc.start(now);

    this.ambientNodes = {
      breezeSrc,
      breezeLfo,
      breezeGain,
      oscs,
      padLfo,
      droneGain,
      crackleSrc,
      crackleGain
    };

    // 4. Slow, soothing Prince-of-Persia / Temple-Run style mystic background music
    this.startSoothingMusic();

    this.setAmbientWarmth(litCount);
  }

  createStoneReverb(duration = 2.4) {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.6);
        const white = (Math.random() * 2 - 1) * decay;
        lp = lp * 0.68 + white * 0.32;
        data[i] = lp * 0.55;
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  startSoothingMusic() {
    if (!this.ctx || this.musicTimer) return;
    const ctx = this.ctx;

    const oudFilter = ctx.createBiquadFilter();
    oudFilter.type = 'lowpass';
    oudFilter.frequency.value = 600;

    const fluteFilter = ctx.createBiquadFilter();
    fluteFilter.type = 'lowpass';
    fluteFilter.frequency.value = 740;

    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.068;

    const reverb = this.createStoneReverb(2.5);
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.34;

    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.44;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;

    oudFilter.connect(musicBus);
    fluteFilter.connect(musicBus);
    musicBus.connect(this.masterGain);
    musicBus.connect(reverb);
    reverb.connect(reverbGain);
    reverbGain.connect(this.masterGain);
    musicBus.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(this.masterGain);

    // D Hijaz / Phrygian Dominant with natural phrasing rests
    const oudPattern = [
      146.83, 220.0, 185.0, null,
      155.56, 146.83, 185.0, null,
      146.83, 220.0, 233.08, 220.0,
      196.0, 185.0, 155.56, null
    ];

    const fluteMotif = [
      293.66, null, 233.08, 220.0,
      null, 196.0, 185.0, null,
      220.0, null, 185.0, 155.56,
      146.83, null, null, null
    ];

    let step = 0;

    const playPluckedOud = (freq, now) => {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq * 0.5, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.4, now + 0.035);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 1.6);

      osc.connect(env);
      sub.connect(env);
      env.connect(oudFilter);
      osc.start(now);
      sub.start(now);
      osc.stop(now + 1.7);
      sub.stop(now + 1.7);
    };

    const playTempleFlute = (freq, now) => {
      const osc = ctx.createOscillator();
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const env = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      vib.frequency.value = 4.2;
      vibGain.gain.value = 2.2;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.3, now + 0.44);
      env.gain.exponentialRampToValueAtTime(0.0008, now + 2.4);

      osc.connect(env);
      env.connect(fluteFilter);
      osc.start(now);
      vib.start(now);
      osc.stop(now + 2.5);
      vib.stop(now + 2.5);
    };

    const tickMusic = () => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = step % oudPattern.length;
      step += 1;

      const oudFreq = oudPattern[idx];
      if (oudFreq) {
        playPluckedOud(oudFreq, now);
      }
      const fluteFreq = fluteMotif[idx];
      if (fluteFreq) {
        playTempleFlute(fluteFreq, now + 0.08);
      }
    };

    this.initialMusicTimeout = setTimeout(tickMusic, 450);
    this.musicTimer = setInterval(tickMusic, 1150);
  }

  setAmbientWarmth(litCount = 0) {
    if (!this.ambientNodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    const droneTarget = litCount === 0 ? 0.018 : litCount === 1 ? 0.028 : 0.038;
    const crackleTarget = litCount === 0 ? 0.0001 : litCount === 1 ? 0.012 : 0.022;

    this.ambientNodes.droneGain.gain.setTargetAtTime(droneTarget, now, 0.9);
    this.ambientNodes.crackleGain.gain.setTargetAtTime(crackleTarget, now, 0.7);
  }

  playSealClick() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Warm tactile stone / wax stamp tap
    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(125, now);
    body.frequency.exponentialRampToValueAtTime(48, now + 0.09);
    bGain.gain.setValueAtTime(0.18, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    body.connect(bGain);
    bGain.connect(this.masterGain);
    body.start(now);
    body.stop(now + 0.11);
  }

  playChestOpen() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Soft antique brass latch release
    const latch = ctx.createBufferSource();
    latch.buffer = this.createNoiseBuffer(0.09);
    const lFilter = ctx.createBiquadFilter();
    lFilter.type = 'bandpass';
    lFilter.frequency.value = 620;
    lFilter.Q.value = 3.0;
    const lGain = ctx.createGain();
    lGain.gain.setValueAtTime(0.14, now);
    lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    latch.connect(lFilter);
    lFilter.connect(lGain);
    lGain.connect(this.masterGain);
    latch.start(now);

    // 2. Heavy aged teakwood hinge creak
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.95);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 5.5;
    filter.frequency.setValueAtTime(125, now + 0.06);
    filter.frequency.exponentialRampToValueAtTime(290, now + 0.48);
    filter.frequency.exponentialRampToValueAtTime(135, now + 0.9);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now + 0.05);
    nGain.gain.linearRampToValueAtTime(0.2, now + 0.24);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now + 0.05);

    // 3. Deep warm soothing harmonic bloom (D3 + A3 + D4 + F#4, softly low-passed for chest awakening)
    const freqs = [146.83, 220.0, 293.66, 369.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + 0.24 + idx * 0.09);
      lpf.type = 'lowpass';
      lpf.frequency.value = idx >= 2 ? 480 : 320;
      g.gain.setValueAtTime(0.0001, now + 0.24 + idx * 0.09);
      g.gain.linearRampToValueAtTime(idx >= 2 ? 0.055 : 0.078, now + 0.62 + idx * 0.09);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.9);
      osc.connect(lpf);
      lpf.connect(g);
      g.connect(this.masterGain);
      osc.start(now + 0.23 + idx * 0.09);
      osc.stop(now + 3.05);
    });
  }

  playChestClose() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    const gain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(115, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.24);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    thud.connect(gain);
    gain.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.28);
  }

  playScrollHover() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Gentle dry parchment whisper (no metallic ting)
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.08);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(1350, now + 0.07);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
  }

  playScrollStep() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Soft wooden roller turn + subtle paper glide
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.09);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.08);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.055, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
  }

  playScrollUnroll() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Long, soothing parchment unroll rustle + soft wood spool friction
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.75);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.3;
    filter.frequency.setValueAtTime(480, now);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.34);
    filter.frequency.exponentialRampToValueAtTime(580, now + 0.72);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
  }

  playScrollClose() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.45);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.5;
    filter.frequency.setValueAtTime(1250, now);
    filter.frequency.exponentialRampToValueAtTime(460, now + 0.42);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
  }

  playWispFlight() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Silky warm flame-wisp air glide
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.55);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.0;
    filter.frequency.setValueAtTime(175, now);
    filter.frequency.exponentialRampToValueAtTime(560, now + 0.48);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
  }

  playDiyaIgnite(litCount = 1) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // 1. Warm natural flame catch ("fwoom") — no shrill ping
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.55);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.15;
    filter.frequency.setValueAtTime(150, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.12);
    filter.frequency.exponentialRampToValueAtTime(210, now + 0.5);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.22, now + 0.06);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);

    // 2. Soft low flame thump
    const puff = ctx.createOscillator();
    const pGain = ctx.createGain();
    puff.type = 'sine';
    puff.frequency.setValueAtTime(105, now);
    puff.frequency.exponentialRampToValueAtTime(54, now + 0.16);
    pGain.gain.setValueAtTime(0.14, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    puff.connect(pGain);
    pGain.connect(this.masterGain);
    puff.start(now);
    puff.stop(now + 0.19);

    // 3. When both diyas ignite, add a warm, soothing low sanctuary bowl swell
    if (litCount >= 2) {
      [146.83, 220.0].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const lpf = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + 0.08);
        lpf.type = 'lowpass';
        lpf.frequency.value = 300;
        g.gain.setValueAtTime(0.0001, now + 0.08 + idx * 0.08);
        g.gain.linearRampToValueAtTime(0.065, now + 0.55 + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 2.5);
        osc.connect(lpf);
        lpf.connect(g);
        g.connect(this.masterGain);
        osc.start(now + 0.07 + idx * 0.08);
        osc.stop(now + 2.65);
      });
    }
  }

  playDiyaExtinguish() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Sweeping temple wind gust blowing out the flame
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.8);

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.Q.value = 1.2;
    windFilter.frequency.setValueAtTime(145, now);
    windFilter.frequency.exponentialRampToValueAtTime(680, now + 0.25);
    windFilter.frequency.exponentialRampToValueAtTime(160, now + 0.76);

    const airLow = ctx.createBiquadFilter();
    airLow.type = 'lowpass';
    airLow.frequency.value = 1250;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.78);

    noise.connect(windFilter);
    windFilter.connect(airLow);
    airLow.connect(g);
    g.connect(this.masterGain);
    noise.start(now);
  }

  playSecretBoxOpen() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Soft wooden relic-box slide + gentle brass click + warm harmonic awakening
    const slide = ctx.createBufferSource();
    slide.buffer = this.createNoiseBuffer(0.32);
    const sFilter = ctx.createBiquadFilter();
    sFilter.type = 'bandpass';
    sFilter.frequency.setValueAtTime(320, now);
    sFilter.frequency.exponentialRampToValueAtTime(540, now + 0.25);
    sFilter.Q.value = 2.4;
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.001, now);
    sGain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    slide.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(this.masterGain);
    slide.start(now);

    [220.0, 293.66].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + 0.1 + idx * 0.09);
      g.gain.setValueAtTime(0.0001, now + 0.1 + idx * 0.09);
      g.gain.linearRampToValueAtTime(0.06, now + 0.22 + idx * 0.09);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + 0.09 + idx * 0.09);
      osc.stop(now + 1.45);
    });
  }

  playSecretBoxClose() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    const g = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(140, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.18);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    thud.connect(g);
    g.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.22);
  }

  playKeyTurn(unlocking = true) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    // Two-stage antique brass lock-tumbler clicks + heavy bolt slide
    const clicks = unlocking ? [0, 0.16] : [0, 0.18];
    clicks.forEach((offset, i) => {
      const n = ctx.createBufferSource();
      n.buffer = this.createNoiseBuffer(0.07);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = unlocking ? 680 + i * 160 : 540 - i * 120;
      bp.Q.value = 3.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.065);
      n.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      n.start(now + offset);

      const clunk = ctx.createOscillator();
      const cg = ctx.createGain();
      clunk.type = 'triangle';
      clunk.frequency.setValueAtTime(unlocking ? 185 + i * 45 : 175 - i * 35, now + offset);
      clunk.frequency.exponentialRampToValueAtTime(75, now + offset + 0.09);
      cg.gain.setValueAtTime(0.13, now + offset);
      cg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.095);
      clunk.connect(cg);
      cg.connect(this.masterGain);
      clunk.start(now + offset);
      clunk.stop(now + offset + 0.1);
    });
  }
}

export const soundEngine = new VaultSoundEngine();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    soundEngine.dispose();
  });
}
