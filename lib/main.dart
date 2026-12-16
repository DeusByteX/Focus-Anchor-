import 'package:flutter/material.dart';
import 'models/focus_models.dart';
import 'screens/blocker_screen.dart';
import 'screens/permissions_sheet.dart';
import 'screens/schedules_stats_screen.dart';
import 'screens/timer_screen.dart';
import 'screens/update_sheet.dart';
import 'state/focus_controller.dart';
import 'theme/app_themes.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const FocusAnchorApp());
}

class FocusAnchorApp extends StatefulWidget {
  const FocusAnchorApp({super.key, this.controller});

  final FocusController? controller;

  @override
  State<FocusAnchorApp> createState() => _FocusAnchorAppState();
}

class _FocusAnchorAppState extends State<FocusAnchorApp>
    with WidgetsBindingObserver {
  late final FocusController _controller;
  int _tabIndex = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _controller = widget.controller ?? FocusController();
    _controller.init();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _controller.refreshPermissionsAndUsage();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    if (widget.controller == null) {
      _controller.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _controller,
      builder: (context, _) {
        final theme = AppThemes.build(_controller.themeId);
        final scheme = theme.colorScheme;
        return MaterialApp(
          title: 'FocusAnchor',
          debugShowCheckedModeBanner: false,
          theme: theme,
          home: Builder(
            builder: (innerContext) => Scaffold(
              appBar: AppBar(
                title: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(7),
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: [scheme.primary, scheme.secondary],
                        ),
                        borderRadius: BorderRadius.circular(11),
                      ),
                      child: Icon(Icons.anchor_rounded,
                          size: 18, color: scheme.onPrimary),
                    ),
                    const SizedBox(width: 10),
                    const Text('FocusAnchor',
                        style: TextStyle(
                            fontWeight: FontWeight.w800, letterSpacing: -0.3)),
                  ],
                ),
                actions: [
                  IconButton(
                    tooltip: 'App Updates',
                    onPressed: () => _openUpdates(innerContext),
                    icon: Badge(
                      isLabelVisible:
                          _controller.availableUpdate?.hasUpdate == true,
                      child: const Icon(Icons.system_update_rounded),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Permissions & Security Setup',
                    onPressed: () => _openPermissions(innerContext),
                    icon: Icon(
                      _controller.permissions.allCriticalGranted
                          ? Icons.verified_user_rounded
                          : Icons.gpp_maybe_rounded,
                      color: _controller.permissions.allCriticalGranted
                          ? scheme.secondary
                          : Colors.amber,
                    ),
                  ),
                  PopupMenuButton<FocusThemeId>(
                    tooltip: 'Switch Theme',
                    icon: const Icon(Icons.palette_outlined),
                    onSelected: _controller.setTheme,
                    itemBuilder: (_) => const [
                      PopupMenuItem(
                        value: FocusThemeId.midnight,
                        child: Text('Midnight Anchor'),
                      ),
                      PopupMenuItem(
                        value: FocusThemeId.forest,
                        child: Text('Forest Study'),
                      ),
                      PopupMenuItem(
                        value: FocusThemeId.slate,
                        child: Text('Slate Light'),
                      ),
                    ],
                  ),
                ],
              ),
              body: IndexedStack(
                index: _tabIndex,
                children: [
                  TimerScreen(
                    controller: _controller,
                    onOpenPermissions: () => _openPermissions(innerContext),
                    onOpenUpdates: () => _openUpdates(innerContext),
                  ),
                  BlockerScreen(controller: _controller),
                  SchedulesStatsScreen(controller: _controller),
                ],
              ),
              bottomNavigationBar: Container(
                decoration: BoxDecoration(
                  border: Border(
                    top: BorderSide(
                      color: scheme.outlineVariant.withValues(alpha: 0.25),
                    ),
                  ),
                ),
                child: NavigationBar(
                  selectedIndex: _tabIndex,
                  onDestinationSelected: (i) {
                    setState(() => _tabIndex = i);
                    if (i == 1 || i == 2) {
                      _controller.refreshUsageOnly();
                    }
                  },
                  destinations: const [
                    NavigationDestination(
                      icon: Icon(Icons.timer_outlined),
                      selectedIcon: Icon(Icons.timer_rounded),
                      label: 'Focus',
                    ),
                    NavigationDestination(
                      icon: Icon(Icons.shield_outlined),
                      selectedIcon: Icon(Icons.shield_rounded),
                      label: 'Blocker',
                    ),
                    NavigationDestination(
                      icon: Icon(Icons.calendar_month_outlined),
                      selectedIcon: Icon(Icons.calendar_month_rounded),
                      label: 'Schedules',
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  void _openPermissions(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (_) => PermissionsSheet(controller: _controller),
    );
  }

  void _openUpdates(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (_) => UpdateSheet(controller: _controller),
    );
  }
}
