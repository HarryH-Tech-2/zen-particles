
import * as THREE from 'three';
import { ParticleTemplate } from '../types';

export const getTemplatePosition = (i: number, total: number, template: ParticleTemplate): THREE.Vector3 => {
  const v = new THREE.Vector3();
  const t = (i / total) * Math.PI * 2;
  const phi = Math.acos(1 - 2 * (i / total));
  const theta = Math.sqrt(total * Math.PI) * phi;

  switch (template) {
    case ParticleTemplate.HEART:
      const angle = (i / total) * Math.PI * 2;
      v.x = 16 * Math.pow(Math.sin(angle), 3);
      v.y = 13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle);
      v.z = (Math.random() - 0.5) * 5;
      v.multiplyScalar(0.5);
      break;

    case ParticleTemplate.FLOWER:
      const petalCount = 6;
      const r = 10 * Math.sin(petalCount * t);
      v.x = r * Math.cos(t);
      v.y = r * Math.sin(t);
      v.z = (Math.random() - 0.5) * 2;
      break;

    case ParticleTemplate.SATURN:
      if (i < total * 0.6) {
        // Sphere
        v.x = 8 * Math.sin(phi) * Math.cos(theta);
        v.y = 8 * Math.sin(phi) * Math.sin(theta);
        v.z = 8 * Math.cos(phi);
      } else {
        // Ring
        const ringT = Math.random() * Math.PI * 2;
        const ringR = 12 + Math.random() * 4;
        v.x = ringR * Math.cos(ringT);
        v.y = (Math.random() - 0.5) * 0.5;
        v.z = ringR * Math.sin(ringT);
      }
      break;

    case ParticleTemplate.BUDDHA:
        // Stylized meditative silhouette
        const part = i / total;
        if (part < 0.2) { // Head
            const hPhi = Math.random() * Math.PI * 2;
            const hTheta = Math.random() * Math.PI;
            v.x = 2 * Math.sin(hTheta) * Math.cos(hPhi);
            v.y = 12 + 2 * Math.sin(hTheta) * Math.sin(hPhi);
            v.z = 2 * Math.cos(hTheta);
        } else if (part < 0.5) { // Body
            const bPhi = Math.random() * Math.PI * 2;
            const bY = Math.random() * 8 + 4;
            const bR = 4 - (bY - 4) * 0.3;
            v.x = bR * Math.cos(bPhi);
            v.y = bY;
            v.z = bR * Math.sin(bPhi);
        } else { // Base/Legs (Lotus position)
            const lPhi = Math.random() * Math.PI * 2;
            const lR = 7 + Math.random() * 2;
            v.x = lR * Math.cos(lPhi);
            v.y = Math.random() * 4;
            v.z = lR * Math.sin(lPhi);
        }
        v.y -= 6;
        break;

    case ParticleTemplate.FIREWORKS:
      const speed = 15;
      const fPhi = Math.random() * Math.PI * 2;
      const fTheta = Math.random() * Math.PI;
      v.x = speed * Math.sin(fTheta) * Math.cos(fPhi);
      v.y = speed * Math.sin(fTheta) * Math.sin(fPhi);
      v.z = speed * Math.cos(fTheta);
      break;

    case ParticleTemplate.SPHERE:
    default:
      v.x = 10 * Math.sin(phi) * Math.cos(theta);
      v.y = 10 * Math.sin(phi) * Math.sin(theta);
      v.z = 10 * Math.cos(phi);
      break;
  }
  return v;
};
