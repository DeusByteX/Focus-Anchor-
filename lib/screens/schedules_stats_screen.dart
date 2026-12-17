import 'package:flutter/material.dart';
import '../models/focus_models.dart';
import '../state/focus_controller.dart';

class SchedulesStatsScreen extends StatelessWidget {
  const SchedulesStatsScreen({super.key, required this.controller});

  final FocusController controller;

  static const _dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  static const _dayLetters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final totalBlocked = controller.history
        .fold<int>(0, (sum, h) => sum + h.blockedAttempts);

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 28),
      children: [
        // Analytics Bento Row
        Row(
          children: [
            Expanded(
              child: _MetricTile(
                label: 'Screen Time',
                value: '${controller.totalUsageMinutesToday}m',
                color: scheme.primary,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _MetricTile(
                label: 'Sessions',
                value:
                    '${controller.history.where((h) => h.completed).length}',
                color: scheme.secondary,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: _MetricTile(
                label: 'Blocked',
                value: '$totalBlocked',
                color: const Color(0xFFF59E0B),
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        _WeeklyFocusCard(history: controller.history),
        const SizedBox(height: 20),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Recurring Schedules',
                style: Theme.of(context)
                    .textTheme
                    .titleMedium
                    ?.copyWith(fontWeight: FontWeight.w800)),
            FilledButton.tonalIcon(
              onPressed: () => _showAddScheduleDialog(context),
              icon: const Icon(Icons.add_rounded, size: 18),
              label: const Text('New'),
            ),
          ],
        ),
        const SizedBox(height: 8),
        if (controller.schedules.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(18),
              child: Text(
                'No recurring schedules yet. Add a study or sleep window to automatically lock distracting apps.',
              ),
            ),
          )
        else
          ...controller.schedules.map((s) {
            return Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 8, 12),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(s.name,
                              style: const TextStyle(
                                  fontSize: 15, fontWeight: FontWeight.w700)),
                          const SizedBox(height: 4),
                          Text(
                            '${_fmtMin(s.startMinutes)} – ${_fmtMin(s.endMinutes)}',
                            style: TextStyle(
                                fontSize: 12.5,
                                color: scheme.primary,
                                fontWeight: FontWeight.w600),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 4,
                            children: List.generate(7, (idx) {
                              final active = s.days.contains(idx + 1);
                              return Container(
                                width: 24,
                                height: 24,
                                alignment: Alignment.center,
                                decoration: BoxDecoration(
                                  color: active
                                      ? scheme.primary.withValues(alpha: 0.20)
                                      : scheme.surfaceContainerHighest
                                          .withValues(alpha: 0.4),
                                  borderRadius: BorderRadius.circular(7),
                                ),
                                child: Text(
                                  _dayLetters[idx],
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.bold,
                                    color: active
                                        ? scheme.primary
                                        : scheme.onSurfaceVariant,
                                  ),
                                ),
                              );
                            }),
                          ),
                        ],
                      ),
                    ),
                    Switch(
                      value: s.enabled,
                      onChanged: (v) => controller.toggleSchedule(s.id, v),
                    ),
                    IconButton(
                      icon: const Icon(Icons.delete_outline_rounded),
                      onPressed: () => controller.deleteSchedule(s.id),
                    ),
                  ],
                ),
              ),
            );
          }),
        const SizedBox(height: 20),
        Text('Recent Focus Sessions',
            style: Theme.of(context)
                .textTheme
                .titleMedium
                ?.copyWith(fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        if (controller.history.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(18),
              child: Text(
                  'Complete your first focus session to see your history here.'),
            ),
          )
        else
          ...controller.history.take(25).map((h) {
            final mins = (h.durationSec / 60).round();
            return Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: Container(
                  padding: const EdgeInsets.all(9),
                  decoration: BoxDecoration(
                    color: (h.completed ? scheme.secondary : scheme.outline)
                        .withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    h.completed
                        ? Icons.check_circle_rounded
                        : Icons.pause_circle_outline_rounded,
                    color: h.completed ? scheme.secondary : scheme.outline,
                  ),
                ),
                title: Text(h.label,
                    style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Text(
                  '$mins min • ${h.blockedAttempts} distractions blocked',
                  style: const TextStyle(fontSize: 12),
                ),
                trailing: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: (h.completed ? scheme.secondary : scheme.outline)
                        .withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(
                    h.completed ? 'Done' : 'Ended',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.bold,
                      color: h.completed ? scheme.secondary : scheme.outline,
                    ),
                  ),
                ),
              ),
            );
          }),
      ],
    );
  }

  static String _fmtMin(int total) {
    final h = (total ~/ 60).toString().padLeft(2, '0');
    final m = (total % 60).toString().padLeft(2, '0');
    return '$h:$m';
  }

  Future<void> _showAddScheduleDialog(BuildContext context) async {
    final nameCtrl = TextEditingController(text: 'Evening Study');
    var start = const TimeOfDay(hour: 19, minute: 0);
    var end = const TimeOfDay(hour: 21, minute: 0);
    final selectedDays = <int>{1, 2, 3, 4, 5};

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: const Text('New Focus Schedule'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Schedule Name',
                  ),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 6,
                  children: List.generate(7, (idx) {
                    final day = idx + 1;
                    final sel = selectedDays.contains(day);
                    return FilterChip(
                      label: Text(_dayLabels[idx]),
                      selected: sel,
                      onSelected: (v) {
                        setLocal(() {
                          if (v) {
                            selectedDays.add(day);
                          } else {
                            selectedDays.remove(day);
                          }
                        });
                      },
                    );
                  }),
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    TextButton(
                      onPressed: () async {
                        final picked = await showTimePicker(
                          context: ctx,
                          initialTime: start,
                        );
                        if (picked != null) setLocal(() => start = picked);
                      },
                      child: Text('Start: ${start.format(ctx)}'),
                    ),
                    TextButton(
                      onPressed: () async {
                        final picked = await showTimePicker(
                          context: ctx,
                          initialTime: end,
                        );
                        if (picked != null) setLocal(() => end = picked);
                      },
                      child: Text('End: ${end.format(ctx)}'),
                    ),
                  ],
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () {
                if (selectedDays.isEmpty) return;
                controller.addSchedule(
                  FocusSchedule(
                    id: DateTime.now().millisecondsSinceEpoch.toString(),
                    name: nameCtrl.text.trim().isEmpty
                        ? 'Study Block'
                        : nameCtrl.text.trim(),
                    days: selectedDays.toList()..sort(),
                    startMinutes: start.hour * 60 + start.minute,
                    endMinutes: end.hour * 60 + end.minute,
                  ),
                );
                Navigator.pop(ctx);
              },
              child: const Text('Save'),
            ),
          ],
        ),
      ),
    );
    nameCtrl.dispose();
  }
}

