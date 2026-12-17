import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, ShieldCheck, Globe, PlayCircle, Calendar, BarChart3, Clock } from 'lucide-react';
import { SlimePersonality } from '../data/personalities';

interface FeatureShowcaseProps {
  personality: SlimePersonality;
  onButtonReact: () => void;
}

const PRESETS = [
  { label: 'Deep Study', minutes: 25 },
  { label: 'Coding Sprint', minutes: 50 },
  { label: 'Exam Prep', minutes: 90 },
  { label: 'Reading', minutes: 30 },
];

const INITIAL_SHIELDS = [
  { id: 'apps', name: 'Application Blocking', sub: 'Selected distracting apps', enabled: true },
  { id: 'yt', name: 'YouTube Shorts Protection', sub: 'Blocks Shorts player & shelf', enabled: true },
  { id: 'ig', name: 'Instagram Reels Protection', sub: 'Blocks Reels viewer', enabled: true },
  { id: 'fb', name: 'Facebook Reels Protection', sub: 'Blocks Reels feed', enabled: true },
  { id: 'sc', name: 'Snapchat Spotlight Protection', sub: 'Blocks Spotlight feed', enabled: true },
  { id: 'web', name: 'Website Blocking', sub: 'Chrome, Brave, Edge, Firefox, Samsung, Opera', enabled: true },
];

const DEMO_USAGE_APPS = [
  {
    name: 'YouTube',
    pkg: 'com.google.android.youtube',
    used: '42m 18s',
    limit: '60m / day',
    remaining: '17m 42s',
    closeEta: 'Closes in 17m 42s (at 14:30)',
    blocked: false,
    pct: 70,
  },
  {
    name: 'Instagram',
    pkg: 'com.instagram.android',
    used: '30m 00s',
    limit: '30m / day',
    remaining: '0m 00s',
    closeEta: 'Limit reached • Closed now',
    blocked: true,
    pct: 100,
  },
  {
    name: 'Chrome',
    pkg: 'com.android.chrome',
    used: '18m 45s',
    limit: 'Focus Session',
    remaining: 'Session active',
    closeEta: 'Blocked now • Unlocks at 15:00',
    blocked: true,
    pct: 45,
  },
];

const WEEKLY_DATA = [
  { day: 'Mon', mins: 75 },
  { day: 'Tue', mins: 50 },
  { day: 'Wed', mins: 95 },
  { day: 'Thu', mins: 60 },
  { day: 'Fri', mins: 110 },
  { day: 'Sat', mins: 45 },
  { day: 'Sun', mins: 85 },
];

