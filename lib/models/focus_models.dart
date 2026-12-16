import 'dart:convert';

enum TimerMode { countdown, stopwatch }

enum FocusThemeId { midnight, forest, slate }

class PermissionStatus {
  const PermissionStatus({
    required this.accessibility,
    required this.usageStats,
    required this.overlay,
    required this.notifications,
    required this.androidSdkInt,
    this.androidRelease = '',
    this.manufacturer = '',
  });

  final bool accessibility;
  final bool usageStats;
  final bool overlay;
  final bool notifications;
  final int androidSdkInt;
  final String androidRelease;
  final String manufacturer;

  bool get allCriticalGranted => accessibility && usageStats && overlay;
  bool get allGranted => accessibility && usageStats && overlay && notifications;
  int get grantedCount =>
      (accessibility ? 1 : 0) +
      (usageStats ? 1 : 0) +
      (overlay ? 1 : 0) +
      (notifications ? 1 : 0);

  factory PermissionStatus.fromMap(Map<Object?, Object?> map) {
    return PermissionStatus(
      accessibility: map['accessibility'] == true,
      usageStats: map['usageStats'] == true,
      overlay: map['overlay'] == true,
      notifications: map['notifications'] == true,
      androidSdkInt: (map['androidSdkInt'] as num?)?.toInt() ?? 34,
      androidRelease: map['androidRelease']?.toString() ?? '',
      manufacturer: map['manufacturer']?.toString() ?? '',
    );
  }

  static const empty = PermissionStatus(
    accessibility: false,
    usageStats: false,
    overlay: false,
    notifications: false,
    androidSdkInt: 34,
    androidRelease: '',
    manufacturer: '',
  );
}

class AppInfo {
  const AppInfo({required this.packageName, required this.appName});

  final String packageName;
  final String appName;

  factory AppInfo.fromMap(Map<Object?, Object?> map) {
    return AppInfo(
      packageName: map['packageName']?.toString() ?? '',
      appName: map['appName']?.toString() ?? '',
    );
  }
}

class ShortFormConfig {
  const ShortFormConfig({
    this.blockYouTubeShorts = true,
    this.blockInstagramReels = true,
    this.blockFacebookReels = true,
    this.blockSnapchatSpotlight = true,
    this.youtubeStudyMode = false,
    this.blockWebsites = true,
  });

  final bool blockYouTubeShorts;
  final bool blockInstagramReels;
  final bool blockFacebookReels;
  final bool blockSnapchatSpotlight;
  final bool youtubeStudyMode;
  final bool blockWebsites;

  ShortFormConfig copyWith({
    bool? blockYouTubeShorts,
    bool? blockInstagramReels,
    bool? blockFacebookReels,
    bool? blockSnapchatSpotlight,
    bool? youtubeStudyMode,
    bool? blockWebsites,
  }) {
    return ShortFormConfig(
      blockYouTubeShorts: blockYouTubeShorts ?? this.blockYouTubeShorts,
      blockInstagramReels: blockInstagramReels ?? this.blockInstagramReels,
      blockFacebookReels: blockFacebookReels ?? this.blockFacebookReels,
      blockSnapchatSpotlight:
          blockSnapchatSpotlight ?? this.blockSnapchatSpotlight,
      youtubeStudyMode: youtubeStudyMode ?? this.youtubeStudyMode,
      blockWebsites: blockWebsites ?? this.blockWebsites,
    );
  }

  Map<String, dynamic> toJson() => {
        'blockYouTubeShorts': blockYouTubeShorts,
        'blockInstagramReels': blockInstagramReels,
        'blockFacebookReels': blockFacebookReels,
        'blockSnapchatSpotlight': blockSnapchatSpotlight,
        'youtubeStudyMode': youtubeStudyMode,
        'blockWebsites': blockWebsites,
      };

  String toJsonString() => jsonEncode(toJson());

  factory ShortFormConfig.fromJson(Map<String, dynamic> json) {
    return ShortFormConfig(
      blockYouTubeShorts: json['blockYouTubeShorts'] as bool? ?? true,
      blockInstagramReels: json['blockInstagramReels'] as bool? ?? true,
      blockFacebookReels: json['blockFacebookReels'] as bool? ?? true,
      blockSnapchatSpotlight: json['blockSnapchatSpotlight'] as bool? ?? true,
      youtubeStudyMode: json['youtubeStudyMode'] as bool? ?? false,
      blockWebsites: json['blockWebsites'] as bool? ?? true,
    );
  }
}

class FocusSchedule {
  const FocusSchedule({
    required this.id,
    required this.name,
    required this.days,
    required this.startMinutes,
    required this.endMinutes,
    this.enabled = true,
    this.packages = const [],
  });

  final String id;
  final String name;
  final List<int> days; // 1=Mon .. 7=Sun
  final int startMinutes;
  final int endMinutes;
  final bool enabled;
  final List<String> packages;

