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
    coreColor: '#0284C7',
    rimColor: '#7DD3FC',
    bgGradient:
      'radial-gradient(circle at 74% 20%, rgba(56, 189, 248, 0.18), transparent 52%), radial-gradient(circle at 18% 75%, rgba(224, 242, 254, 0.85), #F5F5F7 75%)',
    accent: '#0071E3',
    accentSoft: 'rgba(0, 113, 227, 0.10)',
    particleColor: '#0EA5E9',
    expression: {
      eyeScaleY: 0.94,
      browAngle: 0.12,
      mouthCurve: 0.22,
      pupilScale: 0.96,
      wobbleAmp: 0.04,
      idleSpeed: 1.45,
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
    coreColor: '#16A34A',
    rimColor: '#86EFAC',
    bgGradient:
      'radial-gradient(circle at 74% 20%, rgba(34, 197, 94, 0.16), transparent 52%), radial-gradient(circle at 18% 75%, rgba(220, 252, 231, 0.8), #F5F5F7 75%)',
    accent: '#16A34A',
    accentSoft: 'rgba(22, 163, 74, 0.10)',
    particleColor: '#22C55E',
    expression: {
      eyeScaleY: 0.9,
      browAngle: 0.2,
      mouthCurve: 0.1,
      pupilScale: 0.94,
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
    coreColor: '#7E22CE',
    rimColor: '#D8B4FE',
    bgGradient:
      'radial-gradient(circle at 74% 20%, rgba(168, 85, 247, 0.16), transparent 52%), radial-gradient(circle at 18% 75%, rgba(243, 232, 255, 0.8), #F5F5F7 75%)',
    accent: '#9333EA',
    accentSoft: 'rgba(147, 51, 234, 0.10)',
    particleColor: '#A855F7',
    expression: {
      eyeScaleY: 1.06,
      browAngle: -0.1,
      mouthCurve: 0.25,
      pupilScale: 1.04,
      wobbleAmp: 0.048,
      idleSpeed: 1.75,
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
    coreColor: '#D97706',
    rimColor: '#FDE68A',
    bgGradient:
      'radial-gradient(circle at 74% 20%, rgba(244, 202, 68, 0.22), transparent 52%), radial-gradient(circle at 18% 75%, rgba(254, 243, 199, 0.8), #F5F5F7 75%)',
    accent: '#B45309',
    accentSoft: 'rgba(217, 119, 6, 0.11)',
    particleColor: '#EAB308',
    expression: {
      eyeScaleY: 1.0,
      browAngle: -0.04,
      mouthCurve: 0.36,
      pupilScale: 1.0,
      wobbleAmp: 0.042,
      idleSpeed: 1.55,
    },
    floatingStat: {
      title: 'Focus Streak',
      value: '12 Days',
      sub: '100% Local • Zero Cloud',
    },
  },
];
