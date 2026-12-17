import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../models/focus_models.dart';
import '../state/focus_controller.dart';

class TimerScreen extends StatelessWidget {
  const TimerScreen({
    super.key,
    required this.controller,
    required this.onOpenPermissions,
    this.onOpenUpdates,
  });

  final FocusController controller;
  final VoidCallback onOpenPermissions;
  final VoidCallback? onOpenUpdates;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final session = controller.activeSession;
    final isRunning = session?.isRunning == true;
    final isPaused = session?.isPaused == true;

    final displaySec = isRunning
        ? (session!.mode == TimerMode.stopwatch
            ? session.elapsedSec
            : session.remainingSec)
        : controller.selectedMinutes * 60;

    final progress = isRunning ? session!.progress : 0.0;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
      children: [
        if (controller.availableUpdate?.hasUpdate == true &&
            onOpenUpdates != null)
          Card(
            margin: const EdgeInsets.only(bottom: 14),
            child: ListTile(
              leading: Icon(Icons.system_update_rounded, color: scheme.primary),
              title: Text(
                'Update v${controller.availableUpdate!.latestVersionName} available',
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
              subtitle: const Text(
                'Tap to download and install inside FocusAnchor.',
                style: TextStyle(fontSize: 12),
              ),
              trailing: FilledButton.tonal(
                onPressed: onOpenUpdates,
                child: const Text('Update'),
              ),
            ),
          ),
        if (!controller.permissions.allCriticalGranted)
          Container(
            margin: const EdgeInsets.only(bottom: 16),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  scheme.errorContainer.withValues(alpha: 0.55),
                  scheme.errorContainer.withValues(alpha: 0.25),
                ],
              ),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: scheme.error.withValues(alpha: 0.4)),
            ),
            child: ListTile(
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              leading: Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: scheme.error.withValues(alpha: 0.15),
                  shape: BoxShape.circle,
                ),
                child: Icon(Icons.shield_outlined, color: scheme.error),
              ),
              title: const Text('Shield setup incomplete',
                  style: TextStyle(fontWeight: FontWeight.bold)),
              subtitle: Text(
                '${controller.permissions.grantedCount}/4 permissions enabled. Tap Setup to activate.',
                style: const TextStyle(fontSize: 12),
              ),
              trailing: FilledButton.tonal(
                onPressed: onOpenPermissions,
                child: const Text('Setup'),
              ),
            ),
          ),
        if (!isRunning) ...[
          SegmentedButton<TimerMode>(
            segments: const [
              ButtonSegment(
                value: TimerMode.countdown,
                icon: Icon(Icons.timer_outlined),
                label: Text('Focus Timer'),
              ),
              ButtonSegment(
                value: TimerMode.stopwatch,
                icon: Icon(Icons.av_timer_rounded),
                label: Text('Open Stopwatch'),
              ),
            ],
            selected: {controller.selectedMode},
            onSelectionChanged: (s) => controller.setSelectedMode(s.first),
          ),
          const SizedBox(height: 12),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: const [
                ('Deep Study', 25),
                ('Coding Sprint', 50),
                ('Exam Prep', 90),
                ('Reading', 30),
              ].map((preset) {
                final isActive = controller.sessionLabel == preset.$1 &&
                    controller.selectedMinutes == preset.$2;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ActionChip(
                    avatar: Icon(
                      Icons.auto_awesome_rounded,
                      size: 15,
                      color: isActive ? scheme.primary : scheme.onSurfaceVariant,
                    ),
                    label: Text('${preset.$1} • ${preset.$2}m'),
                    side: isActive
                        ? BorderSide(color: scheme.primary, width: 1.2)
                        : null,
                    onPressed: () {
                      controller.setSessionLabel(preset.$1);
                      controller.setSelectedMinutes(preset.$2);
                    },
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 14),
        ],
        // Hero Chronograph Ring
        Center(
          child: Container(
            width: 264,
            height: 264,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              boxShadow: isRunning && !isPaused
                  ? [
                      BoxShadow(
                        color: scheme.primary.withValues(alpha: 0.18),
                        blurRadius: 36,
                        spreadRadius: 4,
                      ),
                    ]
                  : null,
            ),
            child: CustomPaint(
              painter: _ChronoRingPainter(
                progress: progress,
                trackColor: scheme.surfaceContainerHighest.withValues(alpha: 0.5),
                primaryColor: scheme.primary,
                secondaryColor: scheme.secondary,
                tickColor: scheme.onSurface.withValues(alpha: 0.16),
                isActive: isRunning && !isPaused,
              ),
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 12, vertical: 4),
                      decoration: BoxDecoration(
                        color: scheme.primary.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        isRunning
                            ? (isPaused ? 'PAUSED' : 'ANCHORED')
                            : (controller.selectedMode == TimerMode.stopwatch
                                ? 'STOPWATCH'
                                : 'READY'),
                        style: TextStyle(
                          fontSize: 11,
                          letterSpacing: 1.8,
                          fontWeight: FontWeight.w800,
                          color: scheme.primary,
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      FocusController.formatTimer(
                        isRunning ||
                                controller.selectedMode == TimerMode.countdown
                            ? displaySec
                            : 0,
                      ),
                      style: const TextStyle(
                        fontSize: 52,
                        letterSpacing: -1.5,
                        fontWeight: FontWeight.w700,
                        fontFeatures: [FontFeature.tabularFigures()],
                      ),
                    ),
                    const SizedBox(height: 6),
                    InkWell(
                      onTap: isRunning
                          ? null
                          : () => _editLabelDialog(context),
                      borderRadius: BorderRadius.circular(12),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 4),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              isRunning
                                  ? session!.label
                                  : controller.sessionLabel,
                              style: Theme.of(context)
                                  .textTheme
                                  .bodyMedium
                                  ?.copyWith(
                                    color: scheme.onSurfaceVariant,
                                    fontWeight: FontWeight.w500,
                                  ),
                            ),
                            if (!isRunning) ...[
                              const SizedBox(width: 4),
                              Icon(Icons.edit_rounded,
                                  size: 13, color: scheme.onSurfaceVariant),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 20),
        if (isRunning) ...[
          Wrap(
            alignment: WrapAlignment.center,
            spacing: 10,
            children: [
              Chip(
                avatar: Icon(Icons.shield_rounded,
                    size: 16, color: scheme.secondary),
                label: Text('${session!.blockedAttempts} blocked'),
              ),
              if (session.strictMode)
                Chip(
                  avatar: Icon(Icons.lock_rounded,
                      size: 16, color: scheme.primary),
                  label: const Text('Strict Mode'),
                ),
            ],
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 15),
                  ),
                  onPressed: isPaused
                      ? controller.resumeSession
                      : controller.pauseSession,
                  icon: Icon(isPaused
                      ? Icons.play_arrow_rounded
                      : Icons.pause_rounded),
                  label: Text(isPaused ? 'Resume' : 'Pause',
                      style: const TextStyle(fontWeight: FontWeight.bold)),
                ),
              ),
              if (!session.strictMode) ...[
                const SizedBox(width: 12),
                Expanded(
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 15),
                    ),
                    onPressed: controller.stopSession,
                    icon: const Icon(Icons.stop_rounded),
                    label: const Text('End Session',
                        style: TextStyle(fontWeight: FontWeight.w600)),
                  ),
                ),
              ],
            ],
          ),
        ] else ...[
          if (controller.selectedMode == TimerMode.countdown) ...[
            Wrap(
              alignment: WrapAlignment.center,
              spacing: 10,
              children: [15, 25, 50, 90].map((m) {
                final selected = controller.selectedMinutes == m;
                return ChoiceChip(
                  label: Text('$m min',
                      style: TextStyle(
                        fontWeight:
                            selected ? FontWeight.bold : FontWeight.w500,
                      )),
                  selected: selected,
                  onSelected: (_) => controller.setSelectedMinutes(m),
                );
              }).toList(),
            ),
            const SizedBox(height: 6),
            Slider(
              value: controller.selectedMinutes.toDouble(),
              min: 5,
              max: 180,
              divisions: 35,
              label: '${controller.selectedMinutes} min',
              onChanged: (v) => controller.setSelectedMinutes(v.round()),
            ),
          ],
          Card(
            child: SwitchListTile(
              secondary: Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                  color: scheme.primary.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(Icons.lock_outline_rounded, color: scheme.primary),
              ),
              title: const Text('Strict Mode',
                  style: TextStyle(fontWeight: FontWeight.w700)),
              subtitle: const Text(
                'Locks early exit and protects FocusAnchor in Settings.',
                style: TextStyle(fontSize: 12),
              ),
              value: controller.strictMode,
              onChanged: controller.setStrictMode,
            ),
          ),
          const SizedBox(height: 16),
          Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              gradient: LinearGradient(
                colors: [scheme.primary, scheme.secondary],
              ),
              boxShadow: [
                BoxShadow(
                  color: scheme.primary.withValues(alpha: 0.28),
                  blurRadius: 18,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: Colors.transparent,
                shadowColor: Colors.transparent,
                foregroundColor: scheme.onPrimary,
                padding: const EdgeInsets.symmetric(vertical: 17),
              ),
              onPressed: controller.startSession,
              icon: const Icon(Icons.anchor_rounded),
              label: Text(
                'Start Focus (${controller.blockedApps.length} apps blocked)',
                style:
                    const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
            ),
          ),
        ],
        const SizedBox(height: 20),
        Row(
          children: [
            Expanded(
              child: _BentoStatCard(
                label: 'Focused Today',
                value: '${controller.totalFocusMinutesToday}m',
                icon: Icons.bolt_rounded,
                accent: scheme.primary,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _BentoStatCard(
                label: 'Focus Streak',
                value: '${controller.focusStreakDays}d',
                icon: Icons.local_fire_department_rounded,
                accent: const Color(0xFFF59E0B),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Future<void> _editLabelDialog(BuildContext context) async {
    final textCtrl = TextEditingController(text: controller.sessionLabel);
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Session Name'),
        content: TextField(
          controller: textCtrl,
          autofocus: true,
          decoration: const InputDecoration(
            hintText: 'e.g. Deep Study, Exam Prep, Coding',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () {
              controller.setSessionLabel(textCtrl.text);
              Navigator.pop(ctx);
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
    textCtrl.dispose();
  }
}

class _BentoStatCard extends StatelessWidget {
  const _BentoStatCard({
    required this.label,
    required this.value,
    required this.icon,
    required this.accent,
  });

  final String label;
  final String value;
  final IconData icon;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: accent.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: accent, size: 22),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(value,
                      style: const TextStyle(
                          fontSize: 22, fontWeight: FontWeight.w800)),
                  Text(label,
                      style: Theme.of(context).textTheme.bodySmall,
                      overflow: TextOverflow.ellipsis),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ChronoRingPainter extends CustomPainter {
  const _ChronoRingPainter({
    required this.progress,
    required this.trackColor,
    required this.primaryColor,
    required this.secondaryColor,
    required this.tickColor,
    required this.isActive,
  });

  final double progress;
  final Color trackColor;
  final Color primaryColor;
  final Color secondaryColor;
  final Color tickColor;
  final bool isActive;

  @override
  void paint(Canvas canvas, Size size) {
    const stroke = 13.0;
    final center = (Offset.zero & size).center;
    final outerRadius = math.min(size.width, size.height) / 2 - 4;
    final radius = outerRadius - 14;

    // 60 precision chronograph tick marks
    final tickPaint = Paint()
      ..color = tickColor
      ..strokeWidth = 1.5
      ..strokeCap = StrokeCap.round;

    for (var i = 0; i < 60; i++) {
      final angle = (i * 6.0) * math.pi / 180.0 - math.pi / 2;
      final isMajor = i % 5 == 0;
      final r1 = outerRadius;
      final r2 = outerRadius - (isMajor ? 7.0 : 3.5);
      canvas.drawLine(
        Offset(center.dx + r1 * math.cos(angle), center.dy + r1 * math.sin(angle)),
        Offset(center.dx + r2 * math.cos(angle), center.dy + r2 * math.sin(angle)),
        tickPaint,
      );
    }

    final trackPaint = Paint()
      ..color = trackColor
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke;

    canvas.drawCircle(center, radius, trackPaint);

    if (progress > 0 || isActive) {
      final sweep = progress > 0 ? 2 * math.pi * progress : 0.06;
      final rect = Rect.fromCircle(center: center, radius: radius);
      final progPaint = Paint()
        ..shader = SweepGradient(
          startAngle: -math.pi / 2,
          endAngle: 1.5 * math.pi,
          colors: [primaryColor, secondaryColor, primaryColor],
        ).createShader(rect)
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = stroke;

      canvas.drawArc(rect, -math.pi / 2, sweep, false, progPaint);
    }
  }

  @override
  bool shouldRepaint(covariant _ChronoRingPainter oldDelegate) =>
      oldDelegate.progress != progress ||
      oldDelegate.primaryColor != primaryColor ||
      oldDelegate.isActive != isActive;
}
