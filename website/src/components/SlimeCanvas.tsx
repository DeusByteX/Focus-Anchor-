import React, { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, ContactShadows } from '@react-three/drei';
import { SlimePersonality } from '../data/personalities';
import { Slime3D } from './Slime3D';

interface SlimeCanvasProps {
  personality: SlimePersonality;
  introDropProgress?: number;
  reactionTick?: number;
  scrollVelocity?: number;
  onUserInteract?: (active: boolean) => void;
  className?: string;
}

class WebGLErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function checkWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function FallbackSlime({ personality }: { personality: SlimePersonality }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center' }}>
      <div
        style={{
          width: 210,
          height: 190,
          borderRadius: '54% 46% 48% 52% / 58% 58% 42% 42%',
          background: `radial-gradient(circle at 35% 30%, #ffffff88, ${personality.jellyColor} 45%, ${personality.coreColor})`,
          boxShadow: `0 24px 60px ${personality.accentSoft}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 34,
          transition: 'all 0.6s ease',
        }}
      >
        <span style={{ width: 16, height: 18, borderRadius: '50%', background: '#070B14' }} />
        <span style={{ width: 16, height: 18, borderRadius: '50%', background: '#070B14' }} />
      </div>
    </div>
  );
}

export function SlimeCanvas({
  personality,
  introDropProgress = 1,
  reactionTick = 0,
  scrollVelocity = 0,
  onUserInteract,
  className = '',
}: SlimeCanvasProps) {
  const [webglSupported, setWebglSupported] = useState(true);
  const [isSplit, setIsSplit] = useState(false);
  const [isMerging, setIsMerging] = useState(false);

  const handleMerge = () => {
    if (isMerging) return;
    setIsMerging(true);
    window.setTimeout(() => {
      setIsSplit(false);
      setIsMerging(false);
    }, 340);
  };

  useEffect(() => {
    setWebglSupported(checkWebGL());
  }, []);

  if (!webglSupported) {
    return (
      <div className={className} style={{ width: '100%', height: '100%' }}>
        <FallbackSlime personality={personality} />
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{ position: 'relative', width: '100%', height: '100%', touchAction: 'pan-y' }}
    >
      <WebGLErrorBoundary fallback={<FallbackSlime personality={personality} />}>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0.16, 4.6], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.65} />
          <directionalLight position={[4, 6, 4]} intensity={1.45} />
          <directionalLight
            position={[-4, 2, -2]}
            intensity={0.9}
            color={personality.rimColor}
          />
          <Suspense fallback={null}>
            <Environment preset="city" />
            <Slime3D
              personality={personality}
              introDropProgress={introDropProgress}
              reactionTick={reactionTick}
              scrollVelocity={scrollVelocity}
              onUserInteract={onUserInteract}
              isSplit={isSplit}
              isMerging={isMerging}
              onSplit={() => {
                setIsMerging(false);
                setIsSplit(true);
              }}
            />
            <ContactShadows
              position={[0, -1.28, 0]}
              opacity={0.3}
              scale={14}
              blur={2.8}
              far={2.6}
              color={personality.coreColor}
            />
          </Suspense>
        </Canvas>
      </WebGLErrorBoundary>

      {isSplit && !isMerging && (
        <button
          type="button"
          onClick={handleMerge}
          className="glass-panel"
          style={{
            position: 'absolute',
            bottom: 132,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 20,
            padding: '7px 16px',
            borderRadius: 999,
            fontSize: 12.5,
            fontWeight: 700,
            color: personality.accent,
            cursor: 'pointer',
          }}
        >
          Split into 2! Tap to merge
        </button>
      )}
    </div>
  );
}
