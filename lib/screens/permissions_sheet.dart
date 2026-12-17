import 'package:flutter/material.dart';
import '../state/focus_controller.dart';

enum _DeviceBrand { stock, samsung, xiaomi, oneplus, vivo }

class PermissionsSheet extends StatefulWidget {
  const PermissionsSheet({super.key, required this.controller});

  final FocusController controller;

  @override
  State<PermissionsSheet> createState() => _PermissionsSheetState();
}

class _PermissionsSheetState extends State<PermissionsSheet> {
  late _DeviceBrand _selectedBrand;

  @override
  void initState() {
    super.initState();
    _selectedBrand = _detectBrand(widget.controller.permissions.manufacturer);
  }

  static _DeviceBrand _detectBrand(String manufacturer) {
    final m = manufacturer.toLowerCase();
    if (m.contains('samsung')) return _DeviceBrand.samsung;
    if (m.contains('xiaomi') || m.contains('redmi') || m.contains('poco')) {
      return _DeviceBrand.xiaomi;
    }
    if (m.contains('oneplus') || m.contains('oppo') || m.contains('realme')) {
      return _DeviceBrand.oneplus;
    }
    if (m.contains('vivo') || m.contains('iqoo')) return _DeviceBrand.vivo;
    return _DeviceBrand.stock;
  }

  static String _brandLabel(_DeviceBrand b) => switch (b) {
        _DeviceBrand.stock => 'Pixel / Stock',
        _DeviceBrand.samsung => 'Samsung',
        _DeviceBrand.xiaomi => 'Xiaomi / POCO',
        _DeviceBrand.oneplus => 'OnePlus / Oppo',
        _DeviceBrand.vivo => 'Vivo / iQOO',
      };

  static List<String> _brandSteps(_DeviceBrand brand, int sdkInt) {
    final versionNote = sdkInt >= 35
        ? 'On Android 15–17, you MUST tap the greyed-out FocusAnchor entry first so Android reveals the unlock option.'
        : 'On Android 13–14, tap the greyed-out FocusAnchor entry once before opening App Info.';

    final step3 = switch (brand) {
      _DeviceBrand.stock =>
        'Tap the ⋮ menu (top-right of App Info) → "Allow restricted settings" and confirm with your PIN or fingerprint.',
      _DeviceBrand.samsung =>
        'On Samsung One UI, tap ⋮ (top-right of App Info) → "Allow restricted settings" → verify PIN/biometrics.',
      _DeviceBrand.xiaomi =>
        'On HyperOS / MIUI, scroll to the bottom of App Info and enable "Allow restricted settings" (or tap ⋮ top-right if shown).',
      _DeviceBrand.oneplus =>
        'On OxygenOS / ColorOS / Realme UI, tap ⋮ (top-right of App Info) → "Allow restricted settings".',
      _DeviceBrand.vivo =>
        'On FuntouchOS / OriginOS, tap ⋮ (top-right of App Info) or scroll to the bottom → "Allow restricted settings".',
    };

    return [
      'Tap "Enable" on Accessibility Shield or Usage Access above, then tap FocusAnchor (even if greyed out) to trigger the "Restricted setting" popup and tap OK. ($versionNote)',
      'Return here and tap "Open App Info" below.',
      step3,
      'Go back to Accessibility and Usage Access and switch FocusAnchor ON.',
    ];
  }

