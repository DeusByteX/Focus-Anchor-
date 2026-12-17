export type SlimePersonalityId = 'focus' | 'shield' | 'analytics' | 'guardian';

export interface SlimePersonality {
  id: SlimePersonalityId;
  label: string;
  badge: string;
  featureHeading: string;
  featureDescription: string;
  jellyColor: string;
  coreColor: string;
  rimColor: string;
  bgGradient: string;
  accent: string;
  accentSoft: string;
  particleColor: string;
  expression: {
    eyeScaleY: number;
    browAngle: number;
    mouthCurve: number;
    pupilScale: number;
    wobbleAmp: number;
    idleSpeed: number;
  };
  floatingStat: {
    title: string;
    value: string;
    sub: string;
  };
}

export const SLIME_PERSONALITIES: SlimePersonality[] = [
  {
    id: 'focus',
    label: 'Focus Slime',
    badge: 'Focus Timer & Strict Mode',
    featureHeading: 'Deep concentration, anchored in real time.',
    featureDescription:
      'Run 5–180 minute chronograph sessions or open stopwatches via a foreground service. Strict Mode locks early exits and Settings tampering.',
    jellyColor: '#38BDF8',
    coreColor: '#0EA5E9',
    rimColor: '#7DD3FC',
    bgGradient:
      'radial-gradient(circle at 70% 25%, rgba(56, 189, 248, 0.22), transparent 55%), radial-gradient(circle at 20% 80%, rgba(16, 32, 54, 0.9), #070B14 75%)',
    accent: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    particleColor: '#38BDF8',
    expression: {
      eyeScaleY: 0.92,
      browAngle: 0.16,
      mouthCurve: 0.18,
      pupilScale: 0.95,
      wobbleAmp: 0.045,
      idleSpeed: 1.5,
    },
    floatingStat: {
      title: 'Focus Session',
      value: '25:00',
      sub: 'Deep Study • Strict Mode',
    },
  },
  {
    id: 'shield',
    label: 'Shield Slime',
    badge: 'App & Short-Form Blocker',
    featureHeading: 'Blocks Shorts, Reels & distracting apps instantly.',
    featureDescription:
      'Stops YouTube Shorts, Instagram Reels, Facebook Reels, Snapchat Spotlight, blocked browsers, and chosen apps with a native lock screen.',
    jellyColor: '#22C55E',
    coreColor: '#10B981',
    rimColor: '#6EE7B7',
    bgGradient:
      'radial-gradient(circle at 70% 25%, rgba(34, 197, 94, 0.22), transparent 55%), radial-gradient(circle at 20% 80%, rgba(6, 40, 26, 0.88), #070B14 75%)',
    accent: '#22C55E',
    accentSoft: 'rgba(34, 197, 94, 0.16)',
    particleColor: '#34D399',
    expression: {
      eyeScaleY: 0.84,
      browAngle: 0.34,
      mouthCurve: -0.05,
      pupilScale: 0.9,
      wobbleAmp: 0.032,
      idleSpeed: 1.25,
    },
    floatingStat: {
      title: 'Blocked Distractions',
      value: '14',
      sub: 'Shorts, Reels & 5 Apps',
    },
  },
  {
    id: 'analytics',
    label: 'Analytics Slime',
    badge: 'Real Screen Time & Schedules',
    featureHeading: 'Second-level UsageEvents tracking & close-time ETA.',
    featureDescription:
      'Tracks exact foreground usage from midnight to now, predicts the exact clock time an app closes, and runs recurring weekly study schedules.',
    jellyColor: '#A855F7',
    coreColor: '#8B5CF6',
    rimColor: '#D8B4FE',
    bgGradient:
      'radial-gradient(circle at 70% 25%, rgba(168, 85, 247, 0.22), transparent 55%), radial-gradient(circle at 20% 80%, rgba(34, 16, 58, 0.88), #070B14 75%)',
    accent: '#C084FC',
    accentSoft: 'rgba(168, 85, 247, 0.16)',
    particleColor: '#C084FC',
    expression: {
      eyeScaleY: 1.12,
      browAngle: -0.14,
      mouthCurve: 0.24,
      pupilScale: 1.1,
      wobbleAmp: 0.055,
      idleSpeed: 1.85,
    },
    floatingStat: {
      title: 'Screen Time (Demo)',
      value: '33m 54s',
      sub: 'Closes in 18m (at 14:30)',
    },
  },
  {
    id: 'guardian',
    label: 'Guardian Slime',
    badge: '100% Local Privacy & Security',
    featureHeading: 'Your focus is personal. Your data stays on-device.',
    featureDescription:
      'Private SharedPreferences storage, allowBackup="false", UPI/banking safe-list, and SHA-256 signature-verified in-app updates.',
    jellyColor: '#F4CA44',
    coreColor: '#F59E0B',
    rimColor: '#FDE68A',
    bgGradient:
      'radial-gradient(circle at 70% 25%, rgba(244, 202, 68, 0.22), transparent 55%), radial-gradient(circle at 20% 80%, rgba(44, 32, 8, 0.85), #070B14 75%)',
    accent: '#F4CA44',
    accentSoft: 'rgba(244, 202, 68, 0.16)',
    particleColor: '#F4CA44',
    expression: {
      eyeScaleY: 1.0,
      browAngle: -0.05,
      mouthCurve: 0.42,
      pupilScale: 1.0,
      wobbleAmp: 0.048,
      idleSpeed: 1.6,
    },
    floatingStat: {
      title: 'Focus Streak',
      value: '12 Days',
      sub: '100% Local • Zero Cloud',
    },
  },
];
