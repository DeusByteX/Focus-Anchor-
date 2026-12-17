import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { SlimePersonality } from '../data/personalities';

interface Slime3DProps {
  personality: SlimePersonality;
  introDropProgress?: number; // 0 -> 1 during loading intro
  reactionTick?: number;
  scrollVelocity?: number;
  onUserInteract?: (active: boolean) => void;
}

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
  const leftBrowRef = useRef<THREE.Mesh>(null);
  const rightBrowRef = useRef<THREE.Mesh>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const coreFocusRef = useRef<THREE.Mesh>(null);
  const coreShieldRef = useRef<THREE.Mesh>(null);
  const coreAnalyticsRef = useRef<THREE.Group>(null);
  const coreGuardianRef = useRef<THREE.Mesh>(null);
  const coreGlowRef = useRef<THREE.PointLight>(null);

  const [hovered, setHovered] = useState(false);
  const isDragging = useRef(false);
  const dragStart = useRef(new THREE.Vector2());
  const dragTarget = useRef(new THREE.Vector2());
  const dragCurrent = useRef(new THREE.Vector2());

  // Spring physics state
  const squashVel = useRef(0);
  const squashPos = useRef(0);
  const hopVel = useRef(0);
  const hopPos = useRef(0);
  const blinkTimer = useRef(2.4);
  const blinkAmount = useRef(0);

  // Smoothly interpolated personality colors & expression
  const currentJellyColor = useRef(new THREE.Color(personality.jellyColor));
  const targetJellyColor = useRef(new THREE.Color(personality.jellyColor));
  const currentCoreColor = useRef(new THREE.Color(personality.coreColor));
  const targetCoreColor = useRef(new THREE.Color(personality.coreColor));
  const exprState = useRef({
    eyeScaleY: personality.expression.eyeScaleY,
    browAngle: personality.expression.browAngle,
    mouthCurve: personality.expression.mouthCurve,
    pupilScale: personality.expression.pupilScale,
    wobbleAmp: personality.expression.wobbleAmp,
    idleSpeed: personality.expression.idleSpeed,
  });

  useEffect(() => {
    targetJellyColor.current.set(personality.jellyColor);
    targetCoreColor.current.set(personality.coreColor);
    // Subtle transform pulse on personality change
    squashVel.current += 2.2;
  }, [personality]);

  useEffect(() => {
    if (reactionTick > 0) {
      squashVel.current += 3.6;
      hopVel.current += 2.8;
    }
  }, [reactionTick]);

  // Custom shader uniforms for organic jelly deformation
  const shaderUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWobbleAmp: { value: 0.045 },
      uSquash: { value: 0 },
      uDrag: { value: new THREE.Vector2(0, 0) },
    }),
    []
  );

  const jellyMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(personality.jellyColor),
      transmission: 0.72,
      opacity: 1,
      transparent: true,
      roughness: 0.08,
      metalness: 0.02,
      ior: 1.38,
      thickness: 1.55,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 0.38,
      iridescenceIOR: 1.3,
      attenuationDistance: 1.8,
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
         float wave1 = sin(position.x * 2.8 + uTime * 2.3) * cos(position.y * 2.4 + uTime * 1.9);
         float wave2 = sin(position.z * 3.1 - uTime * 2.1) * 0.5;
         float ripple = (wave1 + wave2) * uWobbleAmp;
         transformed += normal * ripple;

         // Cute pear-like slime base + squash/stretch
         float baseFlatten = smoothstep(0.0, -1.15, position.y);
         transformed.xz *= (1.0 + baseFlatten * 0.16);
         transformed.y *= (1.0 - uSquash * 0.28);
         float invScale = 1.0 + uSquash * 0.18;
         transformed.xz *= invScale;

         // Stretch toward drag vector
         float dragWeight = smoothstep(-0.8, 1.15, position.y + 0.3);
         transformed.x += uDrag.x * dragWeight * 0.45;
         transformed.y += uDrag.y * dragWeight * 0.45;`
      );
    };
    return mat;
  }, [shaderUniforms]);

  useEffect(() => {
    return () => {
      jellyMaterial.dispose();
    };
  }, [jellyMaterial]);

  // Dynamic mouth curve geometry updated smoothly
  const mouthGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.14, 0, 0),
      new THREE.Vector3(0, 0.05, 0.02),
      new THREE.Vector3(0.14, 0, 0)
    );
    return new THREE.TubeGeometry(curve, 16, 0.022, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      mouthGeo.dispose();
    };
  }, [mouthGeo]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Interpolate colors
    currentJellyColor.current.lerp(targetJellyColor.current, dt * 3.2);
    currentCoreColor.current.lerp(targetCoreColor.current, dt * 3.2);
    jellyMaterial.color.copy(currentJellyColor.current);
    jellyMaterial.attenuationColor.copy(currentCoreColor.current);
    if (coreGlowRef.current) {
      coreGlowRef.current.color.copy(currentCoreColor.current);
    }

    // Interpolate expression
    const ex = exprState.current;
    const targetEx = personality.expression;
    ex.eyeScaleY = THREE.MathUtils.lerp(ex.eyeScaleY, targetEx.eyeScaleY, dt * 4);
    ex.browAngle = THREE.MathUtils.lerp(ex.browAngle, targetEx.browAngle, dt * 4);
    ex.mouthCurve = THREE.MathUtils.lerp(ex.mouthCurve, targetEx.mouthCurve, dt * 4);
    ex.pupilScale = THREE.MathUtils.lerp(ex.pupilScale, targetEx.pupilScale, dt * 4);
    ex.wobbleAmp = THREE.MathUtils.lerp(ex.wobbleAmp, targetEx.wobbleAmp, dt * 4);
    ex.idleSpeed = THREE.MathUtils.lerp(ex.idleSpeed, targetEx.idleSpeed, dt * 4);

    // Spring physics for squash & hop
    const k = 140;
    const damp = 11;
    squashVel.current += (-k * squashPos.current - damp * squashVel.current) * dt;
    squashPos.current += squashVel.current * dt;

    hopVel.current += (-120 * hopPos.current - 12 * hopVel.current) * dt;
    hopPos.current += hopVel.current * dt;

    // Drag spring
    if (!isDragging.current) {
      dragTarget.current.lerp(new THREE.Vector2(0, 0), dt * 6);
    }
    dragCurrent.current.lerp(dragTarget.current, dt * 10);

    // Natural blinking
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkAmount.current = 1;
      blinkTimer.current = 2.8 + Math.random() * 2.2;
    }
    blinkAmount.current = Math.max(0, blinkAmount.current - dt * 6.5);
    const blinkFactor = 1 - Math.sin(blinkAmount.current * Math.PI) * 0.9;

    // Update shader uniforms
    const hoverWobble = hovered ? 0.018 : 0;
    const scrollWobble = Math.min(Math.abs(scrollVelocity) * 0.002, 0.03);
    shaderUniforms.uTime.value = t * (ex.idleSpeed * 0.7);
    shaderUniforms.uWobbleAmp.value = ex.wobbleAmp + hoverWobble + scrollWobble;
    shaderUniforms.uSquash.value = squashPos.current;
    shaderUniforms.uDrag.value.copy(dragCurrent.current);

    // Root body cursor follow + intro drop
    if (rootRef.current) {
      const pointerX = state.pointer.x;
      const pointerY = state.pointer.y;
      const targetRotY = pointerX * 0.36 + dragCurrent.current.x * 0.25;
      const targetRotX = -pointerY * 0.22 - dragCurrent.current.y * 0.2;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetRotY,
        dt * 5
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        targetRotX,
        dt * 5
      );
      const dropY = (1 - introDropProgress) * 3.8;
      const idleBob = Math.sin(t * ex.idleSpeed) * 0.06;
      rootRef.current.position.y = dropY + hopPos.current + idleBob + (hovered ? 0.06 : 0);
    }

    // Face & eye tracking
    if (faceRef.current) {
      faceRef.current.position.x = THREE.MathUtils.lerp(
        faceRef.current.position.x,
        state.pointer.x * 0.08 + dragCurrent.current.x * 0.14,
        dt * 8
      );
      faceRef.current.position.y = THREE.MathUtils.lerp(
        faceRef.current.position.y,
        0.08 + state.pointer.y * 0.06 + dragCurrent.current.y * 0.14 - squashPos.current * 0.16,
        dt * 8
      );
    }

    if (leftEyeRef.current && rightEyeRef.current) {
      const sy = Math.max(0.08, ex.eyeScaleY * blinkFactor);
      leftEyeRef.current.scale.set(ex.pupilScale, sy, 1);
      rightEyeRef.current.scale.set(ex.pupilScale, sy, 1);
    }

    if (leftBrowRef.current && rightBrowRef.current) {
      leftBrowRef.current.rotation.z = -ex.browAngle;
      rightBrowRef.current.rotation.z = ex.browAngle;
    }

    if (mouthRef.current) {
      mouthRef.current.scale.y = ex.mouthCurve >= 0 ? 1 + ex.mouthCurve : -1;
    }

    // Personality-specific core animations
    if (coreFocusRef.current) {
      coreFocusRef.current.visible = personality.id === 'focus';
      coreFocusRef.current.rotation.z = t * 0.7;
      coreFocusRef.current.rotation.x = Math.sin(t * 0.6) * 0.35;
    }
    if (coreShieldRef.current) {
      coreShieldRef.current.visible = personality.id === 'shield';
      coreShieldRef.current.rotation.y = t * 0.8;
    }
    if (coreAnalyticsRef.current) {
      coreAnalyticsRef.current.visible = personality.id === 'analytics';
      coreAnalyticsRef.current.rotation.y = t * 1.1;
      coreAnalyticsRef.current.rotation.x = t * 0.7;
    }
    if (coreGuardianRef.current) {
      coreGuardianRef.current.visible = personality.id === 'guardian';
      coreGuardianRef.current.rotation.y = -t * 0.65;
      coreGuardianRef.current.rotation.z = t * 0.4;
    }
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
        count={42}
        scale={4.6}
        size={2.6}
        speed={0.45}
        opacity={0.65}
        color={personality.particleColor}
      />

      <Float speed={1.6} rotationIntensity={0.08} floatIntensity={0.18}>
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
          {/* Inner glowing core light */}
          <pointLight ref={coreGlowRef} intensity={2.6} distance={4.5} color={personality.coreColor} />

          {/* Personality-specific inner 3D cores */}
          <mesh ref={coreFocusRef}>
            <torusGeometry args={[0.42, 0.085, 18, 48]} />
            <meshStandardMaterial
              color={personality.coreColor}
              emissive={personality.coreColor}
              emissiveIntensity={1.2}
              roughness={0.2}
            />
          </mesh>

          <mesh ref={coreShieldRef}>
            <octahedronGeometry args={[0.48, 0]} />
            <meshStandardMaterial
              color={personality.coreColor}
              emissive={personality.coreColor}
              emissiveIntensity={1.1}
              roughness={0.25}
              metalness={0.3}
            />
          </mesh>

          <group ref={coreAnalyticsRef}>
            <mesh>
              <torusGeometry args={[0.44, 0.045, 14, 40]} />
              <meshStandardMaterial
                color={personality.coreColor}
                emissive={personality.coreColor}
                emissiveIntensity={1.3}
              />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0.4, 0]}>
              <torusGeometry args={[0.32, 0.04, 14, 40]} />
              <meshStandardMaterial
                color={personality.rimColor}
                emissive={personality.rimColor}
                emissiveIntensity={1.2}
              />
            </mesh>
          </group>

          <mesh ref={coreGuardianRef}>
            <icosahedronGeometry args={[0.46, 0]} />
            <meshStandardMaterial
              color={personality.coreColor}
              emissive={personality.coreColor}
              emissiveIntensity={1.25}
              roughness={0.18}
            />
          </mesh>

          {/* Glossy translucent outer jelly body */}
          <mesh ref={jellyRef} material={jellyMaterial} castShadow receiveShadow>
            <sphereGeometry args={[1.14, 64, 64]} />
          </mesh>

          {/* Cute Expressive 3D Face */}
          <group ref={faceRef} position={[0, 0.08, 1.03]}>
            {/* Left Eye */}
            <group ref={leftEyeRef} position={[-0.28, 0.1, 0]}>
              <mesh>
                <sphereGeometry args={[0.105, 24, 24]} />
                <meshStandardMaterial color="#070B14" roughness={0.1} />
              </mesh>
              <mesh position={[0.032, 0.04, 0.085]}>
                <sphereGeometry args={[0.032, 12, 12]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </group>

            {/* Right Eye */}
            <group ref={rightEyeRef} position={[0.28, 0.1, 0]}>
              <mesh>
                <sphereGeometry args={[0.105, 24, 24]} />
                <meshStandardMaterial color="#070B14" roughness={0.1} />
              </mesh>
              <mesh position={[0.032, 0.04, 0.085]}>
                <sphereGeometry args={[0.032, 12, 12]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </group>

            {/* Brows */}
            <mesh ref={leftBrowRef} position={[-0.28, 0.27, 0.02]}>
              <capsuleGeometry args={[0.02, 0.14, 6, 12]} />
              <meshStandardMaterial color="#070B14" />
            </mesh>
            <mesh ref={rightBrowRef} position={[0.28, 0.27, 0.02]}>
              <capsuleGeometry args={[0.02, 0.14, 6, 12]} />
              <meshStandardMaterial color="#070B14" />
            </mesh>

            {/* Mouth */}
            <mesh ref={mouthRef} geometry={mouthGeo} position={[0, -0.1, 0.03]}>
              <meshStandardMaterial color="#070B14" roughness={0.2} />
            </mesh>
          </group>
        </group>
      </Float>
    </>
  );
}
