import 'dart:async';
import 'package:flutter/foundation.dart';
import '../models/focus_models.dart';
import '../services/native_bridge.dart';

class FocusController extends ChangeNotifier {
  FocusController({FocusNativeBridge? bridge})
      : _bridge = bridge ?? MethodChannelFocusBridge();

  final FocusNativeBridge _bridge;
  StreamSubscription<ActiveSession?>? _timerSub;
  StreamSubscription<UpdateProgress>? _updateSub;

  bool isLoading = true;
  PermissionStatus permissions = PermissionStatus.empty;
  List<AppInfo> installedApps = const [];
  Set<String> blockedApps = <String>{};
  Set<String> blockedWebsites = <String>{};
  ShortFormConfig shortFormConfig = const ShortFormConfig();
  Map<String, int> dailyLimits = <String, int>{};
  Map<String, int> todayUsageSeconds = <String, int>{};
  int globalLimitMinutes = 0;
  List<FocusSchedule> schedules = <FocusSchedule>[];
  List<SessionHistoryEntry> history = <SessionHistoryEntry>[];
  ActiveSession? activeSession;
  FocusThemeId themeId = FocusThemeId.midnight;

  String currentVersionName = '1.0.0';
  int currentVersionCode = 1;
  String updateFeedUrl = '';
  bool canInstallPackages = true;
  bool isCheckingUpdate = false;
  UpdateInfo? availableUpdate;
  UpdateProgress updateProgress = UpdateProgress.idle;

  TimerMode selectedMode = TimerMode.countdown;
  int selectedMinutes = 25;
  bool strictMode = false;
  String sessionLabel = 'Deep Study';

  Future<void> init() async {
    isLoading = true;
    notifyListeners();

    try {
      final state = await _bridge.loadAllState();
      _applyLoadedState(state);

      permissions = await _bridge.getPermissionStatus();
      installedApps = await _bridge.getInstalledApps();
      if (permissions.usageStats) {
        todayUsageSeconds = await _bridge.getUsageStatsToday();
      }

      _timerSub = _bridge.timerStream.listen((session) {
        final wasRunning = activeSession?.isRunning == true;
        activeSession = session;
        if (wasRunning && session == null) {
          refreshHistoryAndUsage();
        } else {
          notifyListeners();
        }
      });

      _updateSub = _bridge.updateStream.listen((progress) {
        updateProgress = progress;
        notifyListeners();
      });

      final ver = await _bridge.getAppVersion();
      currentVersionName = ver['versionName']?.toString() ?? '1.0.0';
      currentVersionCode = (ver['versionCode'] as num?)?.toInt() ?? 1;
      updateFeedUrl = ver['updateFeedUrl']?.toString() ?? '';
      canInstallPackages = ver['canInstallPackages'] != false;
      if (updateFeedUrl.isNotEmpty) {
        unawaited(checkForUpdates());
      }
    } catch (_) {
      // Safe fallback in test or non-Android environments
    } finally {
      isLoading = false;
      notifyListeners();
    }
  }

  Future<void> refreshPermissionsAndUsage() async {
    try {
      permissions = await _bridge.getPermissionStatus();
      if (permissions.usageStats) {
        todayUsageSeconds = await _bridge.getUsageStatsToday();
      }
      final ver = await _bridge.getAppVersion();
      canInstallPackages = ver['canInstallPackages'] != false;
      notifyListeners();
    } catch (_) {}
  }

  Future<void> refreshHistoryAndUsage() async {
    try {
      final state = await _bridge.loadAllState();
      _applyLoadedState(state);
      if (permissions.usageStats) {
        todayUsageSeconds = await _bridge.getUsageStatsToday();
      }
      notifyListeners();
    } catch (_) {}
  }

  Future<void> refreshUsageOnly() async {
    if (!permissions.usageStats) return;
    try {
      todayUsageSeconds = await _bridge.getUsageStatsToday();
      notifyListeners();
    } catch (_) {}
  }

