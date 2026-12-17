import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { SlimePersonality } from '../data/personalities';

interface Slime3DProps {
  personality: SlimePersonality;
  introDropProgress?: number;
  reactionTick?: number;
  scrollVelocity?: number;
  onUserInteract?: (active: boolean) => void;
}

const BUBBLES = [
  { pos: [-0.36, 0.42, 0.48] as [number, number, number], r: 0.065, speed: 1.1 },
  { pos: [0.34, 0.56, 0.38] as [number, number, number], r: 0.085, speed: 0.9 },
  { pos: [0.58, 0.36, 0.32] as [number, number, number], r: 0.036, speed: 1.4 },
  { pos: [-0.52, -0.34, 0.46] as [number, number, number], r: 0.048, speed: 1.2 },
  { pos: [0.18, -0.44, 0.56] as [number, number, number], r: 0.032, speed: 1.5 },
];

export function Slime3D({
  personality,
  introDropProgress = 1,
  reactionTick = 0,
  scrollVelocity = 0,
  onUserInteract,
}: Slime3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const jellyRef = useRef<THREE.Mesh>(null);
  const faceRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const coreGlowRef = useRef<THREE.PointLight>(null);
  const bubbleRefs = useRef<(THREE.Mesh | null)[]>([]);

  const [hovered, setHovered] = useState(false);
  const isDragging = useRef(false);
  const dragStart = useRef(new THREE.Vector2());
  const dragTarget = useRef(new THREE.Vector2());
  const dragCurrent = useRef(new THREE.Vector2());

  const squashVel = useRef(0);
  const squashPos = useRef(0);
  const hopVel = useRef(0);
  const hopPos = useRef(0);
  const blinkTimer = useRef(2.4);
  const blinkAmount = useRef(0);

  const currentJellyColor = useRef(new THREE.Color(personality.jellyColor));
  const targetJellyColor = useRef(new THREE.Color(personality.jellyColor));
  const currentCoreColor = useRef(new THREE.Color(personality.coreColor));
  const targetCoreColor = useRef(new THREE.Color(personality.coreColor));
  const exprState = useRef({
    eyeScaleY: personality.expression.eyeScaleY,
    mouthCurve: personality.expression.mouthCurve,
    pupilScale: personality.expression.pupilScale,
    wobbleAmp: personality.expression.wobbleAmp,
    idleSpeed: personality.expression.idleSpeed,
  });

  useEffect(() => {
    targetJellyColor.current.set(personality.jellyColor);
    targetCoreColor.current.set(personality.coreColor);
    squashVel.current += 2.2;
  }, [personality]);

  useEffect(() => {
    if (reactionTick > 0) {
      squashVel.current += 3.6;
      hopVel.current += 2.8;
    }
  }, [reactionTick]);

  const shaderUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWobbleAmp: { value: 0.032 },
      uSquash: { value: 0 },
      uDrag: { value: new THREE.Vector2(0, 0) },
    }),
    []
  );

  const jellyMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(personality.jellyColor),
      transmission: 0.78,
      opacity: 1,
      transparent: true,
      roughness: 0.05,
      metalness: 0.0,
      ior: 1.42,
      thickness: 1.85,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      iridescence: 0.22,
      iridescenceIOR: 1.3,
      attenuationDistance: 1.5,
      attenuationColor: new THREE.Color(personality.coreColor),
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shaderUniforms.uTime;
      shader.uniforms.uWobbleAmp = shaderUniforms.uWobbleAmp;
      shader.uniforms.uSquash = shaderUniforms.uSquash;
      shader.uniforms.uDrag = shaderUniforms.uDrag;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         uniform float uWobbleAmp;
         uniform float uSquash;
         uniform vec2 uDrag;`
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         // Cute gumdrop dome silhouette: wide flat bottom, soft rounded top
         float normY = clamp((position.y + 1.15) / 2.3, 0.0, 1.0);
         float bottomSpread = mix(1.24, 0.86, pow(normY, 0.85));
         transformed.xz *= bottomSpread;
         if (position.y < -0.58) {
           transformed.y = mix(position.y, -0.78, 0.52);
         }

         float wave1 = sin(position.x * 2.5 + uTime * 2.2) * cos(position.y * 2.2 + uTime * 1.8);
         float wave2 = sin(position.z * 2.8 - uTime * 2.0) * 0.45;
         float ripple = (wave1 + wave2) * uWobbleAmp;
         transformed += normal * ripple;

         // Squash & stretch
         transformed.y *= (1.0 - uSquash * 0.26);
         float invScale = 1.0 + uSquash * 0.16;
         transformed.xz *= invScale;

         // Stretch toward drag vector
         float dragWeight = smoothstep(-0.7, 1.1, position.y + 0.3);
         transformed.x += uDrag.x * dragWeight * 0.45;
         transformed.y += uDrag.y * dragWeight * 0.45;`
      );
    };
    return mat;
  }, [shaderUniforms]);

  const bubbleMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        transmission: 0.92,
        transparent: true,
        opacity: 0.85,
        roughness: 0.04,
        ior: 1.33,
        clearcoat: 1.0,
      }),
    []
  );

  // Cute downward U-curve smile (◡)
  const mouthGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.145, 0.02, 0),
      new THREE.Vector3(0, -0.085, 0.02),
      new THREE.Vector3(0.145, 0.02, 0)
    );
    return new THREE.TubeGeometry(curve, 20, 0.022, 10, false);
  }, []);

  useEffect(() => {
    return () => {
      jellyMaterial.dispose();
      bubbleMaterial.dispose();
      mouthGeo.dispose();
    };
  }, [jellyMaterial, bubbleMaterial, mouthGeo]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    currentJellyColor.current.lerp(targetJellyColor.current, dt * 3.2);
    currentCoreColor.current.lerp(targetCoreColor.current, dt * 3.2);
    jellyMaterial.color.copy(currentJellyColor.current);
    jellyMaterial.attenuationColor.copy(currentCoreColor.current);
    if (coreGlowRef.current) {
      coreGlowRef.current.color.copy(currentCoreColor.current);
    }

    const ex = exprState.current;
    const targetEx = personality.expression;
    ex.eyeScaleY = THREE.MathUtils.lerp(ex.eyeScaleY, targetEx.eyeScaleY, dt * 4);
    ex.mouthCurve = THREE.MathUtils.lerp(ex.mouthCurve, targetEx.mouthCurve, dt * 4);
    ex.pupilScale = THREE.MathUtils.lerp(ex.pupilScale, targetEx.pupilScale, dt * 4);
    ex.wobbleAmp = THREE.MathUtils.lerp(ex.wobbleAmp, targetEx.wobbleAmp, dt * 4);
    ex.idleSpeed = THREE.MathUtils.lerp(ex.idleSpeed, targetEx.idleSpeed, dt * 4);

    // Spring physics
    squashVel.current += (-140 * squashPos.current - 11 * squashVel.current) * dt;
    squashPos.current += squashVel.current * dt;

    hopVel.current += (-120 * hopPos.current - 12 * hopVel.current) * dt;
    hopPos.current += hopVel.current * dt;

    if (!isDragging.current) {
      dragTarget.current.lerp(new THREE.Vector2(0, 0), dt * 6);
    }
    dragCurrent.current.lerp(dragTarget.current, dt * 10);

    // Natural blink
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkAmount.current = 1;
      blinkTimer.current = 2.8 + Math.random() * 2.2;
    }
    blinkAmount.current = Math.max(0, blinkAmount.current - dt * 6.5);
    const blinkFactor = 1 - Math.sin(blinkAmount.current * Math.PI) * 0.92;

    const hoverWobble = hovered ? 0.014 : 0;
    const scrollWobble = Math.min(Math.abs(scrollVelocity) * 0.0018, 0.025);
    shaderUniforms.uTime.value = t * (ex.idleSpeed * 0.65);
    shaderUniforms.uWobbleAmp.value = ex.wobbleAmp * 0.72 + hoverWobble + scrollWobble;
    shaderUniforms.uSquash.value = squashPos.current;
    shaderUniforms.uDrag.value.copy(dragCurrent.current);

    if (rootRef.current) {
      const targetRotY = state.pointer.x * 0.34 + dragCurrent.current.x * 0.25;
      const targetRotX = -state.pointer.y * 0.2 - dragCurrent.current.y * 0.2;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, dt * 5);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, dt * 5);

      const dropY = (1 - introDropProgress) * 3.8;
      const idleBob = Math.sin(t * ex.idleSpeed) * 0.05;
      rootRef.current.position.y = dropY + hopPos.current + idleBob + (hovered ? 0.05 : 0);
    }

    if (faceRef.current) {
      faceRef.current.position.x = THREE.MathUtils.lerp(
        faceRef.current.position.x,
        state.pointer.x * 0.075 + dragCurrent.current.x * 0.13,
        dt * 8
      );
      faceRef.current.position.y = THREE.MathUtils.lerp(
        faceRef.current.position.y,
        -0.02 + state.pointer.y * 0.055 + dragCurrent.current.y * 0.13 - squashPos.current * 0.16,
        dt * 8
      );
    }

    if (leftEyeRef.current && rightEyeRef.current) {
      const sy = Math.max(0.08, ex.eyeScaleY * blinkFactor);
      leftEyeRef.current.scale.set(ex.pupilScale, sy, 1);
      rightEyeRef.current.scale.set(ex.pupilScale, sy, 1);
    }

    if (mouthRef.current) {
      const curveScale = ex.mouthCurve >= 0 ? 0.85 + ex.mouthCurve : 0.45;
      mouthRef.current.scale.set(1, curveScale, 1);
    }

    // Gentle floating motion on tiny suspended jelly bubbles
    bubbleRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const b = BUBBLES[idx];
      mesh.position.y = b.pos[1] + Math.sin(t * b.speed + idx) * 0.03;
    });
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    isDragging.current = true;
    dragStart.current.set(e.pointer.x, e.pointer.y);
    squashVel.current += 4.2;
    hopVel.current += 2.0;
    onUserInteract?.(true);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isDragging.current) return;
    const dx = THREE.MathUtils.clamp((e.pointer.x - dragStart.current.x) * 1.6, -0.85, 0.85);
    const dy = THREE.MathUtils.clamp((e.pointer.y - dragStart.current.y) * 1.6, -0.85, 0.85);
    dragTarget.current.set(dx, dy);
  };

  const handlePointerUp = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    squashVel.current -= 3.2;
    onUserInteract?.(false);
  };

  return (
    <>
      <Sparkles
        count={36}
        scale={4.5}
        size={2.2}
        speed={0.4}
        opacity={0.58}
        color={personality.particleColor}
      />

      <Float speed={1.4} rotationIntensity={0.06} floatIntensity={0.14}>
        <group
          ref={rootRef}
          onPointerOver={() => {
            setHovered(true);
            document.body.style.cursor = 'grab';
          }}
          onPointerOut={() => {
            setHovered(false);
            handlePointerUp();
            document.body.style.cursor = 'auto';
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {/* Soft internal jelly glow */}
          <pointLight ref={coreGlowRef} intensity={3.2} distance={4.5} color={personality.coreColor} />

          {/* Tiny suspended air bubbles inside the jelly */}
          {BUBBLES.map((b, idx) => (
            <mesh
              key={idx}
              ref={(el) => {
                bubbleRefs.current[idx] = el;
              }}
              position={b.pos}
              material={bubbleMaterial}
            >
              <sphereGeometry args={[b.r, 16, 16]} />
            </mesh>
          ))}

          {/* Glossy translucent gumdrop jelly body */}
          <mesh ref={jellyRef} material={jellyMaterial} castShadow receiveShadow>
            <sphereGeometry args={[1.16, 64, 64]} />
          </mesh>

          {/* Cute Kawaii Face */}
          <group ref={faceRef} position={[0, -0.02, 1.05]}>
            {/* Left Glossy Eye + Dual Catchlights */}
            <group ref={leftEyeRef} position={[-0.31, 0.1, 0]}>
              <mesh>
                <sphereGeometry args={[0.115, 24, 24]} />
                <meshStandardMaterial color="#05070B" roughness={0.05} metalness={0.1} />
              </mesh>
              <mesh position={[-0.032, 0.044, 0.095]}>
                <sphereGeometry args={[0.036, 12, 12]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
              <mesh position={[0.035, -0.032, 0.095]}>
                <sphereGeometry args={[0.016, 10, 10]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </group>

            {/* Right Glossy Eye + Dual Catchlights */}
            <group ref={rightEyeRef} position={[0.31, 0.1, 0]}>
              <mesh>
                <sphereGeometry args={[0.115, 24, 24]} />
                <meshStandardMaterial color="#05070B" roughness={0.05} metalness={0.1} />
              </mesh>
              <mesh position={[-0.032, 0.044, 0.095]}>
                <sphereGeometry args={[0.036, 12, 12]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
              <mesh position={[0.035, -0.032, 0.095]}>
                <sphereGeometry args={[0.016, 10, 10]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </group>

            {/* Soft Rosy Cheek Blushes */}
            <mesh position={[-0.48, -0.06, -0.05]} scale={[1.35, 0.85, 0.2]}>
              <sphereGeometry args={[0.1, 16, 16]} />
              <meshBasicMaterial color="#FDA4AF" transparent opacity={0.38} />
            </mesh>
            <mesh position={[0.48, -0.06, -0.05]} scale={[1.35, 0.85, 0.2]}>
              <sphereGeometry args={[0.1, 16, 16]} />
              <meshBasicMaterial color="#FDA4AF" transparent opacity={0.38} />
            </mesh>

            {/* Cute Curved Smile */}
            <mesh ref={mouthRef} geometry={mouthGeo} position={[0, -0.05, 0.05]}>
              <meshStandardMaterial color="#070B14" roughness={0.18} />
            </mesh>
          </group>
        </group>
      </Float>
    </>
  );
}