  @override
  Widget build(BuildContext context) {
    final controller = widget.controller;
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final p = controller.permissions;
        final scheme = Theme.of(context).colorScheme;
        final androidLabel = p.androidRelease.isNotEmpty
            ? 'Android ${p.androidRelease} (API ${p.androidSdkInt})'
            : 'API ${p.androidSdkInt}';
        final brandDetected = p.manufacturer.isNotEmpty
            ? '${p.manufacturer} • $androidLabel'
            : androidLabel;
        final steps = _brandSteps(_selectedBrand, p.androidSdkInt);

        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(Icons.verified_user_rounded, color: scheme.primary),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          'Permissions & Android Security Setup',
                          style: Theme.of(context)
                              .textTheme
                              .titleMedium
                              ?.copyWith(fontWeight: FontWeight.bold),
                        ),
                      ),
                      IconButton(
                        onPressed: controller.refreshPermissionsAndUsage,
                        icon: const Icon(Icons.refresh_rounded),
                        tooltip: 'Refresh status',
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'All blocking runs 100% locally on your device. Grant these permissions so FocusAnchor can enforce sessions and track limits.',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  const SizedBox(height: 14),
                  _PermissionTile(
                    title: 'Accessibility Shield',
                    subtitle:
                        'Required to detect blocked apps, Shorts/Reels, and blocked websites.',
                    granted: p.accessibility,
                    onTap: controller.openAccessibilitySettings,
                  ),
                  _PermissionTile(
                    title: 'Usage Access',
                    subtitle:
                        'Required to measure daily app screen time and enforce limits.',
                    granted: p.usageStats,
                    onTap: controller.openUsageAccessSettings,
                  ),
                  _PermissionTile(
                    title: 'Display Over Other Apps',
                    subtitle:
                        'Allows showing the FocusAnchor block screen over distractions.',
                    granted: p.overlay,
                    onTap: controller.openOverlaySettings,
                  ),
                  _PermissionTile(
                    title: 'Notifications',
                    subtitle:
                        'Shows your live focus countdown in the notification shade.',
                    granted: p.notifications,
                    onTap: controller.requestNotificationPermission,
                  ),
                  if (p.accessibility) ...[
                    const SizedBox(height: 8),
                    Card(
                      child: ListTile(
                        leading: Icon(Icons.account_balance_wallet_outlined,
                            color: scheme.primary),
                        title: const Text('UPI / Banking Payment Notice',
                            style: TextStyle(
                                fontWeight: FontWeight.w600, fontSize: 13.5)),
                        subtitle: const Text(
                          'Payment apps (GPay, PhonePe, Paytm) block transactions whenever a sideloaded Accessibility Service is active. Toggle Accessibility OFF while paying, then turn it back ON.',
                          style: TextStyle(fontSize: 11.5),
                        ),
                        trailing: TextButton(
                          onPressed: controller.openAccessibilitySettings,
                          child: const Text('Toggle'),
                        ),
                      ),
                    ),
                  ],
                  if (!p.accessibility || !p.usageStats) ...[
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: scheme.secondaryContainer.withValues(alpha: 0.45),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: scheme.primary.withValues(alpha: 0.25),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Icon(Icons.info_outline_rounded,
                                  size: 18, color: scheme.primary),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'How to Unlock "Restricted Settings"',
                                  style: Theme.of(context)
                                      .textTheme
                                      .labelLarge
                                      ?.copyWith(fontWeight: FontWeight.bold),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Detected: $brandDetected',
                            style: TextStyle(
                              fontSize: 11.5,
                              color: scheme.primary,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(height: 8),
                          SingleChildScrollView(
                            scrollDirection: Axis.horizontal,
                            child: Row(
                              children: _DeviceBrand.values.map((b) {
                                final sel = _selectedBrand == b;
                                return Padding(
                                  padding: const EdgeInsets.only(right: 6),
                                  child: ChoiceChip(
                                    label: Text(_brandLabel(b),
                                        style: const TextStyle(fontSize: 11.5)),
                                    selected: sel,
                                    onSelected: (_) =>
                                        setState(() => _selectedBrand = b),
                                  ),
                                );
                              }).toList(),
                            ),
                          ),
                          const SizedBox(height: 10),
                          if (p.androidSdkInt < 33)
                            const Text(
                              'Your Android version (12 or older) does not lock Restricted Settings—simply tap Enable above and turn FocusAnchor ON.',
                              style: TextStyle(fontSize: 12.5, height: 1.4),
                            )
                          else
                            ...List.generate(steps.length, (i) {
                              return Padding(
                                padding: const EdgeInsets.only(bottom: 8),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    CircleAvatar(
                                      radius: 10,
                                      backgroundColor: scheme.primary
                                          .withValues(alpha: 0.2),
                                      child: Text(
                                        '${i + 1}',
                                        style: TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.bold,
                                          color: scheme.primary,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Text(
                                        steps[i],
                                        style: const TextStyle(
                                            fontSize: 12.5, height: 1.35),
                                      ),
                                    ),
                                  ],
                                ),
                              );
                            }),
                          const SizedBox(height: 6),
                          SizedBox(
                            width: double.infinity,
                            child: FilledButton.tonalIcon(
                              onPressed: controller.openAppInfoSettings,
                              icon: const Icon(
                                  Icons.settings_applications_rounded,
                                  size: 18),
                              label: const Text('Open App Info'),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _PermissionTile extends StatelessWidget {
  const _PermissionTile({
    required this.title,
    required this.subtitle,
    required this.granted,
    required this.onTap,
  });

  final String title;
  final String subtitle;
  final bool granted;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: ListTile(
        leading: Icon(
          granted ? Icons.check_circle_rounded : Icons.radio_button_unchecked,
          color: granted ? Colors.greenAccent : scheme.outline,
        ),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w600)),
        subtitle: Text(subtitle, style: const TextStyle(fontSize: 12)),
        trailing: granted
            ? const Text('Active',
                style: TextStyle(
                    color: Colors.greenAccent, fontWeight: FontWeight.bold))
            : FilledButton.tonal(
                onPressed: onTap,
                child: const Text('Enable'),
              ),
      ),
    );
  }
}
