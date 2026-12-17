import { Download, ArrowDownRight } from 'lucide-react';
import { SlimePersonality } from '../data/personalities';
import { SlimeCanvas } from './SlimeCanvas';

interface HeroSectionProps {
  personality: SlimePersonality;
  onUserInteract: (active: boolean) => void;
  onButtonReact: () => void;
  reactionTick: number;
  scrollVelocity: number;
  isDark: boolean;
}

export function HeroSection({
  personality,
  onUserInteract,
  onButtonReact,
  reactionTick,
  scrollVelocity,
  isDark,
}: HeroSectionProps) {
  const muted = isDark ? '#94A3B8' : '#6E6E73';
  const titleColor = isDark ? '#FFFFFF' : '#1D1D1F';

  return (
    <section
      style={{
        minHeight: 'calc(100vh - 82px)',
        maxWidth: 1120,
        margin: '0 auto',
        padding: '16px 24px 36px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
      }}
    >
      <div style={{ width: 'min(520px, 92vw)', height: 'min(460px, 58vh)', minHeight: 320 }}>
        <SlimeCanvas
          personality={personality}
          reactionTick={reactionTick}
          scrollVelocity={scrollVelocity}
          onUserInteract={onUserInteract}
          className="hero-slime-canvas"
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 10 }}>
        <a
          href="/FocusAnchor-release.apk"
          download
          onClick={onButtonReact}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '13px 26px',
            borderRadius: 999,
            background: personality.accent,
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: 15,
            boxShadow: `0 10px 28px ${personality.accent}40`,
            transition: 'background 0.5s ease',
          }}
        >
          <Download size={17} />
          Download for Android
        </a>

        <a
          href="#features"
          onClick={onButtonReact}
          className="glass-panel"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '13px 22px',
            borderRadius: 999,
            color: titleColor,
            fontWeight: 600,
            fontSize: 14.5,
          }}
        >
          Explore Features
          <ArrowDownRight size={16} />
        </a>
      </div>

      <p style={{ margin: '12px 0 0', fontSize: 12.5, color: muted }}>
        Click or drag the slime to interact
      </p>
    </section>
  );
}