export function FeatureShowcase({ personality, onButtonReact }: FeatureShowcaseProps) {
  const [selectedPreset, setSelectedPreset] = useState(PRESETS[0]);
  const [strictMode, setStrictMode] = useState(true);
  const [remainingSec, setRemainingSec] = useState(25 * 60);
  const [shields, setShields] = useState(INITIAL_SHIELDS);

  useEffect(() => {
    setRemainingSec(selectedPreset.minutes * 60);
  }, [selectedPreset]);

  useEffect(() => {
    const id = setInterval(() => {
      setRemainingSec((prev) => (prev > 0 ? prev - 1 : selectedPreset.minutes * 60));
    }, 1000);
    return () => clearInterval(id);
  }, [selectedPreset]);

  const totalSec = selectedPreset.minutes * 60;
  const progress = 1 - remainingSec / totalSec;
  const circumference = 2 * Math.PI * 84;
  const minsText = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secsText = String(remainingSec % 60).padStart(2, '0');

  return (
    <section id="features" style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px 60px' }}>
      <div id="how-it-works" style={{ marginBottom: 40 }}>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: personality.accent,
            marginBottom: 8,
          }}
        >
          Core Capabilities
        </div>
        <h2
          style={{
            margin: '0 0 10px',
            fontSize: 'clamp(1.9rem, 3.6vw, 2.8rem)',
            fontWeight: 800,
            letterSpacing: '-0.025em',
          }}
        >
          Built like a precision focus instrument.
        </h2>
        <p style={{ margin: 0, color: '#94A3B8', maxWidth: 620, fontSize: 16 }}>
          Every timer, blocker rule, screen-time counter, and weekly schedule runs natively on Android.
        </p>
      </div>

      {/* 2x2 Interactive Feature Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
          gap: 24,
        }}
      >
        {/* A. FOCUS TIMER */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="glass-panel"
          style={{ borderRadius: 26, padding: 28 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#38BDF8' }}>A. FOCUS TIMER</span>
            <button
              type="button"
              onClick={() => {
                setStrictMode((s) => !s);
                onButtonReact();
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 999,
                border: strictMode ? '1px solid #38BDF8' : '1px solid rgba(255,255,255,0.14)',
                background: strictMode ? 'rgba(56,189,248,0.15)' : 'transparent',
                color: strictMode ? '#38BDF8' : '#94A3B8',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Lock size={13} />
              Strict Mode {strictMode ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* 60-Tick Chronograph SVG */}
          <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0 20px' }}>
            <svg width="210" height="210" viewBox="0 0 210 210">
              {Array.from({ length: 60 }).map((_, i) => {
                const angle = (i * 6 * Math.PI) / 180 - Math.PI / 2;
                const major = i % 5 === 0;
                const r1 = 98;
                const r2 = major ? 90 : 94;
                return (
                  <line
                    key={i}
                    x1={105 + r1 * Math.cos(angle)}
                    y1={105 + r1 * Math.sin(angle)}
                    x2={105 + r2 * Math.cos(angle)}
                    y2={105 + r2 * Math.sin(angle)}
                    stroke={major ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.14)'}
                    strokeWidth={major ? 2 : 1.2}
                    strokeLinecap="round"
                  />
                );
              })}
              <circle cx="105" cy="105" r="84" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
              <circle
                cx="105"
                cy="105"
                r="84"
                fill="none"
                stroke={personality.accent}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - Math.max(0.06, progress))}
                transform="rotate(-90 105 105)"
                style={{ transition: 'stroke-dashoffset 0.7s linear, stroke 0.5s ease' }}
              />
              <text x="105" y="88" textAnchor="middle" fill="#38BDF8" fontSize="10" fontWeight="800" letterSpacing="1.6">
                {selectedPreset.label.toUpperCase()}
              </text>
              <text x="105" y="120" textAnchor="middle" fill="#FFFFFF" fontSize="32" fontWeight="800" className="mono">
                {minsText}:{secsText}
              </text>
              <text x="105" y="140" textAnchor="middle" fill="#94A3B8" fontSize="11">
                {strictMode ? 'Settings locked' : 'Standard mode'}
              </text>
            </svg>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {PRESETS.map((preset) => {
              const active = preset.label === selectedPreset.label;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setSelectedPreset(preset);
                    onButtonReact();
                  }}
                  style={{
                    flex: '1 1 45%',
                    padding: '9px 12px',
                    borderRadius: 12,
                    border: active ? `1px solid ${personality.accent}` : '1px solid rgba(255,255,255,0.1)',
                    background: active ? personality.accentSoft : 'rgba(255,255,255,0.03)',
                    color: '#FFFFFF',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  {preset.label} — <span style={{ color: personality.accent }}>{preset.minutes}m</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* B. DISTRACTION SHIELD */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="glass-panel"
          style={{ borderRadius: 26, padding: 28 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#22C55E' }}>B. DISTRACTION SHIELD</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#22C55E', fontWeight: 700 }}>
              <ShieldCheck size={15} />
              {shields.filter((s) => s.enabled).length}/6 Active
            </span>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            {shields.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setShields((prev) =>
                    prev.map((s) => (s.id === item.id ? { ...s, enabled: !s.enabled } : s))
                  );
                  onButtonReact();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '11px 14px',
                  borderRadius: 14,
                  background: item.enabled ? 'rgba(34, 197, 94, 0.08)' : 'rgba(255,255,255,0.02)',
                  border: item.enabled
                    ? '1px solid rgba(34, 197, 94, 0.28)'
                    : '1px solid rgba(255,255,255,0.08)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {item.id === 'web' ? (
                    <Globe size={17} color="#38BDF8" />
                  ) : (
                    <PlayCircle size={17} color={item.enabled ? '#22C55E' : '#64748B'} />
                  )}
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{item.name}</div>
                    <div style={{ fontSize: 11.5, color: '#94A3B8' }}>{item.sub}</div>
                  </div>
                </div>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    background: item.enabled ? '#22C55E' : 'rgba(255,255,255,0.1)',
                    color: item.enabled ? '#070B14' : '#CBD5E1',
                  }}
                >
                  {item.enabled ? 'ON' : 'OFF'}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* C. REAL SCREEN TIME (DEMO) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="glass-panel"
          style={{ borderRadius: 26, padding: 28 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#C084FC' }}>C. REAL SCREEN TIME</span>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 700,
                background: 'rgba(168, 85, 247, 0.16)',
                color: '#D8B4FE',
                border: '1px solid rgba(168, 85, 247, 0.35)',
              }}
            >
              Interactive Demo • Sample Data
            </span>
          </div>

          <p style={{ margin: '0 0 14px', fontSize: 12.5, color: '#94A3B8' }}>
            Illustration of on-device <code style={{ color: '#E2E8F0' }}>UsageEvents</code> output. Values below are sample demonstrations, not live phone data.
          </p>

          <div style={{ display: 'grid', gap: 12 }}>
            {DEMO_USAGE_APPS.map((app) => (
              <div
                key={app.pkg}
                style={{
                  padding: 14,
                  borderRadius: 16,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{app.name}</span>{' '}
                    <span style={{ fontSize: 11.5, color: '#94A3B8' }}>• Limit: {app.limit}</span>
                  </div>
                  <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#E2E8F0' }}>
                    {app.used}
                  </span>
                </div>

                <div style={{ height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginBottom: 8 }}>
                  <div
                    style={{
                      width: `${app.pct}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: app.blocked ? '#EF4444' : '#C084FC',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: app.blocked ? '#FCA5A5' : '#A78BFA' }}>
                  <span>Remaining: {app.remaining}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                    <Clock size={12} />
                    {app.closeEta}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* D. ANALYTICS AND SCHEDULES */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="glass-panel"
          style={{ borderRadius: 26, padding: 28 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#F4CA44' }}>D. ANALYTICS &amp; SCHEDULES</span>
            <BarChart3 size={16} color="#F4CA44" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 18 }}>
            <div style={{ padding: 12, borderRadius: 14, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="mono" style={{ fontSize: 20, fontWeight: 800, color: '#F4CA44' }}>12d</div>
              <div style={{ fontSize: 11.5, color: '#94A3B8' }}>Focus Streak</div>
            </div>
            <div style={{ padding: 12, borderRadius: 14, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="mono" style={{ fontSize: 20, fontWeight: 800, color: '#38BDF8' }}>28</div>
              <div style={{ fontSize: 11.5, color: '#94A3B8' }}>Sessions</div>
            </div>
            <div style={{ padding: 12, borderRadius: 14, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="mono" style={{ fontSize: 20, fontWeight: 800, color: '#22C55E' }}>64</div>
              <div style={{ fontSize: 11.5, color: '#94A3B8' }}>Blocked</div>
            </div>
          </div>

          {/* 7-Day Activity Chart */}
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: 'rgba(255,255,255,0.025)',
              border: '1px solid rgba(255,255,255,0.07)',
              marginBottom: 14,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 12 }}>7-Day Focus Activity (Demo)</div>
            <div style={{ height: 92, display: 'flex', alignItems: 'flex-end', gap: 10 }}>
              {WEEKLY_DATA.map((d) => (
                <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 24,
                      height: `${Math.round((d.mins / 115) * 62)}px`,
                      borderRadius: 6,
                      background: `linear-gradient(180deg, ${personality.accent}, rgba(255,255,255,0.18))`,
                      transition: 'background 0.5s ease',
                    }}
                  />
                  <span style={{ fontSize: 11, color: '#94A3B8', marginTop: 6 }}>{d.day}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly Schedule Example */}
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: 'rgba(255,255,255,0.025)',
              border: '1px solid rgba(255,255,255,0.07)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Calendar size={17} color="#F4CA44" />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>Evening Study Block</div>
                <div style={{ fontSize: 11.5, color: '#94A3B8' }}>19:00 – 21:00 • Mon – Fri</div>
              </div>
            </div>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: '#22C55E' }}>Scheduled</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
