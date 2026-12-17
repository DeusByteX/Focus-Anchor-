import { useState } from 'react';
import { Anchor, Menu, X } from 'lucide-react';
import { SlimePersonality } from '../data/personalities';

interface NavbarProps {
  personality: SlimePersonality;
  onButtonReact: () => void;
}

export function Navbar({ personality, onButtonReact }: NavbarProps) {
  const [open, setOpen] = useState(false);

  const links = [
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Privacy', href: '#privacy' },
    { label: 'Download', href: '#download' },
  ];

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        background: 'rgba(7, 11, 20, 0.72)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: '0 auto',
          padding: '14px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <a
          href="#"
          onClick={onButtonReact}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}
        >
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              display: 'grid',
              placeItems: 'center',
              background: personality.accentSoft,
              border: `1px solid ${personality.accent}`,
              color: personality.accent,
              transition: 'all 0.5s ease',
            }}
          >
            <Anchor size={18} />
          </span>
          <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>
            FocusAnchor
          </span>
        </a>

        <nav className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              style={{
                fontSize: 14,
                fontWeight: 500,
                color: '#CBD5E1',
                transition: 'color 0.2s ease',
              }}
            >
              {item.label}
            </a>
          ))}
          <a
            href="/FocusAnchor-release.apk"
            download
            onClick={onButtonReact}
            style={{
              padding: '9px 18px',
              borderRadius: 999,
              fontSize: 13.5,
              fontWeight: 700,
              background: personality.accent,
              color: '#070B14',
              transition: 'background 0.5s ease, transform 0.2s ease',
            }}
          >
            Download APK
          </a>
        </nav>

        <button
          type="button"
          className="mobile-nav-btn"
          aria-label="Toggle navigation"
          onClick={() => setOpen((v) => !v)}
          style={{
            display: 'none',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: '#FFFFFF',
            borderRadius: 10,
            padding: 8,
            cursor: 'pointer',
          }}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && (
        <div
          style={{
            padding: '12px 24px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              style={{ padding: '8px 4px', fontSize: 15, color: '#E2E8F0' }}
            >
              {item.label}
            </a>
          ))}
          <a
            href="/FocusAnchor-release.apk"
            download
            onClick={() => {
              setOpen(false);
              onButtonReact();
            }}
            style={{
              marginTop: 4,
              padding: '12px 18px',
              borderRadius: 14,
              textAlign: 'center',
              fontWeight: 700,
              background: personality.accent,
              color: '#070B14',
            }}
          >
            Download for Android
          </a>
        </div>
      )}
    </header>
  );
}
