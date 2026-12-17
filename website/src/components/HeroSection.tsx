import { motion, AnimatePresence } from 'framer-motion';
import { Download, ArrowDownRight, Shield, Clock, Flame, Timer } from 'lucide-react';
import { SLIME_PERSONALITIES, SlimePersonality } from '../data/personalities';
import { SlimeCanvas } from './SlimeCanvas';

interface HeroSectionProps {
  personality: SlimePersonality;
  activeIndex: number;
  onSelectPersonality: (index: number) => void;
  onUserInteract: (active: boolean) => void;
  onButtonReact: () => void;
  reactionTick: number;
  scrollVelocity: number;
}

export function HeroSection({
  personality,
  activeIndex,
  onSelectPersonality,
  onUserInteract,
  onButtonReact,
  reactionTick,
  scrollVelocity,
}: HeroSectionProps) {
  return (
    <section
      style={{
        maxWidth: 1180,
        margin: '0 auto',
        padding: '44px 24px 64px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        alignItems: 'center',
        gap: 36,
      }}
    >
      {/* Left Hero Copy */}
      <div>
        <motion.div
          key={personality.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 14px',
            borderRadius: 999,
            background: personality.accentSoft,
            border: `1px solid ${personality.accent}33`,
            color: personality.accent,
            fontSize: 12.5,
            fontWeight: 700,
            marginBottom: 18,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: personality.accent,
            }}
          />
          {personality.label} • {personality.badge}
        </motion.div>

        <h1
          style={{
            margin: '0 0 16px',
            fontSize: 'clamp(2.5rem, 5vw, 4.1rem)',
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: '-0.035em',
            color: '#1D1D1F',
          }}
        >
          Stay Focused.
          <br />
          <span style={{ color: personality.accent, transition: 'color 0.6s ease' }}>
            Stay Anchored.
          </span>
        </h1>

        <p
          style={{
            margin: '0 0 28px',
            fontSize: 17.5,
            lineHeight: 1.55,
            color: '#6E6E73',
            maxWidth: 490,
          }}
        >
          Take control of your screen time, block distractions and build a better
          relationship with your focus.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 28 }}>
          <a
            href="/FocusAnchor-release.apk"
            download
            onClick={onButtonReact}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 9,
              padding: '14px 26px',
              borderRadius: 999,
              background: personality.accent,
              color: '#FFFFFF',
              fontWeight: 600,
              fontSize: 15,
              boxShadow: `0 10px 26px ${personality.accent}38`,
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
              gap: 8,
              padding: '14px 24px',
              borderRadius: 999,
              color: '#1D1D1F',
              fontWeight: 600,
              fontSize: 15,
            }}
          >
            Explore Features
            <ArrowDownRight size={17} />
          </a>
        </div>

        {/* Synchronized Personality Switcher */}
        <div
          className="glass-panel"
          style={{
            borderRadius: 22,
            padding: 18,
            maxWidth: 510,
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            {SLIME_PERSONALITIES.map((p, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSelectPersonality(idx);
                    onButtonReact();
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: active
                      ? `1px solid ${p.accent}`
                      : '1px solid rgba(0, 0, 0, 0.08)',
                    background: active ? p.accentSoft : '#F5F5F7',
                    color: active ? p.accent : '#6E6E73',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.25s ease',
                  }}
                >
                  {p.label.replace(' Slime', '')}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={personality.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.25 }}
            >
              <div style={{ fontWeight: 700, fontSize: 15, color: '#1D1D1F', marginBottom: 4 }}>
                {personality.featureHeading}
              </div>
              <div style={{ fontSize: 13.5, color: '#6E6E73', lineHeight: 1.5 }}>
                {personality.featureDescription}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Right Interactive 3D Slime Stage */}
      <div style={{ position: 'relative', height: 'min(480px, 62vh)', minHeight: 370 }}>
        <SlimeCanvas
          personality={personality}
          reactionTick={reactionTick}
          scrollVelocity={scrollVelocity}
          onUserInteract={onUserInteract}
          className="hero-slime-canvas"
        />

        <div
          className="glass-panel float-chip-tl"
          style={{
            position: 'absolute',
            top: 18,
            left: 8,
            padding: '10px 14px',
            borderRadius: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            pointerEvents: 'none',
          }}
        >
          <Timer size={16} color={personality.accent} />
          <div>
            <div style={{ fontSize: 11, color: '#6E6E73' }}>Focus Session</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: '#1D1D1F' }}>
              25:00 • Strict
            </div>
          </div>
        </div>

        <div
          className="glass-panel float-chip-tr"
          style={{
            position: 'absolute',
            top: 26,
            right: 8,
            padding: '10px 14px',
            borderRadius: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            pointerEvents: 'none',
          }}
        >
          <Clock size={16} color="#9333EA" />
          <div>
            <div style={{ fontSize: 11, color: '#6E6E73' }}>Screen Time (Demo)</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: '#1D1D1F' }}>
              33m 54s
            </div>
          </div>
        </div>

        <div
          className="glass-panel float-chip-bl"
          style={{
            position: 'absolute',
            bottom: 24,
            left: 10,
            padding: '10px 14px',
            borderRadius: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            pointerEvents: 'none',
          }}
        >
          <Shield size={16} color="#16A34A" />
          <div>
            <div style={{ fontSize: 11, color: '#6E6E73' }}>Distractions Blocked</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: '#1D1D1F' }}>
              14 Today
            </div>
          </div>
        </div>

        <div
          className="glass-panel float-chip-br"
          style={{
            position: 'absolute',
            bottom: 22,
            right: 10,
            padding: '10px 14px',
            borderRadius: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            pointerEvents: 'none',
          }}
        >
          <Flame size={16} color="#D97706" />
          <div>
            <div style={{ fontSize: 11, color: '#6E6E73' }}>Focus Streak</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: '#1D1D1F' }}>
              12 Days
            </div>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: -4,
            left: '50%',
            transform: 'translateX(-50%)',
            fontSize: 11.5,
            color: '#6E6E73',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          Click or drag the slime to play
        </div>
      </div>
    </section>
  );
}
