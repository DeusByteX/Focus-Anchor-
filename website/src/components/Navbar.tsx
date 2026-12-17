import { useState } from 'react';
import { Anchor, Download, Menu, Moon, Sun, X } from 'lucide-react';
import { SLIME_PERSONALITIES, SlimePersonality } from '../data/personalities';

interface NavbarProps {
  personality: SlimePersonality;
  activeIndex: number;
  onSelectPersonality: (index: number) => void;
  onButtonReact: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function Navbar({
  personality,
  activeIndex,
  onSelectPersonality,
  onButtonReact,
  isDark,
  onToggleTheme,
}: NavbarProps) {
  const [open, setOpen] = useState(false);

  return (
    <header
      style={{
        position: 'sticky',
        top: 14,
        zIndex: 50,
        maxWidth: 1020,
        margin: '0 auto',
        padding: '0 16px',
      }}
    >
      <div
        className="glass-panel"
        style={{
          borderRadius: 999,
          padding: '8px 14px 8px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        {/* Left: Brand */}
        <a
          href="#"
          onClick={onButtonReact}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 9, flexShrink: 0 }}
        >
          <span
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              display: 'grid',
              placeItems: 'center',
              background: personality.accent,
              color: '#FFFFFF',
              transition: 'background 0.5s ease',
            }}
          >
            <Anchor size={15} />
          </span>
          <span style={{ fontSize: 15.5, fontWeight: 700, letterSpacing: '-0.02em' }}>
            FocusAnchor
          </span>
        </a>

        {/* Center: 4 Slime Personality Tabs */}
        <nav
          className="desktop-nav"
          aria-label="Slime Personalities"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '3px',
            borderRadius: 999,
            background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.045)',
          }}
        >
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
                  padding: '6px 14px',
                  borderRadius: 999,
                  border: active ? `1px solid ${p.accent}55` : '1px solid transparent',
                  background: active ? p.accentSoft : 'transparent',
                  color: active ? p.accent : isDark ? '#94A3B8' : '#6E6E73',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.25s ease',
                }}
              >
                {p.label.replace(' Slime', '')}
              </button>
            );
          })}
        </nav>

        {/* Right: Quick Nav + Theme + Download */}
        <div className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <a
            href="#features"
            style={{ fontSize: 12.5, fontWeight: 600, color: isDark ? '#CBD5E1' : '#424245' }}
          >
            Features
          </a>
          <a
            href="#privacy"
            style={{ fontSize: 12.5, fontWeight: 600, color: isDark ? '#CBD5E1' : '#424245' }}
          >
            Privacy
          </a>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle light or dark theme"
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.08)',
              background: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
              color: isDark ? '#F8FAFC' : '#1D1D1F',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <a
            href="/FocusAnchor-release.apk"
            download
            onClick={onButtonReact}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 999,
              fontSize: 12.5,
              fontWeight: 700,
              background: personality.accent,
              color: '#FFFFFF',
              transition: 'background 0.5s ease',
            }}
          >
            <Download size={13} />
            APK
          </a>
        </div>

        {/* Mobile Toggle */}
        <div className="mobile-nav-btn" style={{ display: 'none', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(0,0,0,0.08)',
              background: 'transparent',
              color: 'inherit',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setOpen((v) => !v)}
            style={{
              background: 'transparent',
              border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(0,0,0,0.1)',
              color: 'inherit',
              borderRadius: 999,
              padding: 7,
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <div
          className="glass-panel"
          style={{
            marginTop: 8,
            borderRadius: 22,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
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
                    flex: '1 1 45%',
                    padding: '8px 12px',
                    borderRadius: 12,
                    border: active ? `1px solid ${p.accent}` : '1px solid rgba(128,128,128,0.2)',
                    background: active ? p.accentSoft : 'transparent',
                    color: active ? p.accent : 'inherit',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {p.label.replace(' Slime', '')}
                </button>
              );
            })}
          </div>
          <a
            href="/FocusAnchor-release.apk"
            download
            onClick={() => {
              setOpen(false);
              onButtonReact();
            }}
            style={{
              padding: '11px 16px',
              borderRadius: 999,
              textAlign: 'center',
              fontWeight: 700,
              background: personality.accent,
              color: '#FFFFFF',
            }}
          >
            Download for Android
          </a>
        </div>
      )}
    </header>
  );
}
