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
  isSplit?: boolean;
  isMerging?: boolean;
  onSplit?: () => void;
}

const BUBBLES = [
  { pos: [-0.36, 0.42, 0.48] as [number, number, number], r: 0.06, speed: 1.1 },
  { pos: [0.34, 0.56, 0.38] as [number, number, number], r: 0.075, speed: 0.9 },
  { pos: [0.55, 0.34, 0.32] as [number, number, number], r: 0.034, speed: 1.4 },
  { pos: [-0.48, -0.32, 0.44] as [number, number, number], r: 0.045, speed: 1.2 },
  { pos: [0.18, -0.4, 0.52] as [number, number, number], r: 0.03, speed: 1.5 },
];

interface SingleSlimeProps {
  personality: SlimePersonality;
  baseX: number;
  baseScale: number;
  introDropProgress: number;
  reactionTick: number;
  scrollVelocity: number;
  canSplit: boolean;
  onSplit?: () => void;
  onUserInteract?: (active: boolean) => void;
  initialPopImpulse?: number;
  initialScale?: number;
  initialDragX?: number;
}

function SingleSlime({
  personality,
  baseX,
  baseScale,
  introDropProgress,
  reactionTick,
  scrollVelocity,
  canSplit,
  onSplit,
  onUserInteract,
  initialPopImpulse = 0,
  initialScale,
  initialDragX = 0,
}: SingleSlimeProps) {
  const rootRef = useRef<THREE.Group>(null);
  const faceRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const accessoryRef = useRef<THREE.Group>(null);
  const coreGlowRef = useRef<THREE.PointLight>(null);
  const bubbleRefs = useRef<(THREE.Mesh | null)[]>([]);

  const [hovered, setHovered] = useState(false);
  const isDragging = useRef(false);
  const dragStartScreen = useRef({ x: 0, y: 0 });
  const dragTarget = useRef(new THREE.Vector2(0, 0));
  const dragCurrent = useRef(new THREE.Vector2(initialDragX, 0));
  const splitTriggered = useRef(false);

  const squashVel = useRef(initialPopImpulse);
  const squashPos = useRef(0);
  const hopVel = useRef(initialPopImpulse * 0.6);
  const hopPos = useRef(0);
  const posX = useRef(baseX * 0.14);
  const posXVel = useRef(0);
  const scaleCurrent = useRef(initialScale ?? baseScale);
  const blinkTimer = useRef(2.2 + Math.random() * 1.5);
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
    squashVel.current = Math.min(squashVel.current + 1.8, 5);
  }, [personality]);

  useEffect(() => {
    if (reactionTick > 0) {
      squashVel.current = Math.min(squashVel.current + 3.0, 6);
      hopVel.current = Math.min(hopVel.current + 2.4, 5);
    }
  }, [reactionTick]);

  // Global window pointer listeners so dragging never bugs out when cursor leaves the mesh
  useEffect(() => {
    const onMove = (ev: PointerEvent) => {
      if (!isDragging.current) return;
      const dxPx = ev.clientX - dragStartScreen.current.x;
      const dyPx = dragStartScreen.current.y - ev.clientY;
      // Normalize against viewport height so stretch feels natural and unlimited up to split
      const norm = Math.max(window.innerHeight * 0.28, 180);
      const dx = THREE.MathUtils.clamp(dxPx / norm, -2.2, 2.2);
      const dy = THREE.MathUtils.clamp(dyPx / norm, -2.2, 2.2);
      dragTarget.current.set(dx, dy);

      const dist = Math.hypot(dx, dy);
      if (canSplit && !splitTriggered.current && dist > 1.25) {
        splitTriggered.current = true;
        isDragging.current = false;
        dragTarget.current.set(0, 0);
        document.body.style.cursor = 'auto';
        onUserInteract?.(false);
        onSplit?.();
      }
    };

    const onUp = () => {
      if (!isDragging.current) return;
      isDragging.current = false;
      squashVel.current = Math.max(squashVel.current - 3.2, -6);
      document.body.style.cursor = 'auto';
      onUserInteract?.(false);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [canSplit, onSplit, onUserInteract]);

  const shaderUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWobbleAmp: { value: 0.03 },
      uSquash: { value: 0 },
      uDrag: { value: new THREE.Vector2(0, 0) },
    }),
    []
  );

  const jellyMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(personality.jellyColor),
      emissive: new THREE.Color(personality.coreColor),
      emissiveIntensity: 0.22,
      opacity: 0.84,
      transparent: true,
      depthWrite: false,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      iridescence: 0.2,
      iridescenceIOR: 1.3,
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
         float normY = clamp((position.y + 1.15) / 2.3, 0.0, 1.0);
         float bottomSpread = mix(1.24, 0.86, pow(normY, 0.85));
         transformed.xz *= bottomSpread;
         if (position.y < -0.58) {
           transformed.y = mix(position.y, -0.78, 0.52);
         }

         float wave1 = sin(position.x * 2.5 + uTime * 2.2) * cos(position.y * 2.2 + uTime * 1.8);
         float wave2 = sin(position.z * 2.8 - uTime * 2.0) * 0.45;
         transformed += normal * ((wave1 + wave2) * uWobbleAmp);

         // Clamped squash & stretch so mesh never inverts
         float safeSquash = clamp(uSquash, -0.45, 0.45);
         transformed.y *= (1.0 - safeSquash * 0.24);
         transformed.xz *= (1.0 + safeSquash * 0.15);

         // Elastic drag stretch with middle necking
         float dragMag = length(uDrag);
         float dragWeight = smoothstep(-0.65, 1.15, position.y + 0.35);
         transformed.x += uDrag.x * dragWeight * 0.72;
         transformed.y += uDrag.y * dragWeight * 0.72;
         float neckPinch = 1.0 - clamp(dragMag * 0.14, 0.0, 0.32) * sin(normY * 3.14159);
         transformed.xz *= neckPinch;`
      );
    };
    return mat;
  }, [shaderUniforms]);

  const bubbleMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.34,
        roughness: 0.05,
        clearcoat: 1.0,
      }),
    []
  );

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
    const dt = Math.min(rawDelta, 0.035);
    const t = state.clock.elapsedTime;

    currentJellyColor.current.lerp(targetJellyColor.current, dt * 3.2);
    currentCoreColor.current.lerp(targetCoreColor.current, dt * 3.2);
    jellyMaterial.color.copy(currentJellyColor.current);
    jellyMaterial.emissive.copy(currentCoreColor.current);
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

    // Critically damped spring physics
    squashVel.current += (-130 * squashPos.current - 12 * squashVel.current) * dt;
    squashPos.current = THREE.MathUtils.clamp(squashPos.current + squashVel.current * dt, -0.45, 0.45);

    hopVel.current += (-120 * hopPos.current - 12 * hopVel.current) * dt;
    hopPos.current = THREE.MathUtils.clamp(hopPos.current + hopVel.current * dt, -0.3, 0.65);

    if (!isDragging.current) {
      dragTarget.current.lerp(new THREE.Vector2(0, 0), dt * 6);
    }
    dragCurrent.current.lerp(dragTarget.current, dt * 12);

    // Blink
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkAmount.current = 1;
      blinkTimer.current = 2.6 + Math.random() * 2.2;
    }
    blinkAmount.current = Math.max(0, blinkAmount.current - dt * 6.5);
    const blinkFactor = 1 - Math.sin(blinkAmount.current * Math.PI) * 0.92;

    const hoverWobble = hovered ? 0.012 : 0;
    const scrollWobble = Math.min(Math.abs(scrollVelocity) * 0.0015, 0.022);
    shaderUniforms.uTime.value = t * (ex.idleSpeed * 0.65);
    shaderUniforms.uWobbleAmp.value = ex.wobbleAmp * 0.72 + hoverWobble + scrollWobble;
    shaderUniforms.uSquash.value = squashPos.current;
    shaderUniforms.uDrag.value.copy(dragCurrent.current);

    if (rootRef.current) {
      // Smooth spring for horizontal split/merge glide
      posXVel.current += ((baseX - posX.current) * 85 - posXVel.current * 14) * dt;
      posX.current += posXVel.current * dt;
      scaleCurrent.current = THREE.MathUtils.lerp(scaleCurrent.current, baseScale, dt * 8);
      rootRef.current.position.x = posX.current;
      rootRef.current.scale.setScalar(scaleCurrent.current);

      const targetRotY = state.pointer.x * 0.32 + dragCurrent.current.x * 0.16;
      const targetRotX = -state.pointer.y * 0.18 - dragCurrent.current.y * 0.14;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, dt * 5);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, dt * 5);

      const dropY = (1 - introDropProgress) * 3.8;
      const idleBob = Math.sin(t * ex.idleSpeed + baseX) * 0.05;
      rootRef.current.position.y = dropY + hopPos.current + idleBob + (hovered ? 0.04 : 0);
    }

    if (faceRef.current) {
      faceRef.current.position.x = THREE.MathUtils.lerp(
        faceRef.current.position.x,
        state.pointer.x * 0.07 + dragCurrent.current.x * 0.25,
        dt * 9
      );
      faceRef.current.position.y = THREE.MathUtils.lerp(
        faceRef.current.position.y,
        -0.02 + state.pointer.y * 0.05 + dragCurrent.current.y * 0.25 - squashPos.current * 0.16,
        dt * 9
      );
    }

    if (accessoryRef.current) {
      accessoryRef.current.position.x = dragCurrent.current.x * 0.42;
      accessoryRef.current.position.y = dragCurrent.current.y * 0.42 - squashPos.current * 0.2;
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

    bubbleRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const b = BUBBLES[idx];
      mesh.position.y = b.pos[1] + Math.sin(t * b.speed + idx) * 0.028;
    });
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    isDragging.current = true;
    splitTriggered.current = false;
    dragStartScreen.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
    squashVel.current = Math.min(squashVel.current + 3.6, 5.5);
    hopVel.current = Math.min(hopVel.current + 1.8, 4);
    document.body.style.cursor = 'grabbing';
    onUserInteract?.(true);
  };

  return (
    <group
      ref={rootRef}
      onPointerOver={() => {
        setHovered(true);
        if (!isDragging.current) document.body.style.cursor = 'grab';
      }}
      onPointerOut={() => {
        setHovered(false);
        if (!isDragging.current) document.body.style.cursor = 'auto';
      }}
      onPointerDown={handlePointerDown}
    >
      <pointLight ref={coreGlowRef} intensity={3.0} distance={4.5} color={personality.coreColor} />

      {BUBBLES.map((b, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            bubbleRefs.current[idx] = el;
          }}
          position={b.pos}
          material={bubbleMaterial}
        >
          <sphereGeometry args={[b.r, 14, 14]} />
        </mesh>
      ))}

      {/* Glossy translucent gumdrop jelly body */}
      <mesh material={jellyMaterial} castShadow receiveShadow>
        <sphereGeometry args={[1.16, 64, 64]} />
      </mesh>

      {/* Cute Kawaii Face */}
      <group ref={faceRef} position={[0, -0.02, 1.08]}>
        <group ref={leftEyeRef} position={[-0.31, 0.1, 0]}>
          <mesh>
            <sphereGeometry args={[0.115, 24, 24]} />
            <meshBasicMaterial color="#05070B" />
          </mesh>
          <mesh position={[-0.032, 0.042, 0.095]}>
            <sphereGeometry args={[0.034, 12, 12]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        </group>

        <group ref={rightEyeRef} position={[0.31, 0.1, 0]}>
          <mesh>
            <sphereGeometry args={[0.115, 24, 24]} />
            <meshBasicMaterial color="#05070B" />
          </mesh>
          <mesh position={[-0.032, 0.042, 0.095]}>
            <sphereGeometry args={[0.034, 12, 12]} />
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
          <meshBasicMaterial color="#070B14" />
        </mesh>
      </group>

      {/* Nature-Matched Accessories (Outside the slime) */}
      <group ref={accessoryRef}>
        {/* 1. FOCUS SLIME: Round Study Glasses + Glowing Focus Halo */}
        {personality.id === 'focus' && (
          <group>
            <group position={[0, 0.08, 1.15]}>
              <mesh position={[-0.31, 0, 0]}>
                <torusGeometry args={[0.17, 0.02, 12, 32]} />
                <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.25} />
              </mesh>
              <mesh position={[0.31, 0, 0]}>
                <torusGeometry args={[0.17, 0.02, 12, 32]} />
                <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.016, 0.016, 0.28, 10]} />
                <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.25} />
              </mesh>
            </group>
            <mesh position={[0, 1.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.42, 0.032, 12, 40]} />
              <meshStandardMaterial color="#38BDF8" emissive="#38BDF8" emissiveIntensity={0.8} />
            </mesh>
          </group>
        )}

        {/* 2. SHIELD SLIME: Protective Mini-Shield Badge + Leaf Sprout */}
        {personality.id === 'shield' && (
          <group>
            <group position={[0.88, -0.08, 0.72]} rotation={[0, -0.45, 0.08]}>
              <mesh>
                <cylinderGeometry args={[0.32, 0.24, 0.08, 6]} />
                <meshStandardMaterial color="#16A34A" metalness={0.45} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.03, 0]}>
                <cylinderGeometry args={[0.2, 0.14, 0.06, 6]} />
                <meshStandardMaterial color="#86EFAC" emissive="#22C55E" emissiveIntensity={0.5} />
              </mesh>
            </group>
            {/* Cute leaf sprout on top */}
            <group position={[0, 1.02, 0]}>
              <mesh position={[0, 0.1, 0]}>
                <cylinderGeometry args={[0.025, 0.03, 0.24, 10]} />
                <meshStandardMaterial color="#15803D" />
              </mesh>
              <mesh position={[0.12, 0.22, 0]} rotation={[0, 0, -0.6]} scale={[1.4, 0.7, 0.35]}>
                <sphereGeometry args={[0.1, 14, 14]} />
                <meshStandardMaterial color="#22C55E" roughness={0.3} />
              </mesh>
            </group>
          </group>
        )}

        {/* 3. ANALYTICS SLIME: Smart Monocle + Dual Data Antenna */}
        {personality.id === 'analytics' && (
          <group>
            {/* Monocle over right eye */}
            <group position={[0.31, 0.08, 1.15]}>
              <mesh>
                <torusGeometry args={[0.18, 0.022, 12, 32]} />
                <meshStandardMaterial color="#F4CA44" metalness={0.75} roughness={0.2} />
              </mesh>
              <mesh position={[0.18, -0.18, -0.05]} rotation={[0, 0, -0.3]}>
                <cylinderGeometry args={[0.008, 0.008, 0.34, 8]} />
                <meshStandardMaterial color="#F4CA44" metalness={0.7} />
              </mesh>
            </group>
            {/* Cute glowing antenna */}
            <group position={[0, 1.02, 0]}>
              <mesh position={[0, 0.14, 0]}>
                <cylinderGeometry args={[0.022, 0.028, 0.28, 10]} />
                <meshStandardMaterial color="#7E22CE" />
              </mesh>
              <mesh position={[0, 0.32, 0]}>
                <sphereGeometry args={[0.075, 16, 16]} />
                <meshStandardMaterial color="#D8B4FE" emissive="#A855F7" emissiveIntensity={1.1} />
              </mesh>
            </group>
          </group>
        )}

        {/* 4. GUARDIAN SLIME: Golden Crown */}
        {personality.id === 'guardian' && (
          <group position={[0, 1.05, 0.08]} rotation={[-0.1, 0, 0]}>
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.34, 0.28, 0.18, 16]} />
              <meshStandardMaterial color="#F4CA44" metalness={0.65} roughness={0.22} />
            </mesh>
            {[0, 1, 2, 3, 4].map((idx) => {
              const ang = (idx / 5) * Math.PI * 2;
              return (
                <mesh
                  key={idx}
                  position={[Math.cos(ang) * 0.28, 0.14, Math.sin(ang) * 0.28]}
                >
                  <coneGeometry args={[0.065, 0.16, 8]} />
                  <meshStandardMaterial color="#F4CA44" metalness={0.65} roughness={0.2} />
                </mesh>
              );
            })}
          </group>
        )}
      </group>
    </group>
  );
}

export function Slime3D({
  personality,
  introDropProgress = 1,
  reactionTick = 0,
  scrollVelocity = 0,
  onUserInteract,
  isSplit = false,
  isMerging = false,
  onSplit,
}: Slime3DProps) {
  return (
    <>
      <Sparkles
        count={42}
        scale={8.2}
        size={2.2}
        speed={0.4}
        opacity={0.55}
        color={personality.particleColor}
      />

      <Float speed={1.4} rotationIntensity={0.05} floatIntensity={0.12}>
        {isSplit ? (
          <>
            <SingleSlime
              personality={personality}
              baseX={isMerging ? 0 : -1.04}
              baseScale={isMerging ? 0.96 : 0.72}
              initialScale={0.94}
              initialDragX={0.7}
              introDropProgress={introDropProgress}
              reactionTick={reactionTick}
              scrollVelocity={scrollVelocity}
              canSplit={false}
              onUserInteract={onUserInteract}
              initialPopImpulse={3.0}
            />
            <SingleSlime
              personality={personality}
              baseX={isMerging ? 0 : 1.04}
              baseScale={isMerging ? 0.96 : 0.72}
              initialScale={0.94}
              initialDragX={-0.7}
              introDropProgress={introDropProgress}
              reactionTick={reactionTick}
              scrollVelocity={scrollVelocity}
              canSplit={false}
              onUserInteract={onUserInteract}
              initialPopImpulse={3.0}
            />
          </>
        ) : (
          <SingleSlime
            personality={personality}
            baseX={0}
            baseScale={1}
            initialScale={0.96}
            introDropProgress={introDropProgress}
            reactionTick={reactionTick}
            scrollVelocity={scrollVelocity}
            canSplit={true}
            onSplit={onSplit}
            onUserInteract={onUserInteract}
          />
        )}
      </Float>
    </>
  );
}
