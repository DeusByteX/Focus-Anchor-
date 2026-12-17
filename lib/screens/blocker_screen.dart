import 'dart:async';
import 'package:flutter/material.dart';
import '../state/focus_controller.dart';

class BlockerScreen extends StatefulWidget {
  const BlockerScreen({super.key, required this.controller});

  final FocusController controller;

  @override
  State<BlockerScreen> createState() => _BlockerScreenState();
}

class _BlockerScreenState extends State<BlockerScreen> {
  String _search = '';
  int _appFilter = 0; // 0=All, 1=Blocked, 2=With Limits
  final _websiteCtrl = TextEditingController();
  Timer? _usageRefreshTimer;

  @override
  void initState() {
    super.initState();
    _usageRefreshTimer = Timer.periodic(
      const Duration(seconds: 5),
      (_) => widget.controller.refreshUsageOnly(),
    );
  }

  @override
  void dispose() {
    _usageRefreshTimer?.cancel();
    _websiteCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final sf = c.shortFormConfig;
    final scheme = Theme.of(context).colorScheme;
    final filteredApps = c.installedApps.where((app) {
      if (_appFilter == 1 && !c.blockedApps.contains(app.packageName)) {
        return false;
      }
      if (_appFilter == 2 && !c.dailyLimits.containsKey(app.packageName)) {
        return false;
      }
      if (_search.isEmpty) return true;
      final q = _search.toLowerCase();
      return app.appName.toLowerCase().contains(q) ||
          app.packageName.toLowerCase().contains(q);
    }).toList();

    final shortFormCount = (sf.blockYouTubeShorts ? 1 : 0) +
        (sf.blockInstagramReels ? 1 : 0) +
        (sf.blockFacebookReels ? 1 : 0) +
        (sf.blockSnapchatSpotlight ? 1 : 0);

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 28),
      children: [
        // Hero Shield Summary Banner
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            gradient: LinearGradient(
              colors: [
                scheme.primary.withValues(alpha: 0.22),
                scheme.secondary.withValues(alpha: 0.10),
              ],
            ),
            border: Border.all(color: scheme.primary.withValues(alpha: 0.3)),
          ),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: scheme.primary.withValues(alpha: 0.18),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(Icons.shield_rounded, color: scheme.primary),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Active Protection Rules',
                        style: TextStyle(
                            fontSize: 15, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 3),
                    Text(
                      '${c.blockedApps.length} apps • ${c.blockedWebsites.length} websites • $shortFormCount feed shields',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      'Screen time today: ${FocusController.formatUsageDuration(c.totalUsageSecondsToday)}',
                      style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: scheme.primary),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: c.refreshUsageOnly,
                tooltip: 'Refresh screen time',
                icon: Icon(Icons.refresh_rounded, color: scheme.primary),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        _SectionHeader(
          title: 'Short-Form & Web Shield',
          icon: Icons.ondemand_video_rounded,
          color: scheme.primary,
        ),
        const SizedBox(height: 8),
        Card(
          child: Column(
            children: [
              _PlatformSwitchTile(
                title: 'Block YouTube Shorts',
                icon: Icons.play_circle_fill_rounded,
                badgeColor: const Color(0xFFEF4444),
                value: sf.blockYouTubeShorts,
                onChanged: (v) => c.updateShortFormConfig(
                  sf.copyWith(blockYouTubeShorts: v),
                ),
              ),
              const Divider(height: 1, indent: 56),
              _PlatformSwitchTile(
                title: 'Block Instagram Reels',
                icon: Icons.camera_alt_rounded,
                badgeColor: const Color(0xFFEC4899),
                value: sf.blockInstagramReels,
                onChanged: (v) => c.updateShortFormConfig(
                  sf.copyWith(blockInstagramReels: v),
                ),
              ),
              const Divider(height: 1, indent: 56),
              _PlatformSwitchTile(
                title: 'Block Facebook Reels',
                icon: Icons.video_library_rounded,
                badgeColor: const Color(0xFF3B82F6),
                value: sf.blockFacebookReels,
                onChanged: (v) => c.updateShortFormConfig(
                  sf.copyWith(blockFacebookReels: v),
                ),
              ),
              const Divider(height: 1, indent: 56),
              _PlatformSwitchTile(
                title: 'Block Snapchat Spotlight',
                icon: Icons.bolt_rounded,
                badgeColor: const Color(0xFFF59E0B),
                value: sf.blockSnapchatSpotlight,
                onChanged: (v) => c.updateShortFormConfig(
                  sf.copyWith(blockSnapchatSpotlight: v),
                ),
              ),
              const Divider(height: 1, indent: 56),
              _PlatformSwitchTile(
                title: 'Block Websites in Browsers',
                icon: Icons.public_off_rounded,
                badgeColor: const Color(0xFF06B6D4),
                value: sf.blockWebsites,
                onChanged: (v) => c.updateShortFormConfig(
                  sf.copyWith(blockWebsites: v),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        _SectionHeader(
          title: 'Blocked Websites',
          icon: Icons.language_rounded,
          color: scheme.secondary,
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _websiteCtrl,
                decoration: const InputDecoration(
                  hintText: 'e.g. reddit.com or x.com',
                  isDense: true,
                ),
              ),
            ),
            const SizedBox(width: 8),
            FilledButton(
              style: FilledButton.styleFrom(
                padding:
                    const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
              ),
              onPressed: () async {
                final ok = await c.addBlockedWebsite(_websiteCtrl.text);
                if (!context.mounted) return;
                if (ok) {
                  _websiteCtrl.clear();
                } else {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text('Enter a valid domain like reddit.com'),
                      duration: Duration(seconds: 2),
                    ),
                  );
                }
              },
              child: const Text('Add'),
            ),
          ],
        ),
        if (c.blockedWebsites.isNotEmpty) ...[
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: c.blockedWebsites
                .map(
                  (d) => InputChip(
                    avatar: const Icon(Icons.block_rounded, size: 15),
                    label: Text(d),
                    onDeleted: () => c.removeBlockedWebsite(d),
                  ),
                )
                .toList(),
          ),
        ],
        const SizedBox(height: 18),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Global Daily Screen Limit',
                        style: TextStyle(fontWeight: FontWeight.bold)),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: scheme.primary.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        c.globalLimitMinutes == 0
                            ? 'Off'
                            : '${c.globalLimitMinutes} min/day',
                        style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            color: scheme.primary),
                      ),
                    ),
                  ],
                ),
                Slider(
                  value: c.globalLimitMinutes.toDouble(),
                  min: 0,
                  max: 360,
                  divisions: 24,
                  label: c.globalLimitMinutes == 0
                      ? 'Off'
                      : '${c.globalLimitMinutes}m',
                  onChanged: (v) => c.setGlobalLimit(v.round()),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 18),
        _SectionHeader(
          title: 'Blocked Apps (${c.blockedApps.length})',
          icon: Icons.apps_rounded,
          color: scheme.primary,
        ),
        const SizedBox(height: 8),
        TextField(
          onChanged: (v) => setState(() => _search = v),
          decoration: const InputDecoration(
            prefixIcon: Icon(Icons.search_rounded),
            hintText: 'Search installed apps...',
            isDense: true,
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          children: [
            ChoiceChip(
              label: Text('All (${c.installedApps.length})'),
              selected: _appFilter == 0,
              onSelected: (_) => setState(() => _appFilter = 0),
            ),
            ChoiceChip(
              label: Text('Blocked (${c.blockedApps.length})'),
              selected: _appFilter == 1,
              onSelected: (_) => setState(() => _appFilter = 1),
            ),
            ChoiceChip(
              label: Text('Limits (${c.dailyLimits.length})'),
              selected: _appFilter == 2,
              onSelected: (_) => setState(() => _appFilter = 2),
            ),
          ],
        ),
        const SizedBox(height: 10),
        if (filteredApps.isEmpty)
          const Padding(
            padding: EdgeInsets.all(24),
            child: Center(
              child: Text(
                'No launchable apps found (or running in preview/test mode).',
                textAlign: TextAlign.center,
              ),
            ),
          )
        else
          ...filteredApps.map((app) {
            final isBlocked = c.blockedApps.contains(app.packageName);
            final usedSec = c.todayUsageSeconds[app.packageName] ?? 0;
            final limitMin = c.dailyLimits[app.packageName];
            final closeEta = c.describeCloseTime(app.packageName);
            final initial =
                app.appName.isNotEmpty ? app.appName[0].toUpperCase() : '?';
            return Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                contentPadding:
                    const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                leading: CircleAvatar(
                  backgroundColor: isBlocked
                      ? scheme.primary.withValues(alpha: 0.22)
                      : scheme.surfaceContainerHighest,
                  child: Text(
                    initial,
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      color:
                          isBlocked ? scheme.primary : scheme.onSurfaceVariant,
                    ),
                  ),
                ),
                title: Text(app.appName,
                    style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      limitMin != null
                          ? 'Used ${FocusController.formatUsageDuration(usedSec)} today • Limit ${limitMin}m'
                          : 'Used ${FocusController.formatUsageDuration(usedSec)} today',
                      style: const TextStyle(fontSize: 11.5),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    if (closeEta.isNotEmpty)
                      Text(
                        closeEta,
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w600,
                          color: scheme.primary,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                  ],
                ),
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    IconButton(
                      icon: Icon(
                        Icons.hourglass_bottom_rounded,
                        color: limitMin != null ? scheme.primary : null,
                      ),
                      tooltip: 'Set daily limit',
                      onPressed: () => _showLimitDialog(
                          context, app.appName, app.packageName, limitMin ?? 0),
                    ),
                    Switch(
                      value: isBlocked,
                      onChanged: (_) => c.toggleBlockedApp(app.packageName),
                    ),
                  ],
                ),
              ),
            );
          }),
      ],
    );
  }

  Future<void> _showLimitDialog(
    BuildContext context,
    String appName,
    String pkg,
    int currentMinutes,
  ) async {
    var selected = currentMinutes;
    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: Text('Daily limit for $appName'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(selected == 0 ? 'No daily limit' : '$selected minutes / day'),
              Slider(
                value: selected.toDouble(),
                min: 0,
                max: 180,
                divisions: 18,
                onChanged: (v) => setLocal(() => selected = v.round()),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () {
                widget.controller.setDailyAppLimit(pkg, selected);
                Navigator.pop(ctx);
              },
              child: const Text('Save'),
            ),
          ],
        ),
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({
    required this.title,
    required this.icon,
    required this.color,
  });

  final String title;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(icon, size: 18, color: color),
        const SizedBox(width: 8),
        Text(
          title,
          style: Theme.of(context)
              .textTheme
              .titleMedium
              ?.copyWith(fontWeight: FontWeight.w800),
        ),
      ],
    );
  }
}

class _PlatformSwitchTile extends StatelessWidget {
  const _PlatformSwitchTile({
    required this.title,
    required this.icon,
    required this.badgeColor,
    required this.value,
    required this.onChanged,
  });

  final String title;
  final IconData icon;
  final Color badgeColor;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    return SwitchListTile(
      secondary: Container(
        padding: const EdgeInsets.all(8),
        decoration: BoxDecoration(
          color: badgeColor.withValues(alpha: 0.14),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, size: 20, color: badgeColor),
      ),
      title: Text(title, style: const TextStyle(fontWeight: FontWeight.w500)),
      value: value,
      onChanged: onChanged,
    );
  }
}