  void _applyLoadedState(Map<String, dynamic> state) {
    if (state['blockedApps'] is List) {
      blockedApps = (state['blockedApps'] as List)
          .map((e) => e.toString())
          .toSet();
    }
    if (state['blockedWebsites'] is List) {
      blockedWebsites = (state['blockedWebsites'] as List)
          .map((e) => e.toString())
          .toSet();
    }
    if (state['shortFormConfig'] is Map<String, dynamic>) {
      shortFormConfig = ShortFormConfig.fromJson(
        state['shortFormConfig'] as Map<String, dynamic>,
      );
    }
    if (state['dailyLimits'] is Map<String, dynamic>) {
      final raw = state['dailyLimits'] as Map<String, dynamic>;
      dailyLimits = raw.map(
        (k, v) => MapEntry(k, (v as num?)?.toInt() ?? 0),
      )..removeWhere((_, v) => v <= 0);
    }
    globalLimitMinutes =
        (state['globalLimitMinutes'] as num?)?.toInt() ?? 0;
    if (state['schedules'] is List) {
      schedules = (state['schedules'] as List)
          .whereType<Map<String, dynamic>>()
          .map(FocusSchedule.fromJson)
          .toList();
    }
    if (state['activeSession'] is Map<String, dynamic>) {
      activeSession = ActiveSession.fromJson(
        state['activeSession'] as Map<String, dynamic>,
      );
    } else {
      activeSession = null;
    }
    if (state['history'] is List) {
      history = (state['history'] as List)
          .whereType<Map<String, dynamic>>()
          .map(SessionHistoryEntry.fromJson)
          .toList()
        ..sort((a, b) => b.timestampMs.compareTo(a.timestampMs));
    }
    themeId = switch (state['themeId']?.toString()) {
      'forest' => FocusThemeId.forest,
      'slate' => FocusThemeId.slate,
      _ => FocusThemeId.midnight,
    };
  }

  void setSelectedMode(TimerMode mode) {
    selectedMode = mode;
    notifyListeners();
  }

  void setSelectedMinutes(int minutes) {
    selectedMinutes = minutes.clamp(1, 240);
    notifyListeners();
  }

  void setStrictMode(bool value) {
    strictMode = value;
    notifyListeners();
  }

  void setSessionLabel(String label) {
    sessionLabel = label.trim().isEmpty ? 'Deep Study' : label.trim();
    notifyListeners();
  }

  Future<void> startSession() async {
    await _bridge.startTimer(
      durationSec: selectedMinutes * 60,
      mode: selectedMode,
      strictMode: strictMode,
      label: sessionLabel,
    );
  }

  Future<void> pauseSession() => _bridge.pauseTimer();
  Future<void> resumeSession() => _bridge.resumeTimer();
  Future<void> stopSession() => _bridge.stopTimer();

  Future<void> toggleBlockedApp(String pkg) async {
    if (blockedApps.contains(pkg)) {
      blockedApps.remove(pkg);
    } else {
      blockedApps.add(pkg);
    }
    notifyListeners();
    await _bridge.syncConfig(blockedApps: blockedApps.toList());
  }

  Future<bool> addBlockedWebsite(String domain) async {
    final normalized = domain
        .trim()
        .toLowerCase()
        .replaceAll(RegExp(r'^https?://'), '')
        .replaceAll(RegExp(r'^www\.'), '')
        .split('/')
        .first
        .split('?')
        .first;
    if (normalized.isEmpty ||
        !normalized.contains('.') ||
        normalized.contains(' ')) {
      return false;
    }
    blockedWebsites.add(normalized);
    notifyListeners();
    await _bridge.syncConfig(blockedWebsites: blockedWebsites.toList());
    return true;
  }

  Future<void> removeBlockedWebsite(String domain) async {
    blockedWebsites.remove(domain);
    notifyListeners();
    await _bridge.syncConfig(blockedWebsites: blockedWebsites.toList());
  }

  Future<void> updateShortFormConfig(ShortFormConfig config) async {
    shortFormConfig = config;
    notifyListeners();
    await _bridge.syncConfig(shortFormConfig: config);
  }

  Future<void> setDailyAppLimit(String pkg, int minutes) async {
    if (minutes <= 0) {
      dailyLimits.remove(pkg);
    } else {
      dailyLimits[pkg] = minutes;
    }
    notifyListeners();
    await _bridge.syncConfig(dailyLimits: dailyLimits);
  }

  Future<void> setGlobalLimit(int minutes) async {
    globalLimitMinutes = minutes.clamp(0, 720);
    notifyListeners();
    await _bridge.syncConfig(globalLimitMinutes: globalLimitMinutes);
  }

  Future<void> addSchedule(FocusSchedule schedule) async {
    schedules = [...schedules, schedule];
    notifyListeners();
    await _bridge.syncConfig(schedules: schedules);
  }

  Future<void> toggleSchedule(String id, bool enabled) async {
    schedules = schedules
        .map((s) => s.id == id ? s.copyWith(enabled: enabled) : s)
        .toList();
    notifyListeners();
    await _bridge.syncConfig(schedules: schedules);
  }

  Future<void> deleteSchedule(String id) async {
    schedules = schedules.where((s) => s.id != id).toList();
    notifyListeners();
    await _bridge.syncConfig(schedules: schedules);
  }

  Future<void> setTheme(FocusThemeId id) async {
    themeId = id;
    notifyListeners();
    await _bridge.syncConfig(themeId: id.name);
  }

  // Permission actions
  Future<void> openAccessibilitySettings() =>
      _bridge.openAccessibilitySettings();
  Future<void> openUsageAccessSettings() => _bridge.openUsageAccessSettings();
  Future<void> openOverlaySettings() => _bridge.openOverlaySettings();
  Future<void> openAppInfoSettings() => _bridge.openAppInfoSettings();
  Future<void> requestNotificationPermission() =>
      _bridge.requestNotificationPermission();

