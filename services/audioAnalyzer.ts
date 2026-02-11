
export class AudioAnalyzer {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private dataArray: Uint8Array | null = null;
  private lastVolume: number = 0;

  async init(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    } catch (err) {
      console.error("Audio initialization failed:", err);
      throw err;
    }
  }

  getMetrics() {
    if (!this.analyser || !this.dataArray) return { volume: 0, isBeat: false };

    this.analyser.getByteFrequencyData(this.dataArray);
    
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i];
    }
    const volume = (sum / this.dataArray.length) / 255;
    
    // Simple beat detection: sudden spike in low frequencies
    const lowFreqSum = this.dataArray[0] + this.dataArray[1] + this.dataArray[2];
    const avgLowFreq = lowFreqSum / 3 / 255;
    const isBeat = avgLowFreq > 0.6 && (avgLowFreq - this.lastVolume > 0.1);
    
    this.lastVolume = avgLowFreq;
    
    return { volume, isBeat };
  }
}

export const audioService = new AudioAnalyzer();