  FocusSchedule copyWith({
    String? name,
    List<int>? days,
    int? startMinutes,
    int? endMinutes,
    bool? enabled,
    List<String>? packages,
  }) {
    return FocusSchedule(
      id: id,
      name: name ?? this.name,
      days: days ?? this.days,
      startMinutes: startMinutes ?? this.startMinutes,
      endMinutes: endMinutes ?? this.endMinutes,
      enabled: enabled ?? this.enabled,
      packages: packages ?? this.packages,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'days': days,
        'startMinutes': startMinutes,
        'endMinutes': endMinutes,
        'enabled': enabled,
        'packages': packages,
      };

  factory FocusSchedule.fromJson(Map<String, dynamic> json) {
    return FocusSchedule(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Study Block',
      days: (json['days'] as List<dynamic>? ?? const [])
          .map((e) => (e as num).toInt())
          .toList(),
      startMinutes: (json['startMinutes'] as num?)?.toInt() ?? 540,
      endMinutes: (json['endMinutes'] as num?)?.toInt() ?? 720,
      enabled: json['enabled'] as bool? ?? true,
      packages: (json['packages'] as List<dynamic>? ?? const [])
          .map((e) => e.toString())
          .toList(),
    );
  }
}

class ActiveSession {
  const ActiveSession({
    required this.sessionId,
    required this.isRunning,
    required this.isPaused,
    required this.mode,
    required this.label,
    required this.totalSec,
    required this.remainingSec,
    required this.elapsedSec,
    required this.strictMode,
    required this.blockedAttempts,
  });

  final String sessionId;
  final bool isRunning;
  final bool isPaused;
  final TimerMode mode;
  final String label;
  final int totalSec;
  final int remainingSec;
  final int elapsedSec;
  final bool strictMode;
  final int blockedAttempts;

  double get progress {
    if (mode == TimerMode.stopwatch || totalSec <= 0) return 1.0;
    return (1.0 - (remainingSec / totalSec)).clamp(0.0, 1.0);
  }

  factory ActiveSession.fromJson(Map<String, dynamic> json) {
    return ActiveSession(
      sessionId: json['sessionId']?.toString() ?? '',
      isRunning: json['isRunning'] as bool? ?? false,
      isPaused: json['isPaused'] as bool? ?? false,
      mode: json['mode'] == 'stopwatch'
          ? TimerMode.stopwatch
          : TimerMode.countdown,
      label: json['label']?.toString() ?? 'Focus Session',
      totalSec: (json['totalSec'] as num?)?.toInt() ?? 1500,
      remainingSec: (json['remainingSec'] as num?)?.toInt() ?? 1500,
      elapsedSec: (json['elapsedSec'] as num?)?.toInt() ?? 0,
      strictMode: json['strictMode'] as bool? ?? false,
      blockedAttempts: (json['blockedAttempts'] as num?)?.toInt() ?? 0,
    );
  }
}

class SessionHistoryEntry {
  const SessionHistoryEntry({
    required this.id,
    required this.label,
    required this.durationSec,
    required this.blockedAttempts,
    required this.completed,
    required this.timestampMs,
  });

  final String id;
  final String label;
  final int durationSec;
  final int blockedAttempts;
  final bool completed;
  final int timestampMs;

  factory SessionHistoryEntry.fromJson(Map<String, dynamic> json) {
    return SessionHistoryEntry(
      id: json['id']?.toString() ?? '',
      label: json['label']?.toString() ?? 'Focus Session',
      durationSec: (json['durationSec'] as num?)?.toInt() ?? 0,
      blockedAttempts: (json['blockedAttempts'] as num?)?.toInt() ?? 0,
      completed: json['completed'] as bool? ?? true,
      timestampMs: (json['timestampMs'] as num?)?.toInt() ?? 0,
    );
  }
}

class UpdateInfo {
  const UpdateInfo({
    required this.hasUpdate,
    required this.latestVersionCode,
    required this.latestVersionName,
    required this.apkUrl,
    required this.notes,
    this.error,
    this.needsFeedUrl = false,
  });

  final bool hasUpdate;
  final int latestVersionCode;
  final String latestVersionName;
  final String apkUrl;
  final String notes;
  final String? error;
  final bool needsFeedUrl;

  factory UpdateInfo.fromMap(Map<Object?, Object?> map) {
    return UpdateInfo(
      hasUpdate: map['hasUpdate'] == true,
      latestVersionCode: (map['latestVersionCode'] as num?)?.toInt() ?? 0,
      latestVersionName: map['latestVersionName']?.toString() ?? '',
      apkUrl: map['apkUrl']?.toString() ?? '',
      notes: map['notes']?.toString() ?? '',
      error: map['error']?.toString(),
      needsFeedUrl: map['needsFeedUrl'] == true,
    );
  }
}

class UpdateProgress {
  const UpdateProgress({
    required this.status,
    required this.progress,
    this.error,
  });

  final String status; // idle, downloading, verifying, ready, error
  final int progress;
  final String? error;

  static const idle = UpdateProgress(status: 'idle', progress: 0);

  factory UpdateProgress.fromJson(Map<String, dynamic> json) {
    return UpdateProgress(
      status: json['status']?.toString() ?? 'idle',
      progress: (json['progress'] as num?)?.toInt() ?? 0,
      error: json['error']?.toString(),
    );
  }
}
