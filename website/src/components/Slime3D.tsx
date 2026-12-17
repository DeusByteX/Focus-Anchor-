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

const DROPLET_SEEDS = [
  { vx: -0.9, vy: 1.4, vz: 0.25, r: 0.065, x0: -0.08 },
  { vx: 0.85, vy: 1.5, vz: 0.2, r: 0.06, x0: 0.08 },
  { vx: -0.35, vy: 1.9, vz: 0.35, r: 0.045, x0: -0.02 },
  { vx: 0.32, vy: 1.85, vz: 0.3, r: 0.048, x0: 0.02 },
  { vx: -1.85, vy: 1.1, vz: 0.15, r: 0.055, x0: -0.95 },
  { vx: 1.85, vy: 1.1, vz: 0.15, r: 0.055, x0: 0.95 },
  { vx: -1.45, vy: 0.85, vz: 0.4, r: 0.04, x0: -0.85 },
  { vx: 1.45, vy: 0.85, vz: 0.4, r: 0.04, x0: 0.85 },
];

function createJellyMaterial(personality: SlimePersonality) {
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
    clearcoatRoughness: 0.04,
    ior: 1.38,
    envMapIntensity: 1.5,
  });
  return mat;
}

/**
 * Gooey mitosis bridge connecting the two separating slime halves.
 * Smoothly pinches at the center (waist) while flaring into both slime bodies.
 */
function GooeyBridge({
  personality,
  bridgeStateRef,
}: {
  personality: SlimePersonality;
  bridgeStateRef: React.MutableRefObject<{ halfSep: number; pinch: number; visible: boolean }>;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const currentColor = useRef(new THREE.Color(personality.jellyColor));
  const targetColor = useRef(new THREE.Color(personality.jellyColor));
  const currentEmissive = useRef(new THREE.Color(personality.coreColor));
  const targetEmissive = useRef(new THREE.Color(personality.coreColor));

  useEffect(() => {
    targetColor.current.set(personality.jellyColor);
    targetEmissive.current.set(personality.coreColor);
  }, [personality]);

  const uniforms = useMemo(
    () => ({
      uPinch: { value: 0.25 },
      uSag: { value: 0.12 },
    }),
    []
  );

  const material = useMemo(() => {
    const mat = createJellyMaterial(personality);
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uPinch = uniforms.uPinch;
      shader.uniforms.uSag = uniforms.uSag;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
        uniform float uPinch;
        uniform float uSag;`
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        // Cylinder is oriented along Y in local space (-0.5 .. +0.5), rotated to X
        float t = transformed.y * 2.0; // -1 at left slime, +1 at right slime
        float t2 = t * t;
        float flare = 0.78;
        float waist = mix(0.68, 0.045, clamp(uPinch, 0.0, 1.0));
        float rScale = mix(waist, flare, t2);
        transformed.x *= rScale;
        transformed.z *= rScale;
        // Subtle gravity sag in the middle of the gooey strand
        transformed.x -= (1.0 - t2) * uSag;`
      );
    };
    return mat;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.035);
    currentColor.current.lerp(targetColor.current, dt * 3.5);
    currentEmissive.current.lerp(targetEmissive.current, dt * 3.5);
    material.color.copy(currentColor.current);
    material.emissive.copy(currentEmissive.current);

    const mesh = meshRef.current;
    if (!mesh) return;
    const { halfSep, pinch, visible } = bridgeStateRef.current;
    mesh.visible = visible && halfSep > 0.08;
    if (!mesh.visible) return;

    // Scale cylinder length along X to span between the two slime centers
    const span = Math.max(0.2, halfSep * 2.0);
    mesh.scale.set(1, span, 1);
    mesh.position.y = -0.18;
    uniforms.uPinch.value = pinch;
    uniforms.uSag.value = 0.06 + pinch * 0.14;
  });

  return (
    <mesh ref={meshRef} rotation={[0, 0, Math.PI / 2]} material={material}>
      <cylinderGeometry args={[1, 1, 1, 32, 24, true]} />
    </mesh>
  );
}

/**
 * Tiny translucent jelly droplets that splash out when the mitosis bridge snaps.
 */
