export type SoundEffect =
  | 'move'
  | 'capture'
  | 'check'
  | 'promote'
  | 'solved'
  | 'error'
  | 'setup';

class ChessAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playWoodTap(ctx: AudioContext, freq: number, gainPeak: number, duration: number, startOffset = 0): void {
    const now = ctx.currentTime + startOffset;

    // Warm resonant body
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(45, freq * 0.42), now + duration);

    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(gainPeak, now + 0.004);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);

    // Subtle percussive attack transient
    const bufferLen = Math.max(1, Math.floor(ctx.sampleRate * 0.025));
    const buffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferLen * 0.25));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 3.2, now);
    filter.Q.setValueAtTime(1.4, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(gainPeak * 0.45, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    gainPeak: number,
    duration: number,
    startOffset = 0,
    type: OscillatorType = 'sine',
  ): void {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(effect: SoundEffect): void {
    const ctx = this.getContext();
    if (!ctx) return;

    switch (effect) {
      case 'setup':
        this.playWoodTap(ctx, 185, 0.14, 0.065);
        break;
      case 'move':
        this.playWoodTap(ctx, 215, 0.18, 0.07);
        break;
      case 'capture':
        this.playWoodTap(ctx, 270, 0.22, 0.085);
        this.playWoodTap(ctx, 145, 0.14, 0.06, 0.022);
        break;
      case 'check':
        this.playWoodTap(ctx, 240, 0.18, 0.075);
        this.playTone(ctx, 660, 0.08, 0.16, 0.01, 'triangle');
        this.playTone(ctx, 880, 0.05, 0.18, 0.035, 'sine');
        break;
      case 'promote':
        this.playWoodTap(ctx, 240, 0.16, 0.07);
        this.playTone(ctx, 523.25, 0.08, 0.14, 0.02, 'sine');
        this.playTone(ctx, 783.99, 0.09, 0.2, 0.08, 'sine');
        break;
      case 'solved':
        // Warm rising major chord chime (C5 -> E5 -> G5 -> C6)
        this.playTone(ctx, 523.25, 0.09, 0.22, 0.0, 'sine');
        this.playTone(ctx, 659.25, 0.09, 0.24, 0.075, 'sine');
        this.playTone(ctx, 783.99, 0.1, 0.28, 0.15, 'sine');
        this.playTone(ctx, 1046.5, 0.07, 0.34, 0.22, 'triangle');
        break;
      case 'error':
        // Soft low double wood knock
        this.playTone(ctx, 175, 0.12, 0.11, 0, 'triangle');
        this.playTone(ctx, 138, 0.13, 0.15, 0.075, 'triangle');
        break;
    }
  }
}

export const chessAudio = new ChessAudioEngine();
