
export enum ParticleTemplate {
  HEART = 'Heart',
  FLOWER = 'Flower',
  SATURN = 'Saturn',
  BUDDHA = 'Buddha',
  FIREWORKS = 'Fireworks',
  SPHERE = 'Sphere'
}

export interface InputData {
  handTension: number; // 0 (closed) to 1 (open)
  audioVolume: number; // 0 to 1
  isBeat: boolean;
  handPosition: { x: number; y: number }; // 0 to 1
}

export interface AppState {
  template: ParticleTemplate;
  color: string;
  isReady: boolean;
  error?: string;
}