function JellySplashDroplets({
  personality,
  triggerKey,
}: {
  personality: SlimePersonality;
  triggerKey: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const dropletRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ageRef = useRef(99);

  const material = useMemo(() => createJellyMaterial(personality), [personality]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useEffect(() => {
    if (triggerKey > 0) {
      ageRef.current = 0;
    }
  }, [triggerKey]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.035);
    ageRef.current += dt;
    const t = ageRef.current;
    const active = t < 0.85;
    if (groupRef.current) {
      groupRef.current.visible = active;
    }
    if (!active) return;

    dropletRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const d = DROPLET_SEEDS[idx];
      const x = d.x0 + d.vx * t;
      const y = -0.35 + d.vy * t - 4.2 * t * t;
      const clampedY = Math.max(y, -1.05);
      const z = d.vz * t + 0.35;
      const fade = THREE.MathUtils.clamp(1 - t / 0.85, 0, 1);
      mesh.position.set(x, clampedY, z);
      mesh.scale.setScalar(fade);
    });
  });

  return (
    <group ref={groupRef} visible={false}>
      {DROPLET_SEEDS.map((d, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            dropletRefs.current[idx] = el;
          }}
          material={material}
        >
          <sphereGeometry args={[d.r, 12, 12]} />
        </mesh>
      ))}
    </group>
  );
}

interface SingleSlimeProps {
  personality: SlimePersonality;
  baseX: number;
  baseScale: number;
  introDropProgress: number;
  reactionTick: number;
  scrollVelocity: number;
  onUserInteract?: (active: boolean) => void;
  onPointerDownOverride?: (e: ThreeEvent<PointerEvent>) => void;
  controlledXRef?: React.MutableRefObject<number>;
  initialPopImpulse?: number;
  initialScale?: number;
  initialDragX?: number;
  winkOnSpawn?: boolean;
  startX?: number;
}