  int get totalUsageSecondsToday =>
      todayUsageSeconds.values.fold(0, (a, b) => a + b);

  int get totalUsageMinutesToday => totalUsageSecondsToday ~/ 60;

  static String formatUsageDuration(int totalSeconds) {
    final safe = totalSeconds < 0 ? 0 : totalSeconds;
    final h = safe ~/ 3600;
    final m = (safe % 3600) ~/ 60;
    final s = safe % 60;
    if (h > 0) return '${h}h ${m}m';
    if (m > 0) return '${m}m ${s}s';
    return '${s}s';
  }

  /// Returns an accurate human-readable string describing when [pkg] will be closed.
  String describeCloseTime(String pkg) {
    final session = activeSession;
    if (session != null &&
        session.isRunning &&
        !session.isPaused &&
        blockedApps.contains(pkg)) {
      if (session.mode == TimerMode.countdown && session.remainingSec > 0) {
        final endsAt =
            DateTime.now().add(Duration(seconds: session.remainingSec));
        return 'Blocked now • Unlocks at ${_fmtClock(endsAt)}';
      }
      return 'Blocked now (active session)';
    }

    final appLimitMin = dailyLimits[pkg];
    if (appLimitMin != null && appLimitMin > 0) {
      final usedSec = todayUsageSeconds[pkg] ?? 0;
      final remSec = (appLimitMin * 60) - usedSec;
      if (remSec <= 0) {
        return 'Limit reached (${appLimitMin}m) • Closes now';
      }
      final closeAt = DateTime.now().add(Duration(seconds: remSec));
      return 'Closes in ${formatUsageDuration(remSec)} (at ${_fmtClock(closeAt)})';
    }

    if (globalLimitMinutes > 0 && blockedApps.contains(pkg)) {
      final remSec = (globalLimitMinutes * 60) - totalUsageSecondsToday;
      if (remSec <= 0) {
        return 'Global limit reached • Closes now';
      }
      final closeAt = DateTime.now().add(Duration(seconds: remSec));
      return 'Global limit: ${formatUsageDuration(remSec)} left (at ${_fmtClock(closeAt)})';
    }

    return '';
  }

  static String _fmtClock(DateTime dt) {
    final h = dt.hour.toString().padLeft(2, '0');
    final m = dt.minute.toString().padLeft(2, '0');
    return '$h:$m';
  }

  int get totalFocusMinutesToday {
    final now = DateTime.now();
    final startOfDay = DateTime(now.year, now.month, now.day);
    final startMs = startOfDay.millisecondsSinceEpoch;
    final totalSec = history
        .where((e) => e.timestampMs >= startMs)
        .fold<int>(0, (sum, e) => sum + e.durationSec);
    return totalSec ~/ 60;
  }

  int get focusStreakDays {
    if (history.isEmpty) return 0;
    final days = history
        .map((e) {
          final dt = DateTime.fromMillisecondsSinceEpoch(e.timestampMs);
          return DateTime(dt.year, dt.month, dt.day);
        })
        .toSet();
    final cursor = DateTime.now();
    var day = DateTime(cursor.year, cursor.month, cursor.day);
    if (!days.contains(day)) {
      day = day.subtract(const Duration(days: 1));
    }
    var streak = 0;
    while (days.contains(day)) {
      streak++;
      day = day.subtract(const Duration(days: 1));
    }
    return streak;
  }

  static String formatTimer(int totalSeconds) {
    final safe = totalSeconds < 0 ? 0 : totalSeconds;
    final mins = safe ~/ 60;
    final secs = safe % 60;
    return '${mins.toString().padLeft(2, '0')}:${secs.toString().padLeft(2, '0')}';
  }

  Future<void> setUpdateFeedUrl(String url) async {
    updateFeedUrl = url.trim();
    notifyListeners();
    await _bridge.setUpdateFeedUrl(updateFeedUrl);
  }

  Future<UpdateInfo> checkForUpdates({String? overrideUrl}) async {
    isCheckingUpdate = true;
    notifyListeners();
    try {
      final info = await _bridge.checkForUpdate(url: overrideUrl);
      availableUpdate = info;
      return info;
    } finally {
      isCheckingUpdate = false;
      notifyListeners();
    }
  }

  Future<bool> installAvailableUpdate() async {
    final url = availableUpdate?.apkUrl ?? '';
    if (url.isEmpty) return false;
    updateProgress = const UpdateProgress(status: 'downloading', progress: 0);
    notifyListeners();
    final started = await _bridge.downloadAndInstallUpdate(url);
    if (!started) {
      canInstallPackages = false;
      updateProgress = UpdateProgress.idle;
      notifyListeners();
    }
    return started;
  }

  @override
  void dispose() {
    _timerSub?.cancel();
    _updateSub?.cancel();
    super.dispose();
  }
}
