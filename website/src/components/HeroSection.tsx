import { motion, AnimatePresence } from 'framer-motion';
import { Download, ArrowDownRight, Shield, Clock, Flame, Timer } from 'lucide-react';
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
        maxWidth: 1120,
        margin: '0 auto',
        padding: '34px 24px 56px',
      }}
    >
      {/* Centered 3-Column Symmetrical Slime Stage (Matches Reference Layout) */}
      <div className="slime-stage-grid">
        {/* Left Stacked Cards */}
        <div className="stage-side-col">
          <div
            className="glass-panel"
            style={{
              borderRadius: 22,
              padding: '18px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, color: muted, marginBottom: 6 }}>
                <Timer size={14} color={personality.accent} />
                Focus Session
              </div>
              <div className="mono" style={{ fontSize: 26, fontWeight: 800, color: titleColor }}>
                25:00
              </div>
            </div>
            <div style={{ position: 'relative', width: 52, height: 52, display: 'grid', placeItems: 'center' }}>
              <svg width="52" height="52" viewBox="0 0 52 52">
                <circle cx="26" cy="26" r="21" fill="none" stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)'} strokeWidth="4" />
                <circle
                  cx="26"
                  cy="26"
                  r="21"
                  fill="none"
                  stroke={personality.accent}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="132"
                  strokeDashoffset="36"
                  transform="rotate(-90 26 26)"
                  style={{ transition: 'stroke 0.5s ease' }}
                />
              </svg>
              <span style={{ position: 'absolute', fontSize: 10, fontWeight: 700, color: titleColor }}>
                Strict
              </span>
            </div>
          </div>

          <div
            className="glass-panel"
            style={{
              borderRadius: 22,
              padding: '18px 20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, color: muted, marginBottom: 6 }}>
              <Shield size={14} color="#22C55E" />
              Distractions Blocked
            </div>
            <div className="mono" style={{ fontSize: 26, fontWeight: 800, color: titleColor }}>
              14 Today
            </div>
          </div>
        </div>

        {/* Center 3D Living Slime + CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <div style={{ width: '100%', height: 'min(390px, 48vh)', minHeight: 300 }}>
            <SlimeCanvas
              personality={personality}
              reactionTick={reactionTick}
              scrollVelocity={scrollVelocity}
              onUserInteract={onUserInteract}
              className="hero-slime-canvas"
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 4 }}>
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

          <p style={{ margin: '10px 0 0', fontSize: 12, color: muted }}>
            Click or drag the slime to interact
          </p>
        </div>

        {/* Right Stacked Cards */}
        <div className="stage-side-col">
          <div
            className="glass-panel"
            style={{
              borderRadius: 22,
              padding: '18px 20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, color: muted, marginBottom: 6 }}>
              <Clock size={14} color="#9333EA" />
              Screen Time (Demo)
            </div>
            <div className="mono" style={{ fontSize: 26, fontWeight: 800, color: titleColor }}>
              33m 54s
            </div>
          </div>

          <div
            className="glass-panel"
            style={{
              borderRadius: 22,
              padding: '18px 20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, color: muted, marginBottom: 6 }}>
              <Flame size={14} color="#D97706" />
              Focus Streak
            </div>
            <div className="mono" style={{ fontSize: 26, fontWeight: 800, color: titleColor }}>
              12 Days
            </div>
          </div>
        </div>
      </div>

      {/* Synchronized Headline & Personality Context Banner Below Stage */}
      <div style={{ textAlign: 'center', maxWidth: 680, margin: '44px auto 0' }}>
        <h1
          style={{
            margin: '0 0 12px',
            fontSize: 'clamp(2.2rem, 4.4vw, 3.5rem)',
            fontWeight: 800,
            lineHeight: 1.07,
            letterSpacing: '-0.035em',
            color: titleColor,
          }}
        >
          Stay Focused.{' '}
          <span style={{ color: personality.accent, transition: 'color 0.6s ease' }}>
            Stay Anchored.
          </span>
        </h1>
        <p style={{ margin: '0 0 20px', fontSize: 16.5, color: muted, lineHeight: 1.55 }}>
          Take control of your screen time, block distractions and build a better
          relationship with your focus.
        </p>

        <AnimatePresence mode="wait">
          <motion.div
            key={personality.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="glass-panel"
            style={{
              display: 'inline-block',
              padding: '12px 20px',
              borderRadius: 18,
            }}
          >
            <span style={{ fontSize: 12.5, fontWeight: 700, color: personality.accent }}>
              {personality.label}:{' '}
            </span>
            <span style={{ fontSize: 13.5, color: titleColor, fontWeight: 600 }}>
              {personality.featureHeading}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