function SingleSlime({
  personality,
  baseX,
  baseScale,
  introDropProgress,
  reactionTick,
  scrollVelocity,
  onUserInteract,
  onPointerDownOverride,
  controlledXRef,
  initialPopImpulse = 0,
  initialScale,
  initialDragX = 0,
  winkOnSpawn = false,
  startX,
}: SingleSlimeProps) {
  const rootRef = useRef<THREE.Group>(null);
  const faceRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const rightWinkRef = useRef<THREE.Mesh>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const accessoryRef = useRef<THREE.Group>(null);
  const coreGlowRef = useRef<THREE.PointLight>(null);
  const bubbleRefs = useRef<(THREE.Mesh | null)[]>([]);

  const [hovered, setHovered] = useState(false);
  const isDragging = useRef(false);
  const dragStartScreen = useRef({ x: 0, y: 0 });
  const dragTarget = useRef(new THREE.Vector2(0, 0));
  const dragCurrent = useRef(new THREE.Vector2(initialDragX, 0));

  const squashVel = useRef(initialPopImpulse);
  const squashPos = useRef(0);
  const hopVel = useRef(initialPopImpulse * 0.55);
  const hopPos = useRef(0);
  const posX = useRef(startX ?? baseX * 0.2);
  const posXVel = useRef(0);
  const scaleCurrent = useRef(initialScale ?? baseScale);
  const blinkTimer = useRef(2.2 + Math.random() * 1.5);
  const blinkAmount = useRef(0);
  const winkTimer = useRef(winkOnSpawn ? 1.6 : 0);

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

  // Global window pointer listeners when this slime handles its own drag (split mode)
  useEffect(() => {
    if (onPointerDownOverride) return;

    const onMove = (ev: PointerEvent) => {
      if (!isDragging.current) return;
      const dxPx = ev.clientX - dragStartScreen.current.x;
      const dyPx = dragStartScreen.current.y - ev.clientY;
      const norm = Math.max(window.innerHeight * 0.28, 180);
      dragTarget.current.set(
        THREE.MathUtils.clamp(dxPx / norm, -1.35, 1.35),
        THREE.MathUtils.clamp(dyPx / norm, -1.35, 1.35)
      );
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
  }, [onPointerDownOverride, onUserInteract]);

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
    const mat = createJellyMaterial(personality);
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
        // Gumdrop / pear silhouette
        float yNorm = clamp((transformed.y + 1.15) / 2.3, 0.0, 1.0);
        float pearWidth = mix(1.22, 0.72, pow(yNorm, 1.55));
        transformed.x *= pearWidth;
        transformed.z *= pearWidth * 0.94;
        transformed.y *= 0.92;
        if (transformed.y < -0.62) {
          transformed.y = -0.62 + (transformed.y + 0.62) * 0.34;
        }

        // Organic jelly wobble
        float w = sin(uTime * 2.1 + transformed.y * 2.5 + transformed.x * 1.4) * uWobbleAmp;
        transformed += normal * w;

        // Volume-preserving squash & stretch
        float sq = clamp(uSquash, -0.45, 0.45);
        transformed.y *= 1.0 - sq * 0.42;
        float xzScale = 1.0 + sq * 0.24;
        transformed.x *= xzScale;
        transformed.z *= xzScale;

        // Elastic drag stretch
        float topFactor = smoothstep(-0.7, 0.95, transformed.y);
        float dragLen = length(uDrag);
        float neckPinch = 1.0 - clamp(dragLen * 0.14, 0.0, 0.24) * sin(topFactor * 3.14159);
        transformed.x *= neckPinch;
        transformed.z *= neckPinch;
        transformed.x += uDrag.x * topFactor * 0.78;
        transformed.y += uDrag.y * topFactor * 0.68;`
      );
    };
    return mat;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bubbleMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.42,
        roughness: 0.05,
        clearcoat: 1.0,
        depthWrite: false,
      }),
    []
  );

  const mouthGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.11, 0.03, 0),
      new THREE.Vector3(0, -0.055, 0),
      new THREE.Vector3(0.11, 0.03, 0)
    );
    return new THREE.TubeGeometry(curve, 20, 0.022, 10, false);
  }, []);

  const winkArcGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.1, -0.02, 0),
      new THREE.Vector3(0, 0.075, 0),
      new THREE.Vector3(0.1, -0.02, 0)
    );
    return new THREE.TubeGeometry(curve, 16, 0.022, 8, false);
  }, []);

  useEffect(() => {
    return () => {
      jellyMaterial.dispose();
      bubbleMaterial.dispose();
      mouthGeo.dispose();
      winkArcGeo.dispose();
    };
  }, [jellyMaterial, bubbleMaterial, mouthGeo, winkArcGeo]);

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
    dragCurrent.current.lerp(dragTarget.current, dt * 11);

    // Natural blink + happy wink after split
    blinkTimer.current -= dt;
    if (blinkTimer.current <= 0) {
      blinkAmount.current = 1;
      blinkTimer.current = 2.6 + Math.random() * 2.2;
    }
    blinkAmount.current = Math.max(0, blinkAmount.current - dt * 6.5);
    const blinkFactor = 1 - Math.sin(blinkAmount.current * Math.PI) * 0.92;

    if (winkTimer.current > 0) {
      winkTimer.current = Math.max(0, winkTimer.current - dt);
    }

    const hoverWobble = hovered ? 0.012 : 0;
    const scrollWobble = Math.min(Math.abs(scrollVelocity) * 0.0015, 0.022);
    shaderUniforms.uTime.value = t * (ex.idleSpeed * 0.65);
    shaderUniforms.uWobbleAmp.value = ex.wobbleAmp * 0.72 + hoverWobble + scrollWobble;
    shaderUniforms.uSquash.value = squashPos.current;
    shaderUniforms.uDrag.value.copy(dragCurrent.current);

    if (rootRef.current) {
      if (controlledXRef) {
        posX.current = controlledXRef.current;
      } else {
        posXVel.current += ((baseX - posX.current) * 85 - posXVel.current * 14) * dt;
        posX.current += posXVel.current * dt;
      }
      scaleCurrent.current = THREE.MathUtils.lerp(scaleCurrent.current, baseScale, dt * 8);
      rootRef.current.position.x = posX.current;
      rootRef.current.scale.setScalar(scaleCurrent.current);

      const targetRotY = state.pointer.x * 0.3 + dragCurrent.current.x * 0.14;
      const targetRotX = -state.pointer.y * 0.18 - dragCurrent.current.y * 0.12;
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
      accessoryRef.current.position.x = dragCurrent.current.x * 0.4;
      accessoryRef.current.position.y = dragCurrent.current.y * 0.4 - squashPos.current * 0.2;
    }

    if (leftEyeRef.current && rightEyeRef.current) {
      const sy = Math.max(0.08, ex.eyeScaleY * blinkFactor);
      leftEyeRef.current.scale.set(ex.pupilScale, sy, 1);
      const showWink = winkTimer.current > 0;
      rightEyeRef.current.visible = !showWink;
      rightEyeRef.current.scale.set(ex.pupilScale, sy, 1);
      if (rightWinkRef.current) {
        rightWinkRef.current.visible = showWink;
      }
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
    if (onPointerDownOverride) {
      onPointerDownOverride(e);
      return;
    }
    isDragging.current = true;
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
            <meshStandardMaterial color="#090E1A" roughness={0.12} metalness={0.08} />
          </mesh>
          <mesh position={[0.04, 0.042, 0.095]}>
            <sphereGeometry args={[0.036, 12, 12]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        </group>

        <group ref={rightEyeRef} position={[0.31, 0.1, 0]}>
          <mesh>
            <sphereGeometry args={[0.115, 24, 24]} />
            <meshStandardMaterial color="#090E1A" roughness={0.12} metalness={0.08} />
          </mesh>
          <mesh position={[0.04, 0.042, 0.095]}>
            <sphereGeometry args={[0.036, 12, 12]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        </group>

        {/* Happy closed-eye wink arch */}
        <mesh ref={rightWinkRef} position={[0.31, 0.1, 0.03]} geometry={winkArcGeo} visible={false}>
          <meshStandardMaterial color="#090E1A" roughness={0.25} />
        </mesh>

        {/* Rosy cheeks */}
        <mesh position={[-0.45, -0.05, -0.02]} scale={[1.35, 0.78, 0.4]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshBasicMaterial color="#FB7185" transparent opacity={0.44} />
        </mesh>
        <mesh position={[0.45, -0.05, -0.02]} scale={[1.35, 0.78, 0.4]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshBasicMaterial color="#FB7185" transparent opacity={0.44} />
        </mesh>

        {/* Smile */}
        <mesh ref={mouthRef} position={[0, -0.04, 0.02]} geometry={mouthGeo}>
          <meshStandardMaterial color="#090E1A" roughness={0.25} />
        </mesh>
      </group>

      {/* External Personality Accessories (outside the jelly body) */}
      <group ref={accessoryRef}>
        {personality.id === 'focus' && (
          <group>
            <group position={[0, 0.08, 1.18]}>
              <mesh position={[-0.31, 0, 0]}>
                <torusGeometry args={[0.165, 0.022, 14, 32]} />
                <meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.25} />
              </mesh>
              <mesh position={[0.31, 0, 0]}>
                <torusGeometry args={[0.165, 0.022, 14, 32]} />
                <meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.014, 0.014, 0.28, 10]} />
                <meshStandardMaterial color="#0F172A" metalness={0.5} roughness={0.25} />
              </mesh>
            </group>
            <mesh position={[0, 1.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.42, 0.035, 16, 48]} />
              <meshStandardMaterial
                color="#38BDF8"
                emissive="#38BDF8"
                emissiveIntensity={0.85}
                roughness={0.15}
              />
            </mesh>
          </group>
        )}

        {personality.id === 'shield' && (
          <group>
            <group position={[0.82, -0.1, 0.92]} rotation={[0, 0.4, 0]}>
              <mesh>
                <cylinderGeometry args={[0.24, 0.16, 0.06, 6]} />
                <meshStandardMaterial color="#10B981" metalness={0.35} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0, 0.02]}>
                <cylinderGeometry args={[0.16, 0.11, 0.065, 6]} />
                <meshStandardMaterial color="#ECFDF5" metalness={0.15} roughness={0.25} />
              </mesh>
            </group>
            <group position={[0, 0.94, 0]}>
              <mesh position={[0, 0.1, 0]}>
                <cylinderGeometry args={[0.024, 0.03, 0.22, 10]} />
                <meshStandardMaterial color="#16A34A" roughness={0.4} />
              </mesh>
              <mesh position={[0.12, 0.22, 0]} rotation={[0, 0, -0.5]} scale={[1.4, 0.65, 0.4]}>
                <sphereGeometry args={[0.11, 14, 14]} />
                <meshStandardMaterial color="#4ADE80" roughness={0.35} />
              </mesh>
              <mesh position={[-0.1, 0.19, 0.02]} rotation={[0, 0, 0.55]} scale={[1.2, 0.6, 0.4]}>
                <sphereGeometry args={[0.095, 14, 14]} />
                <meshStandardMaterial color="#22C55E" roughness={0.35} />
              </mesh>
            </group>
          </group>
        )}

        {personality.id === 'analytics' && (
          <group>
            <group position={[0.31, 0.08, 1.18]}>
              <mesh>
                <torusGeometry args={[0.17, 0.024, 14, 32]} />
                <meshStandardMaterial color="#F59E0B" metalness={0.85} roughness={0.18} />
              </mesh>
              <mesh position={[0.17, -0.14, -0.04]} rotation={[0, 0, 0.2]}>
                <cylinderGeometry args={[0.008, 0.008, 0.24, 8]} />
                <meshStandardMaterial color="#F59E0B" metalness={0.85} roughness={0.2} />
              </mesh>
            </group>
            <group position={[0, 0.96, 0]}>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.02, 0.026, 0.24, 10]} />
                <meshStandardMaterial color="#A855F7" roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.26, 0]}>
                <sphereGeometry args={[0.075, 16, 16]} />
                <meshStandardMaterial
                  color="#E879F9"
                  emissive="#C084FC"
                  emissiveIntensity={0.9}
                  roughness={0.15}
                />
              </mesh>
            </group>
          </group>
        )}

        {personality.id === 'guardian' && (
          <group position={[0, 0.98, 0]} rotation={[0.08, 0, 0]}>
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.32, 0.28, 0.16, 24, 1, true]} />
              <meshStandardMaterial
                color="#FBBF24"
                metalness={0.82}
                roughness={0.18}
                side={THREE.DoubleSide}
              />
            </mesh>
            {[0, 1, 2, 3, 4].map((i) => {
              const angle = (i / 5) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[Math.sin(angle) * 0.28, 0.14, Math.cos(angle) * 0.28]}
                >
                  <coneGeometry args={[0.07, 0.16, 10]} />
                  <meshStandardMaterial color="#F59E0B" metalness={0.82} roughness={0.18} />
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
  const [phase, setPhase] = useState<'single' | 'mitosis'>('single');
  const [splashKey, setSplashKey] = useState(0);

  const isDragging = useRef(false);
  const dragStartScreen = useRef({ x: 0, y: 0 });
  const stretchTarget = useRef(0);
  const stretchCurrent = useRef(0);
  const splitCommitted = useRef(false);

  const leftXRef = useRef(-0.2);
  const rightXRef = useRef(0.2);
  const bridgeStateRef = useRef({ halfSep: 0.2, pinch: 0.1, visible: false });

  // Handle mitosis drag across window
  useEffect(() => {
    const onMove = (ev: PointerEvent) => {
      if (!isDragging.current || isSplit) return;
      const dxPx = Math.abs(ev.clientX - dragStartScreen.current.x);
      const dyPx = Math.abs(ev.clientY - dragStartScreen.current.y);
      const pullPx = Math.hypot(dxPx, dyPx * 0.65);
      const norm = Math.max(window.innerWidth * 0.22, 160);
      const progress = THREE.MathUtils.clamp(pullPx / norm, 0, 1.3);
      stretchTarget.current = progress;

      if (progress > 0.22 && phase === 'single') {
        setPhase('mitosis');
      }

      if (progress >= 1.05 && !splitCommitted.current) {
        splitCommitted.current = true;
        isDragging.current = false;
        stretchTarget.current = 0;
        document.body.style.cursor = 'auto';
        onUserInteract?.(false);
        setSplashKey((k) => k + 1);
        setPhase('single');
        onSplit?.();
      }
    };

    const onUp = () => {
      if (!isDragging.current) return;
      isDragging.current = false;
      stretchTarget.current = 0;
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
  }, [isSplit, onSplit, onUserInteract, phase]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.035);
    if (phase === 'mitosis' && !isSplit) {
      stretchCurrent.current = THREE.MathUtils.lerp(stretchCurrent.current, stretchTarget.current, dt * 10);
      const p = THREE.MathUtils.clamp((stretchCurrent.current - 0.15) / 0.9, 0, 1);
      const halfSep = THREE.MathUtils.lerp(0.18, 1.08, p);
      leftXRef.current = -halfSep;
      rightXRef.current = halfSep;
      bridgeStateRef.current = { halfSep, pinch: p, visible: true };

      if (!isDragging.current && stretchCurrent.current < 0.16) {
        bridgeStateRef.current.visible = false;
        setPhase('single');
      }
    } else if (isMerging) {
      bridgeStateRef.current = { halfSep: 0.45, pinch: 0.25, visible: true };
    } else {
      bridgeStateRef.current.visible = false;
    }
  });

  const handleSinglePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (isSplit) return;
    isDragging.current = true;
    splitCommitted.current = false;
    stretchCurrent.current = 0.05;
    stretchTarget.current = 0.05;
    dragStartScreen.current = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY };
    document.body.style.cursor = 'grabbing';
    onUserInteract?.(true);
  };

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

      <JellySplashDroplets personality={personality} triggerKey={splashKey} />

      <Float speed={1.4} rotationIntensity={0.05} floatIntensity={0.12}>
        <GooeyBridge personality={personality} bridgeStateRef={bridgeStateRef} />

        {isSplit ? (
          <>
            <SingleSlime
              personality={personality}
              baseX={isMerging ? 0 : -1.04}
              startX={-1.04}
              baseScale={isMerging ? 0.96 : 0.76}
              initialScale={0.78}
              initialDragX={0.45}
              introDropProgress={introDropProgress}
              reactionTick={reactionTick}
              scrollVelocity={scrollVelocity}
              onUserInteract={onUserInteract}
              initialPopImpulse={3.8}
            />
            <SingleSlime
              personality={personality}
              baseX={isMerging ? 0 : 1.04}
              startX={1.04}
              baseScale={isMerging ? 0.96 : 0.76}
              initialScale={0.78}
              initialDragX={-0.45}
              introDropProgress={introDropProgress}
              reactionTick={reactionTick}
              scrollVelocity={scrollVelocity}
              onUserInteract={onUserInteract}
              initialPopImpulse={3.8}
              winkOnSpawn={true}
            />
          </>
        ) : phase === 'mitosis' ? (
          <>
            <SingleSlime
              personality={personality}
              baseX={-0.5}
              baseScale={0.78}
              initialScale={0.92}
              controlledXRef={leftXRef}
              introDropProgress={introDropProgress}
              reactionTick={reactionTick}
              scrollVelocity={scrollVelocity}
              onPointerDownOverride={handleSinglePointerDown}
              onUserInteract={onUserInteract}
            />
            <SingleSlime
              personality={personality}
              baseX={0.5}
              baseScale={0.78}
              initialScale={0.92}
              controlledXRef={rightXRef}
              introDropProgress={introDropProgress}
              reactionTick={reactionTick}
              scrollVelocity={scrollVelocity}
              onPointerDownOverride={handleSinglePointerDown}
              onUserInteract={onUserInteract}
            />
          </>
        ) : (
          <SingleSlime
            personality={personality}
            baseX={0}
            baseScale={1}
            initialScale={0.95}
            introDropProgress={introDropProgress}
            reactionTick={reactionTick}
            scrollVelocity={scrollVelocity}
            onPointerDownOverride={handleSinglePointerDown}
            onUserInteract={onUserInteract}
          />
        )}
      </Float>
    </>
  );
}
