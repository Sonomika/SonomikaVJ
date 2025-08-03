import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store/store';

interface GlobalStrobeEffectProps {
  intensity?: number;
  speed?: number;
  color?: string;
  frequency?: number;
}

const GlobalStrobeEffect: React.FC<GlobalStrobeEffectProps> = ({
  intensity = 0.8,
  speed = 1,
  color = '#ffffff',
  frequency = 24 // 24fps strobe
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const { bpm } = useStore();

  // Create shader material for strobe effect
  const shaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        intensity: { value: intensity },
        color: { value: new THREE.Color(color) },
        speed: { value: speed },
        frequency: { value: frequency },
        bpm: { value: bpm }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform float intensity;
        uniform vec3 color;
        uniform float speed;
        uniform float frequency;
        uniform float bpm;
        varying vec2 vUv;
        
        void main() {
          vec2 uv = vUv;
          
          // Calculate strobe timing based on BPM
          float beatsPerSecond = bpm / 60.0;
          float strobePhase = mod(time * speed * beatsPerSecond, 1.0);
          
          // Create sharp strobe effect with longer flash duration
          float strobeIntensity = step(0.3, strobePhase) * intensity;
          
          // Add some variation based on frequency
          float frequencyMod = sin(time * speed * frequency * 3.14159 * 2.0) * 0.3 + 0.7;
          strobeIntensity *= frequencyMod;
          
          // Make the strobe more visible by increasing base intensity
          strobeIntensity = max(strobeIntensity, 0.1);
          
          // Apply color and intensity
          vec3 finalColor = color * strobeIntensity;
          float alpha = strobeIntensity;
          
          gl_FragColor = vec4(finalColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false
    });
  }, [intensity, color, speed, frequency, bpm]);

  // Update uniforms on each frame
  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.time.value = state.clock.elapsedTime;
      materialRef.current.uniforms.intensity.value = intensity;
      materialRef.current.uniforms.speed.value = speed;
      materialRef.current.uniforms.frequency.value = frequency;
      materialRef.current.uniforms.bpm.value = bpm;
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0, 0]}>
      <planeGeometry args={[4, 4]} />
      <shaderMaterial ref={materialRef} attach="material" {...shaderMaterial} />
    </mesh>
  );
};

export default GlobalStrobeEffect; 