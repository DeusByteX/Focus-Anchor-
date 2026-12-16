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
