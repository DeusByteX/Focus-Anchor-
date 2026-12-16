import 'dart:async';
import 'dart:convert';
import 'package:flutter/services.dart';
import '../models/focus_models.dart';

abstract class FocusNativeBridge {
  Stream<ActiveSession?> get timerStream;
  Future<PermissionStatus> getPermissionStatus();
  Future<void> openAccessibilitySettings();
  Future<void> openUsageAccessSettings();
  Future<void> openOverlaySettings();
  Future<void> openAppInfoSettings();
  Future<void> requestNotificationPermission();
  Future<List<AppInfo>> getInstalledApps();
  Future<Map<String, int>> getUsageStatsToday();
  Future<Map<String, dynamic>> loadAllState();
  Future<void> syncConfig({
    List<String>? blockedApps,
    List<String>? blockedWebsites,
    ShortFormConfig? shortFormConfig,
    Map<String, int>? dailyLimits,
    int? globalLimitMinutes,
    List<FocusSchedule>? schedules,
    String? themeId,
  });
  Future<void> startTimer({
    required int durationSec,
    required TimerMode mode,
    required bool strictMode,
    required String label,
  });
  Future<void> pauseTimer();
  Future<void> resumeTimer();
  Future<void> stopTimer();

  Stream<UpdateProgress> get updateStream;
  Future<Map<String, dynamic>> getAppVersion();
  Future<void> setUpdateFeedUrl(String url);
  Future<UpdateInfo> checkForUpdate({String? url});
  Future<bool> downloadAndInstallUpdate(String apkUrl);
  Future<void> openInstallUnknownAppsSettings();
}

class MethodChannelFocusBridge implements FocusNativeBridge {
  static const _method = MethodChannel('com.focusanchor.focus_anchor/native');
  static const _events =
      EventChannel('com.focusanchor.focus_anchor/timer_events');
  static const _updateEvents =
      EventChannel('com.focusanchor.focus_anchor/update_events');

  @override
  Stream<ActiveSession?> get timerStream {
    return _events.receiveBroadcastStream().map((event) {
      if (event == null) return null;
      final map = jsonDecode(event.toString()) as Map<String, dynamic>;
      return ActiveSession.fromJson(map);
    });
  }

  @override
  Future<PermissionStatus> getPermissionStatus() async {
    final res = await _method.invokeMethod<Map<Object?, Object?>>(
      'getPermissionStatus',
    );
    if (res == null) return PermissionStatus.empty;
    return PermissionStatus.fromMap(res);
  }

  @override
  Future<void> openAccessibilitySettings() =>
      _method.invokeMethod('openAccessibilitySettings');

  @override
  Future<void> openUsageAccessSettings() =>
      _method.invokeMethod('openUsageAccessSettings');

  @override
  Future<void> openOverlaySettings() =>
      _method.invokeMethod('openOverlaySettings');

  @override
  Future<void> openAppInfoSettings() =>
      _method.invokeMethod('openAppInfoSettings');

  @override
  Future<void> requestNotificationPermission() =>
      _method.invokeMethod('requestNotificationPermission');

  @override
  Future<List<AppInfo>> getInstalledApps() async {
    final list = await _method.invokeMethod<List<Object?>>('getInstalledApps');
    if (list == null) return const [];
    return list
        .whereType<Map<Object?, Object?>>()
        .map(AppInfo.fromMap)
        .toList();
  }

  @override
  Future<Map<String, int>> getUsageStatsToday() async {
    final res = await _method.invokeMethod<Map<Object?, Object?>>(
      'getUsageStatsToday',
    );
    final rawSec = res?['perAppSeconds'] as Map<Object?, Object?>?;
    if (rawSec != null) {
      final out = <String, int>{};
      rawSec.forEach((key, value) {
        if (key != null && value is num) {
          out[key.toString()] = value.toInt();
        }
      });
      return out;
    }
    final rawMin = res?['perAppMinutes'] as Map<Object?, Object?>?;
    if (rawMin == null) return const {};
    final out = <String, int>{};
    rawMin.forEach((key, value) {
      if (key != null && value is num) {
        out[key.toString()] = value.toInt() * 60;
      }
    });
    return out;
  }

  @override
  Future<Map<String, dynamic>> loadAllState() async {
    final raw = await _method.invokeMethod<String>('loadAllState');
    if (raw == null || raw.isEmpty) return const {};
    return jsonDecode(raw) as Map<String, dynamic>;
  }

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
    final payload = <String, dynamic>{};
    if (blockedApps != null) payload['blockedApps'] = blockedApps;
    if (blockedWebsites != null) payload['blockedWebsites'] = blockedWebsites;
    if (shortFormConfig != null) {
      payload['shortFormConfig'] = shortFormConfig.toJsonString();
    }
    if (dailyLimits != null) payload['dailyLimits'] = dailyLimits;
    if (globalLimitMinutes != null) {
      payload['globalLimitMinutes'] = globalLimitMinutes;
    }
    if (schedules != null) {
      payload['schedules'] =
          jsonEncode(schedules.map((s) => s.toJson()).toList());
    }
    if (themeId != null) payload['themeId'] = themeId;
    await _method.invokeMethod('syncConfig', payload);
  }

  @override
  Future<void> startTimer({
    required int durationSec,
    required TimerMode mode,
    required bool strictMode,
    required String label,
  }) {
    return _method.invokeMethod('startTimer', {
      'durationSec': durationSec,
      'mode': mode == TimerMode.stopwatch ? 'stopwatch' : 'countdown',
      'strictMode': strictMode,
      'label': label,
    });
  }

  @override
  Future<void> pauseTimer() => _method.invokeMethod('pauseTimer');

  @override
  Future<void> resumeTimer() => _method.invokeMethod('resumeTimer');

  @override
  Future<void> stopTimer() => _method.invokeMethod('stopTimer');

  @override
  Stream<UpdateProgress> get updateStream {
    return _updateEvents.receiveBroadcastStream().map((event) {
      if (event == null) return UpdateProgress.idle;
      final map = jsonDecode(event.toString()) as Map<String, dynamic>;
      return UpdateProgress.fromJson(map);
    });
  }

  @override
  Future<Map<String, dynamic>> getAppVersion() async {
    final res =
        await _method.invokeMethod<Map<Object?, Object?>>('getAppVersion');
    if (res == null) return const {};
    return res.map((k, v) => MapEntry(k.toString(), v));
  }

  @override
  Future<void> setUpdateFeedUrl(String url) =>
      _method.invokeMethod('setUpdateFeedUrl', {'url': url});

  @override
  Future<UpdateInfo> checkForUpdate({String? url}) async {
    final res = await _method.invokeMethod<Map<Object?, Object?>>(
      'checkForUpdate',
      url != null ? {'url': url} : null,
    );
    if (res == null) {
      return const UpdateInfo(
        hasUpdate: false,
        latestVersionCode: 0,
        latestVersionName: '',
        apkUrl: '',
        notes: '',
      );
    }
    return UpdateInfo.fromMap(res);
  }

  @override
  Future<bool> downloadAndInstallUpdate(String apkUrl) async {
    final started = await _method.invokeMethod<bool>(
      'downloadAndInstallUpdate',
      {'apkUrl': apkUrl},
    );
    return started == true;
  }

  @override
  Future<void> openInstallUnknownAppsSettings() =>
      _method.invokeMethod('openInstallUnknownAppsSettings');
}
