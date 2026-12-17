import { useState } from 'react';
import { Shield, Lock, EyeOff, Download, RefreshCw, CheckCircle2, Smartphone } from 'lucide-react';
import { ANDROID_BRAND_GUIDES } from '../data/androidGuide';
import { SlimePersonality } from '../data/personalities';

interface PrivacyAndGuideProps {
  personality: SlimePersonality;
  onButtonReact: () => void;
}

const PRIVACY_PILLARS = [
  { title: '100% On-Device Processing', desc: 'Accessibility & UsageEvents checks never leave your phone.' },
  { title: 'Local-First Storage', desc: 'Private SharedPreferences (MODE_PRIVATE) with allowBackup="false".' },
  { title: 'No Telemetry or Cloud Tracking', desc: 'Zero external analytics, crash-reporting, or tracking servers.' },
  { title: 'Zero Advertisements', desc: 'No ad networks, no third-party tracking SDKs, ever.' },
];

export function PrivacyAndGuide({ personality, onButtonReact }: PrivacyAndGuideProps) {
  const [selectedBrandId, setSelectedBrandId] = useState(ANDROID_BRAND_GUIDES[0].id);
  const activeGuide =
    ANDROID_BRAND_GUIDES.find((b) => b.id === selectedBrandId) ?? ANDROID_BRAND_GUIDES[0];

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '20px 24px 80px' }}>
      {/* PRIVACY & SECURITY */}
      <section id="privacy" style={{ marginBottom: 68 }}>
        <div
          className="glass-panel"
          style={{
            borderRadius: 30,
            padding: 'clamp(24px, 4vw, 44px)',
            border: '1px solid rgba(244, 202, 68, 0.25)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#F4CA44', fontSize: 12.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>
            <Shield size={16} />
            Privacy &amp; Device Security
          </div>

          <h2 style={{ margin: '0 0 12px', fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Your focus is personal. Your data should be too.
          </h2>
          <p style={{ margin: '0 0 28px', color: '#94A3B8', maxWidth: 640, fontSize: 15.5 }}>
            FocusAnchor is architected so all screen-time tracking, website checks, and app locks stay strictly inside your phone. Banking and UPI payment apps are explicitly excluded.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 14 }}>
            {PRIVACY_PILLARS.map((item) => (
              <div
                key={item.title}
                style={{
                  padding: 18,
                  borderRadius: 18,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, fontWeight: 700, fontSize: 14.5 }}>
                  <EyeOff size={15} color="#F4CA44" />
                  {item.title}
                </div>
                <div style={{ fontSize: 13, color: '#94A3B8', lineHeight: 1.5 }}>{item.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* IN-APP UPDATES & ANDROID RESTRICTED SETTINGS GUIDE */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24, marginBottom: 68 }}>
        {/* In-App Updates */}
        <div className="glass-panel" style={{ borderRadius: 26, padding: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: personality.accent, fontSize: 12.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>
            <RefreshCw size={15} />
            Built-In App Updater
          </div>
          <h3 style={{ margin: '0 0 12px', fontSize: 22, fontWeight: 800 }}>
            Signature-verified in-app updates
          </h3>
          <p style={{ margin: '0 0 18px', color: '#94A3B8', fontSize: 14 }}>
            FocusAnchor checks for updates without third-party stores and verifies integrity before installing:
          </p>
          <div style={{ display: 'grid', gap: 10 }}>
            {[
              'Checks update.json over HTTPS for newer versionCode / versionName.',
              'Downloads the APK inside the app with live progress.',
              'Verifies package identity (com.focusanchor.focus_anchor).',
              'Verifies SHA-256 signing certificate matches the installed app.',
              'Launches Android’s native package installer via FileProvider.',
            ].map((step) => (
              <div key={step} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13.5, color: '#CBD5E1' }}>
                <CheckCircle2 size={16} color="#22C55E" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Android Restricted Settings Guide */}
        <div className="glass-panel" style={{ borderRadius: 26, padding: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#38BDF8', fontSize: 12.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>
            <Smartphone size={15} />
            Android 13 – 17 Setup Guide
          </div>
          <h3 style={{ margin: '0 0 12px', fontSize: 22, fontWeight: 800 }}>
            Allow Restricted Settings
          </h3>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
            {ANDROID_BRAND_GUIDES.map((b) => {
              const active = b.id === selectedBrandId;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setSelectedBrandId(b.id);
                    onButtonReact();
                  }}
                  style={{
                    padding: '6px 11px',
                    borderRadius: 999,
                    border: active ? `1px solid ${personality.accent}` : '1px solid rgba(255,255,255,0.1)',
                    background: active ? personality.accentSoft : 'rgba(255,255,255,0.03)',
                    color: active ? personality.accent : '#CBD5E1',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {b.name}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 12, color: personality.accent, fontWeight: 700, marginBottom: 10 }}>
            {activeGuide.name} • {activeGuide.osLabel}
          </div>

          <div style={{ display: 'grid', gap: 10, marginBottom: 12 }}>
            {activeGuide.steps.map((s, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, color: '#E2E8F0' }}>
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: personality.accentSoft,
                    color: personality.accent,
                    fontSize: 11.5,
                    fontWeight: 800,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {idx + 1}
                </span>
                <span>{s}</span>
              </div>
            ))}
          </div>

          <div style={{ fontSize: 12, color: '#94A3B8', padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.03)' }}>
            Note: {activeGuide.note}
          </div>
        </div>
      </section>

      {/* DIRECT APK DOWNLOAD */}
      <section id="download">
        <div
          className="glass-panel"
          style={{
            borderRadius: 30,
            padding: 'clamp(26px, 4vw, 44px)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 28,
            alignItems: 'center',
            border: `1px solid ${personality.accent}44`,
          }}
        >
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: personality.accent, marginBottom: 8 }}>
              Direct Release APK
            </div>
            <h2 style={{ margin: '0 0 10px', fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', fontWeight: 800 }}>
              Download FocusAnchor v1.0.1
            </h2>
            <p style={{ margin: '0 0 22px', color: '#94A3B8', fontSize: 15 }}>
              Signed release build for Android 7.0 – 17. Includes the in-app updater, real screen-time engine, and full distraction shield.
            </p>
            <a
              href="/FocusAnchor-release.apk"
              download
              onClick={onButtonReact}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '15px 28px',
                borderRadius: 999,
                background: personality.accent,
                color: '#070B14',
                fontWeight: 800,
                fontSize: 15.5,
              }}
            >
              <Download size={18} />
              Download for Android (51.2 MB)
            </a>
          </div>

          <div
            style={{
              padding: 20,
              borderRadius: 20,
              background: 'rgba(7, 11, 20, 0.72)',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'grid',
              gap: 12,
              fontSize: 13.5,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: '#94A3B8' }}>Package</span>
              <code style={{ color: '#38BDF8' }}>com.focusanchor.focus_anchor</code>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: '#94A3B8' }}>Version</span>
              <strong>v1.0.1 (Build 2)</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: '#94A3B8' }}>Android SDK</span>
              <strong>API 24 – 37 (Android 7 – 17)</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ color: '#94A3B8' }}>Security</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#22C55E', fontWeight: 700 }}>
                <Lock size={13} /> R8 + Release Signed
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
