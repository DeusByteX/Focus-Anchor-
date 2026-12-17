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
        backdropFilter: 'saturate(180%) blur(20px)',
        WebkitBackdropFilter: 'saturate(180%) blur(20px)',
        background: 'rgba(251, 251, 253, 0.78)',
        borderBottom: '1px solid rgba(0, 0, 0, 0.07)',
      }}
    >
      <div
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: '13px 24px',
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
              width: 34,
              height: 34,
              borderRadius: 10,
              display: 'grid',
              placeItems: 'center',
              background: personality.accent,
              color: '#FFFFFF',
              transition: 'background 0.5s ease',
            }}
          >
            <Anchor size={17} />
          </span>
          <span style={{ fontSize: 17.5, fontWeight: 700, letterSpacing: '-0.02em', color: '#1D1D1F' }}>
            FocusAnchor
          </span>
        </a>

        <nav className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              style={{
                fontSize: 13.5,
                fontWeight: 500,
                color: '#424245',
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
              padding: '8px 16px',
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 600,
              background: personality.accent,
              color: '#FFFFFF',
              transition: 'background 0.5s ease',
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
            background: '#FFFFFF',
            border: '1px solid rgba(0, 0, 0, 0.1)',
            color: '#1D1D1F',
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
            background: 'rgba(255, 255, 255, 0.96)',
            borderTop: '1px solid rgba(0, 0, 0, 0.06)',
          }}
        >
          {links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              style={{ padding: '8px 4px', fontSize: 15, fontWeight: 500, color: '#1D1D1F' }}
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
              borderRadius: 999,
              textAlign: 'center',
              fontWeight: 600,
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
