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
        maxWidth: 1200,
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
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 14px',
            borderRadius: 999,
            background: personality.accentSoft,
            border: `1px solid ${personality.accent}55`,
            color: personality.accent,
            fontSize: 12.5,
            fontWeight: 700,
            marginBottom: 20,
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
            margin: '0 0 18px',
            fontSize: 'clamp(2.5rem, 5vw, 4.1rem)',
            fontWeight: 800,
            lineHeight: 1.06,
            letterSpacing: '-0.03em',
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
            fontSize: 17,
            lineHeight: 1.6,
            color: '#94A3B8',
            maxWidth: 500,
          }}
        >
          Take control of your screen time, block distractions and build a better
          relationship with your focus.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 30 }}>
          <a
            href="/FocusAnchor-release.apk"
            download
            onClick={onButtonReact}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '14px 26px',
              borderRadius: 999,
              background: personality.accent,
              color: '#070B14',
              fontWeight: 800,
              fontSize: 15,
              boxShadow: `0 12px 32px ${personality.accentSoft}`,
              transition: 'background 0.5s ease, transform 0.2s ease',
            }}
          >
            <Download size={18} />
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
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: 15,
            }}
          >
            Explore Features
            <ArrowDownRight size={17} />
          </a>
        </div>

        {/* Synchronized Personality Switcher + Live Feature Context */}
        <div
          className="glass-panel"
          style={{
            borderRadius: 20,
            padding: 18,
            maxWidth: 520,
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
                      : '1px solid rgba(255,255,255,0.1)',
                    background: active ? p.accentSoft : 'transparent',
                    color: active ? p.accent : '#94A3B8',
                    fontSize: 12,
                    fontWeight: 700,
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
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
            >
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
                {personality.featureHeading}
              </div>
              <div style={{ fontSize: 13, color: '#94A3B8', lineHeight: 1.5 }}>
                {personality.featureDescription}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Right Interactive 3D Slime Stage + Floating UI Chips */}
      <div style={{ position: 'relative', height: 'min(480px, 62vh)', minHeight: 370 }}>
        <SlimeCanvas
          personality={personality}
          reactionTick={reactionTick}
          scrollVelocity={scrollVelocity}
          onUserInteract={onUserInteract}
          className="hero-slime-canvas"
        />

        {/* Floating UI Pills (pointer-events: none so they never block dragging the slime) */}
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
            <div style={{ fontSize: 11, color: '#94A3B8' }}>Focus Session</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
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
          <Clock size={16} color="#C084FC" />
          <div>
            <div style={{ fontSize: 11, color: '#94A3B8' }}>Screen Time (Demo)</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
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
          <Shield size={16} color="#22C55E" />
          <div>
            <div style={{ fontSize: 11, color: '#94A3B8' }}>Distractions Blocked</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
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
          <Flame size={16} color="#F4CA44" />
          <div>
            <div style={{ fontSize: 11, color: '#94A3B8' }}>Focus Streak</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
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
            color: '#64748B',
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
