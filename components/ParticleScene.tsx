
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ParticleTemplate, InputData } from '../types';
import { PARTICLE_COUNT, HAND_SMOOTHING } from '../constants';
import { getTemplatePosition } from '../services/particleGenerator';

interface ParticleSceneProps {
  template: ParticleTemplate;
  color: string;
  inputData: InputData;
}

const ParticleScene: React.FC<ParticleSceneProps> = ({ template, color, inputData }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  
  // Refs for animation state to avoid closure traps
  const inputRef = useRef<InputData>(inputData);
  const targetPositions = useRef<Float32Array>(new Float32Array(PARTICLE_COUNT * 3));
  const smoothedTension = useRef<number>(0.5);
  const smoothedRotation = useRef({ x: 0, y: 0 });

  // Keep inputRef sync'd with latest props
  useEffect(() => {
    inputRef.current = inputData;
  }, [inputData]);

  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 30;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const pos = getTemplatePosition(i, PARTICLE_COUNT, ParticleTemplate.SPHERE);
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      // Initialize targets
      targetPositions.current[i * 3] = pos.x;
      targetPositions.current[i * 3 + 1] = pos.y;
      targetPositions.current[i * 3 + 2] = pos.z;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const material = new THREE.PointsMaterial({
      size: 0.15,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      color: new THREE.Color(color)
    });

    const points = new THREE.Points(geometry, material);
    group.add(points);
    pointsRef.current = points;

    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);

      if (pointsRef.current && rendererRef.current && groupRef.current) {
        const positionsAttr = pointsRef.current.geometry.attributes.position;
        const posArray = positionsAttr.array as Float32Array;
        const currentInput = inputRef.current;
        
        // Smooth input tension
        smoothedTension.current += (currentInput.handTension - smoothedTension.current) * HAND_SMOOTHING;
        
        // Map hand position to rotation
        // Flip X because the camera is mirrored
        const targetRotY = (0.5 - currentInput.handPosition.x) * Math.PI * 1.5;
        const targetRotX = (currentInput.handPosition.y - 0.5) * Math.PI * 0.8;

        smoothedRotation.current.y += (targetRotY - smoothedRotation.current.y) * 0.1;
        smoothedRotation.current.x += (targetRotX - smoothedRotation.current.x) * 0.1;

        groupRef.current.rotation.y = smoothedRotation.current.y;
        groupRef.current.rotation.x = smoothedRotation.current.x;

        // Dynamics calculation
        const baseScale = 0.4 + (smoothedTension.current * 2.2);
        const audioBoost = 1.0 + (currentInput.audioVolume * 1.5);
        const beatPulse = currentInput.isBeat ? 1.15 : 1.0;
        const finalScale = baseScale * audioBoost * beatPulse;

        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          
          // Morphing logic
          posArray[i3] += (targetPositions.current[i3] * finalScale - posArray[i3]) * 0.12;
          posArray[i3+1] += (targetPositions.current[i3+1] * finalScale - posArray[i3+1]) * 0.12;
          posArray[i3+2] += (targetPositions.current[i3+2] * finalScale - posArray[i3+2]) * 0.12;

          // Jitter logic
          if (currentInput.audioVolume > 0.05) {
             const j = currentInput.audioVolume * (currentInput.isBeat ? 1.5 : 0.6);
             posArray[i3] += (Math.random() - 0.5) * j;
             posArray[i3+1] += (Math.random() - 0.5) * j;
             posArray[i3+2] += (Math.random() - 0.5) * j;
          }
        }

        positionsAttr.needsUpdate = true;
        
        // Subtle auto-rotation additive
        pointsRef.current.rotation.y += 0.002;

        rendererRef.current.render(scene, camera);
      }
    };
    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
    };
  }, []);

  // Sync Color
  useEffect(() => {
    if (pointsRef.current) {
      (pointsRef.current.material as THREE.PointsMaterial).color.set(color);
    }
  }, [color]);

  // Sync Template
  useEffect(() => {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const pos = getTemplatePosition(i, PARTICLE_COUNT, template);
      targetPositions.current[i * 3] = pos.x;
      targetPositions.current[i * 3 + 1] = pos.y;
      targetPositions.current[i * 3 + 2] = pos.z;
    }
  }, [template]);

  return <div ref={containerRef} className="fixed inset-0 pointer-events-none z-0" />;
};

export default ParticleScene;
