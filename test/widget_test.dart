import 'dart:async';
import 'package:flutter_test/flutter_test.dart';
import 'package:focus_anchor/main.dart';
import 'package:focus_anchor/models/focus_models.dart';
import 'package:focus_anchor/screens/blocker_screen.dart';
import 'package:focus_anchor/screens/timer_screen.dart';
import 'package:focus_anchor/services/native_bridge.dart';
import 'package:focus_anchor/state/focus_controller.dart';

class FakeFocusBridge implements FocusNativeBridge {
  final _timerController = StreamController<ActiveSession?>.broadcast();
  List<String> syncedApps = [];
  List<String> syncedWebsites = [];
  bool timerStarted = false;

  @override
  Stream<ActiveSession?> get timerStream => _timerController.stream;

  @override
  Future<PermissionStatus> getPermissionStatus() async =>
      const PermissionStatus(
        accessibility: true,
        usageStats: true,
        overlay: true,
        notifications: true,
        androidSdkInt: 36,
      );

  @override
  Future<List<AppInfo>> getInstalledApps() async => const [
        AppInfo(packageName: 'com.google.android.youtube', appName: 'YouTube'),
        AppInfo(packageName: 'com.instagram.android', appName: 'Instagram'),
      ];

  @override
  Future<Map<String, int>> getUsageStatsToday() async => {
        'com.google.android.youtube': 2520,
      };

  @override
  Future<Map<String, dynamic>> loadAllState() async => {
        'blockedApps': ['com.instagram.android'],
        'blockedWebsites': ['reddit.com'],
        'themeId': 'midnight',
      };

  @override
  Future<void> syncConfig({
    List<String>? blockedApps,
    List<String>? blockedWebsites,
    ShortFormConfig? shortFormConfig,
    Map<String, int>? dailyLimits,
    int? globalLimitMinutes,
    List<FocusSchedule>? schedules,
    String? themeId,
  }) async {
    if (blockedApps != null) syncedApps = blockedApps;
    if (blockedWebsites != null) syncedWebsites = blockedWebsites;
  }

  @override
  Future<void> startTimer({
    required int durationSec,
    required TimerMode mode,
    required bool strictMode,
    required String label,
  }) async {
    timerStarted = true;
    _timerController.add(
      ActiveSession(
        sessionId: 'test-1',
        isRunning: true,
        isPaused: false,
        mode: mode,
        label: label,
        totalSec: durationSec,
        remainingSec: durationSec,
        elapsedSec: 0,
        strictMode: strictMode,
        blockedAttempts: 0,
      ),
    );
  }

  @override
  Future<void> pauseTimer() async {}

  @override
  Future<void> resumeTimer() async {}

  @override
  Future<void> stopTimer() async {
    _timerController.add(null);
  }

  @override
  Future<void> openAccessibilitySettings() async {}

  @override
  Future<void> openAppInfoSettings() async {}

  @override
  Future<void> openOverlaySettings() async {}

  @override
  Future<void> openUsageAccessSettings() async {}

  @override
  Future<void> requestNotificationPermission() async {}

  @override
  Stream<UpdateProgress> get updateStream => const Stream.empty();

  @override
  Future<Map<String, dynamic>> getAppVersion() async => {
        'versionCode': 1,
        'versionName': '1.0.0',
        'updateFeedUrl': '',
        'canInstallPackages': true,
      };

  @override
  Future<void> setUpdateFeedUrl(String url) async {}

  @override
  Future<UpdateInfo> checkForUpdate({String? url}) async => const UpdateInfo(
        hasUpdate: true,
        latestVersionCode: 2,
        latestVersionName: '1.0.1',
        apkUrl: 'https://example.com/FocusAnchor-release.apk',
        notes: 'Test release notes',
      );

  @override
  Future<bool> downloadAndInstallUpdate(String apkUrl) async => true;

  @override
  Future<void> openInstallUnknownAppsSettings() async {}
}

void main() {
  testWidgets('FocusAnchor renders tabs, starts timer, and toggles blocker',
      (WidgetTester tester) async {
    final bridge = FakeFocusBridge();
    final controller = FocusController(bridge: bridge);

    await tester.pumpWidget(FocusAnchorApp(controller: controller));
    await tester.pumpAndSettle();

    expect(find.text('FocusAnchor'), findsOneWidget);
    expect(find.text('25:00'), findsOneWidget);

    final startBtn = find.text('Start Focus (1 apps blocked)');
    await tester.drag(find.byType(TimerScreen), const Offset(0, -350));
    await tester.pumpAndSettle();
    await tester.tap(startBtn);
    await tester.pumpAndSettle();
    expect(bridge.timerStarted, isTrue);
    expect(find.text('ANCHORED'), findsOneWidget);

    // Switch to Blocker tab
    await tester.tap(find.text('Blocker'));
    await tester.pumpAndSettle();
    await tester.drag(find.byType(BlockerScreen), const Offset(0, -350));
    await tester.pumpAndSettle();
    expect(find.text('reddit.com'), findsOneWidget);
    await tester.drag(find.byType(BlockerScreen), const Offset(0, -500));
    await tester.pumpAndSettle();
    expect(find.text('YouTube'), findsOneWidget);

    // Add a normalized website and reject invalid domains
    expect(await controller.addBlockedWebsite('not_a_domain'), isFalse);
    expect(await controller.addBlockedWebsite('https://www.X.com/explore'),
        isTrue);
    await tester.pumpAndSettle();
    expect(bridge.syncedWebsites, contains('x.com'));

    // Verify usage formatting and close-time ETA
    expect(FocusController.formatUsageDuration(2520), '42m 0s');
    await controller.setDailyAppLimit('com.google.android.youtube', 60);
    expect(
      controller.describeCloseTime('com.google.android.youtube'),
      contains('Closes in 18m 0s'),
    );

    // Verify in-app update check & UpdateSheet hides backend URL
    final update = await controller.checkForUpdates();
    expect(update.hasUpdate, isTrue);
    expect(update.latestVersionName, '1.0.1');

    await tester.tap(find.byTooltip('App Updates'));
    await tester.pumpAndSettle();
    expect(find.text('Update Available: v1.0.1'), findsOneWidget);
    expect(find.text('Update & Install Now'), findsOneWidget);
    expect(find.textContaining('Update Source URL'), findsNothing);
  });
}