class _MetricTile extends StatelessWidget {
  const _MetricTile({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              value,
              style: TextStyle(
                  fontSize: 22, fontWeight: FontWeight.w800, color: color),
            ),
            const SizedBox(height: 2),
            Text(label, style: Theme.of(context).textTheme.bodySmall),
          ],
        ),
      ),
    );
  }
}

class _WeeklyFocusCard extends StatelessWidget {
  const _WeeklyFocusCard({required this.history});

  final List<SessionHistoryEntry> history;

  static const _letters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final days = List.generate(7, (i) => today.subtract(Duration(days: 6 - i)));

    final minsPerDay = days.map((d) {
      final startMs = d.millisecondsSinceEpoch;
      final endMs = d.add(const Duration(days: 1)).millisecondsSinceEpoch;
      final sec = history
          .where((e) => e.timestampMs >= startMs && e.timestampMs < endMs)
          .fold<int>(0, (sum, e) => sum + e.durationSec);
      return sec ~/ 60;
    }).toList();

    final maxMins = minsPerDay.fold<int>(30, (a, b) => b > a ? b : a);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('7-Day Focus Activity',
                    style: TextStyle(fontWeight: FontWeight.w800)),
                Text(
                  '${minsPerDay.fold(0, (a, b) => a + b)}m total',
                  style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: scheme.primary),
                ),
              ],
            ),
            const SizedBox(height: 14),
            SizedBox(
              height: 82,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: List.generate(7, (i) {
                  final mins = minsPerDay[i];
                  final ratio = (mins / maxMins).clamp(0.08, 1.0);
                  final isToday = i == 6;
                  return Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: [
                        Text(
                          mins > 0 ? '${mins}m' : '',
                          style: TextStyle(
                              fontSize: 10, color: scheme.onSurfaceVariant),
                        ),
                        const SizedBox(height: 4),
                        Flexible(
                          child: FractionallySizedBox(
                            heightFactor: ratio,
                            child: Container(
                              width: 18,
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(6),
                                gradient: LinearGradient(
                                  begin: Alignment.bottomCenter,
                                  end: Alignment.topCenter,
                                  colors: isToday
                                      ? [scheme.primary, scheme.secondary]
                                      : [
                                          scheme.primary.withValues(alpha: 0.45),
                                          scheme.primary.withValues(alpha: 0.75),
                                        ],
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          _letters[(days[i].weekday - 1).clamp(0, 6)],
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight:
                                isToday ? FontWeight.bold : FontWeight.normal,
                            color: isToday
                                ? scheme.primary
                                : scheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                  );
                }),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
