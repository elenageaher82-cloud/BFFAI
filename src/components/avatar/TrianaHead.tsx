"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AvatarExpression } from "@/lib/avatarStore";

const EXPRESSION_COLOR: Record<AvatarExpression, string> = {
  neutral: "#57a668",
  listening: "#f4b942",
  thinking: "#8fc399",
  concerned: "#e08a45",
  priority: "#d9534f",
};

interface TrianaHeadProps {
  expression: AvatarExpression;
  mouthAmplitude: number;
  isSpeaking: boolean;
  isListening: boolean;
}

function Leaf({ angle, radius, speed, scale }: { angle: number; radius: number; speed: number; scale: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime() * speed + angle;
    ref.current.position.set(Math.cos(t) * radius, 1.55 + Math.sin(t * 1.3) * 0.08, Math.sin(t) * radius);
    ref.current.rotation.y = t;
  });
  return (
    <mesh ref={ref} scale={scale} castShadow>
      <coneGeometry args={[0.09, 0.22, 4]} />
      <meshStandardMaterial color="#328246" roughness={0.5} />
    </mesh>
  );
}

export function TrianaHead({ expression, mouthAmplitude, isSpeaking, isListening }: TrianaHeadProps) {
  const group = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Mesh>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const leftEyeLid = useRef<THREE.Mesh>(null);
  const rightEyeLid = useRef<THREE.Mesh>(null);
  const leftBrow = useRef<THREE.Mesh>(null);
  const rightBrow = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.PointLight>(null);

  const blinkState = useRef({ next: -1, progress: 0, blinking: false });
  const color = EXPRESSION_COLOR[expression];

  const targetColor = useMemo(() => new THREE.Color(color), [color]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (!group.current || !headRef.current || !mouthRef.current) return;

    // Breathing / idle bob
    const breathe = 1 + Math.sin(t * 1.4) * 0.012;
    group.current.scale.setScalar(breathe);
    group.current.position.y = Math.sin(t * 0.9) * 0.05;

    // Gentle head turn, more alert when listening
    const lookIntensity = isListening ? 0.18 : 0.08;
    group.current.rotation.y = Math.sin(t * 0.5) * lookIntensity;
    group.current.rotation.x = Math.sin(t * 0.35) * 0.04 + (expression === "concerned" || expression === "priority" ? 0.05 : 0);

    // Color transition
    const mat = headRef.current.material as THREE.MeshStandardMaterial;
    mat.color.lerp(targetColor, delta * 3);

    // Mouth: base gentle idle movement + speech-driven amplitude
    const idleMouth = 0.05 + Math.sin(t * 2) * 0.02;
    const amp = isSpeaking ? mouthAmplitude : idleMouth;
    mouthRef.current.scale.y = THREE.MathUtils.lerp(mouthRef.current.scale.y, 0.3 + amp * 1.6, delta * 12);
    mouthRef.current.scale.x = THREE.MathUtils.lerp(mouthRef.current.scale.x, 1 + amp * 0.3, delta * 12);

    // Blinking
    const b = blinkState.current;
    if (b.next < 0) b.next = 2 + Math.random() * 3;
    if (!b.blinking) {
      b.next -= delta;
      if (b.next <= 0) {
        b.blinking = true;
        b.progress = 0;
      }
    } else {
      b.progress += delta * 8;
      const closeAmount = Math.sin(Math.min(b.progress, Math.PI));
      if (leftEyeLid.current && rightEyeLid.current) {
        leftEyeLid.current.scale.y = 1 - closeAmount * 0.95;
        rightEyeLid.current.scale.y = 1 - closeAmount * 0.95;
      }
      if (b.progress >= Math.PI) {
        b.blinking = false;
        b.next = isListening ? 1.5 + Math.random() * 2 : 2.5 + Math.random() * 3;
      }
    }

    // Eyebrows: expression driven
    const browTilt =
      expression === "concerned" || expression === "priority" ? 0.35 : expression === "listening" ? -0.1 : 0.05;
    if (leftBrow.current) leftBrow.current.rotation.z = THREE.MathUtils.lerp(leftBrow.current.rotation.z, browTilt, delta * 4);
    if (rightBrow.current) rightBrow.current.rotation.z = THREE.MathUtils.lerp(rightBrow.current.rotation.z, -browTilt, delta * 4);

    if (glowRef.current) {
      const pulse = expression === "priority" ? 1.6 + Math.sin(t * 6) * 0.6 : 0.6;
      glowRef.current.intensity = THREE.MathUtils.lerp(glowRef.current.intensity, pulse, delta * 4);
      glowRef.current.color.lerp(targetColor, delta * 3);
    }
  });

  return (
    <group ref={group} position={[0, 0, 0]}>
      <pointLight ref={glowRef} position={[0, 0.3, 1.2]} intensity={0.6} distance={4} color={color} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[2, 3, 3]} intensity={0.9} castShadow />

      {/* Head */}
      <mesh ref={headRef} castShadow>
        <sphereGeometry args={[1, 48, 48]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.05} />
      </mesh>

      {/* Eyes */}
      {[-0.38, 0.38].map((x, i) => (
        <group key={x} position={[x, 0.18, 0.86]}>
          <mesh>
            <sphereGeometry args={[0.16, 24, 24]} />
            <meshStandardMaterial color="#fefdf9" roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial color="#1c2b20" roughness={0.1} />
          </mesh>
          <mesh
            ref={i === 0 ? leftEyeLid : rightEyeLid}
            position={[0, 0.12, 0.05]}
          >
            <sphereGeometry args={[0.17, 24, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={color} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Eyebrows */}
      <mesh ref={leftBrow} position={[-0.38, 0.42, 0.85]}>
        <boxGeometry args={[0.28, 0.055, 0.05]} />
        <meshStandardMaterial color="#1d532e" />
      </mesh>
      <mesh ref={rightBrow} position={[0.38, 0.42, 0.85]}>
        <boxGeometry args={[0.28, 0.055, 0.05]} />
        <meshStandardMaterial color="#1d532e" />
      </mesh>

      {/* Mouth */}
      <mesh ref={mouthRef} position={[0, -0.42, 0.9]}>
        <capsuleGeometry args={[0.05, 0.28, 4, 12]} />
        <meshStandardMaterial color="#8b3a2f" roughness={0.5} />
      </mesh>

      {/* Leaf crown accessory */}
      <Leaf angle={0} radius={0.55} speed={0.25} scale={1} />
      <Leaf angle={2.1} radius={0.55} speed={0.25} scale={0.85} />
      <Leaf angle={4.2} radius={0.55} speed={0.25} scale={0.7} />
    </group>
  );
}
