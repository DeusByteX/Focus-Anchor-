export interface BrandGuide {
  id: string;
  name: string;
  osLabel: string;
  steps: string[];
  note: string;
}

export const ANDROID_BRAND_GUIDES: BrandGuide[] = [
  {
    id: 'pixel',
    name: 'Google Pixel / Stock Android',
    osLabel: 'Android 13 – 17',
    steps: [
      'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield or Usage Access.',
      'In Android Settings, tap the greyed-out FocusAnchor entry once so the "Restricted setting" dialog appears, then tap OK.',
      'Return to FocusAnchor and tap "Open App Info" → tap ⋮ (top-right) → "Allow restricted settings" and verify with PIN or fingerprint.',
      'Go back to Accessibility and Usage Access and switch FocusAnchor ON.',
    ],
    note: 'Android requires triggering the Restricted setting dialog once before the ⋮ menu option becomes visible.',
  },
  {
    id: 'samsung',
    name: 'Samsung One UI',
    osLabel: 'One UI 5 – 8',
    steps: [
      'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield.',
      'Under Installed apps, tap the greyed-out FocusAnchor entry once to trigger Samsung’s Restricted setting notice.',
      'Tap "Open App Info" in FocusAnchor → tap ⋮ (top-right) → "Allow restricted settings" → verify biometrics/PIN.',
      'Return to Accessibility → Installed apps and enable FocusAnchor.',
    ],
    note: 'Also set Battery usage to "Unrestricted" in App Info if One UI aggressively sleeps background services.',
  },
  {
    id: 'xiaomi',
    name: 'Xiaomi / POCO HyperOS',
    osLabel: 'HyperOS / MIUI',
    steps: [
      'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield.',
      'Tap the greyed-out FocusAnchor entry once under Downloaded apps so HyperOS registers the prompt.',
      'Tap "Open App Info" → scroll to the bottom and toggle "Allow restricted settings" ON (or tap ⋮ top-right if shown).',
      'Return to Downloaded apps and switch FocusAnchor ON.',
    ],
    note: 'Enable "Autostart" in App Info so FocusTimerService stays active during long study sessions.',
  },
  {
    id: 'oneplus',
    name: 'OnePlus',
    osLabel: 'OxygenOS 13 – 16',
    steps: [
      'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield.',
      'Tap the greyed-out FocusAnchor item once to trigger the Restricted setting notice.',
      'Tap "Open App Info" → tap ⋮ (top-right) → "Allow restricted settings" and confirm.',
      'Return to Accessibility and enable FocusAnchor.',
    ],
    note: 'Lock FocusAnchor in Recents or allow background activity if OxygenOS pauses the foreground timer.',
  },
  {
    id: 'oppo',
    name: 'OPPO',
    osLabel: 'ColorOS 13 – 16',
    steps: [
      'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield.',
      'Tap the greyed-out FocusAnchor entry once so ColorOS displays the Restricted setting prompt.',
      'Open FocusAnchor App Info → tap ⋮ (top-right) → "Allow restricted settings".',
      'Return to Accessibility and Usage Access and turn FocusAnchor ON.',
    ],
    note: 'In App Info → Battery usage, enable "Allow background activity" for uninterrupted timer enforcement.',
  },
  {
    id: 'realme',
    name: 'Realme',
    osLabel: 'Realme UI 4 – 6',
    steps: [
      'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield.',
      'Tap the greyed-out FocusAnchor entry once to trigger the Restricted setting popup.',
      'Tap "Open App Info" → tap ⋮ (top-right) → "Allow restricted settings".',
      'Go back to Accessibility and switch FocusAnchor ON.',
    ],
    note: 'If the ⋮ menu does not appear, confirm you tapped the greyed-out FocusAnchor service at least once first.',
  },
  {
    id: 'vivo',
    name: 'Vivo',
    osLabel: 'FuntouchOS / OriginOS',
    steps: [
      'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield.',
      'Tap the greyed-out FocusAnchor service once to trigger the Restricted setting popup.',
      'Open FocusAnchor App Info → tap ⋮ (top-right) or scroll to the bottom → "Allow restricted settings".',
      'Return to Accessibility and enable FocusAnchor.',
    ],
    note: 'In Vivo Battery settings, set Background power consumption to "High background power" for FocusAnchor.',
  },
  {
    id: 'iqoo',
    name: 'iQOO',
    osLabel: 'FuntouchOS / OriginOS',
    steps: [
      'Open FocusAnchor → tap the Shield icon → tap Enable on Accessibility Shield.',
      'Tap the greyed-out FocusAnchor entry once to reveal the Restricted setting notice.',
      'Open FocusAnchor App Info → tap ⋮ (top-right) or scroll down → "Allow restricted settings".',
      'Return to Accessibility and switch FocusAnchor ON.',
    ],
    note: 'Disable Monster/Game Mode auto-clear for FocusAnchor if you study while gaming apps are installed.',
  },
];
