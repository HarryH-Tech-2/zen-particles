
declare const Hands: any;

export class HandTracker {
  private hands: any;
  private tension: number = 0.5;
  private posX: number = 0.5;
  private posY: number = 0.5;
  private active: boolean = false;
  private isProcessing: boolean = false;

  constructor() {
    if (typeof Hands === 'undefined') {
      console.error('MediaPipe Hands script not loaded');
      return;
    }

    this.hands = new Hands({
      locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/${file}`,
    });

    this.hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.6,
    });

    this.hands.onResults((results: any) => {
      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        
        // Track the center of the hand (middle finger MCP)
        const center = landmarks[9];
        this.posX = center.x;
        this.posY = center.y;

        // Use distance between wrist (0) and middle finger knuckle (9) as hand size reference
        const wrist = landmarks[0];
        const knuckle = landmarks[9];
        const handSize = Math.sqrt(
          Math.pow(wrist.x - knuckle.x, 2) + 
          Math.pow(wrist.y - knuckle.y, 2)
        );

        // Calculate "Openness" based on finger tip distances relative to hand size
        const fingerTips = [4, 8, 12, 16, 20];
        let avgDist = 0;
        fingerTips.forEach(idx => {
          const tip = landmarks[idx];
          const d = Math.sqrt(
            Math.pow(wrist.x - tip.x, 2) + 
            Math.pow(wrist.y - tip.y, 2)
          );
          avgDist += d;
        });
        
        avgDist /= fingerTips.length;
        
        // Normalize based on relative distance (typical range ~1.2 to ~3.5)
        const relativeDist = avgDist / (handSize || 0.1);
        const normalized = (relativeDist - 1.3) / 2.0;
        
        this.tension = Math.min(Math.max(normalized, 0), 1);
        this.active = true;
      } else {
        this.active = false;
      }
    });
  }

  async start(videoElement: HTMLVideoElement) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user"
        }
      });
      
      videoElement.srcObject = stream;
      
      return new Promise<void>((resolve) => {
        videoElement.onloadedmetadata = () => {
          videoElement.play();
          this.isProcessing = true;
          this.startProcessingLoop(videoElement);
          resolve();
        };
      });
    } catch (err) {
      console.error("Camera access failed:", err);
      throw err;
    }
  }

  private async startProcessingLoop(videoElement: HTMLVideoElement) {
    const process = async () => {
      if (!this.isProcessing) return;
      if (videoElement.readyState >= 2) {
        try {
          await this.hands.send({ image: videoElement });
        } catch (e) {}
      }
      requestAnimationFrame(process);
    };
    process();
  }

  getHandData() {
    return { 
      tension: this.tension, 
      active: this.active,
      position: { x: this.posX, y: this.posY }
    };
  }
}

export const handService = new HandTracker();
