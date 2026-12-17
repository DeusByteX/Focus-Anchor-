import 'package:flutter/material.dart';
import '../state/focus_controller.dart';

class UpdateSheet extends StatefulWidget {
  const UpdateSheet({super.key, required this.controller});

  final FocusController controller;

  @override
  State<UpdateSheet> createState() => _UpdateSheetState();
}

class _UpdateSheetState extends State<UpdateSheet> {
  @override
  void initState() {
    super.initState();
    if (widget.controller.availableUpdate == null &&
        !widget.controller.isCheckingUpdate) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) widget.controller.checkForUpdates();
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    return ListenableBuilder(
      listenable: c,
      builder: (context, _) {
        final scheme = Theme.of(context).colorScheme;
        final info = c.availableUpdate;
        final prog = c.updateProgress;
        final isDownloading =
            prog.status == 'downloading' || prog.status == 'verifying';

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
                      Icon(Icons.system_update_rounded, color: scheme.primary),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          'App Updates',
                          style: Theme.of(context)
                              .textTheme
                              .titleMedium
                              ?.copyWith(fontWeight: FontWeight.bold),
                        ),
                      ),
                      Chip(
                        label: Text(
                          'v${c.currentVersionName} (${c.currentVersionCode})',
                          style: const TextStyle(fontSize: 11.5),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  if (c.isCheckingUpdate)
                    const Card(
                      child: ListTile(
                        leading: SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(strokeWidth: 2.5),
                        ),
                        title: Text('Checking for updates...'),
                        subtitle: Text('Connecting to FocusAnchor update service',
                            style: TextStyle(fontSize: 12)),
                      ),
                    )
                  else if (info?.hasUpdate == true)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Update Available: v${info!.latestVersionName}',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: scheme.primary,
                              ),
                            ),
                            if (info.notes.isNotEmpty) ...[
                              const SizedBox(height: 6),
                              Text(info.notes,
                                  style: const TextStyle(fontSize: 12.5)),
                            ],
                            const SizedBox(height: 14),
                            if (isDownloading) ...[
                              LinearProgressIndicator(
                                value: prog.status == 'verifying'
                                    ? null
                                    : prog.progress / 100.0,
                              ),
                              const SizedBox(height: 8),
                              Text(
                                prog.status == 'verifying'
                                    ? 'Verifying APK signature...'
                                    : 'Downloading update (${prog.progress}%)...',
                                style: const TextStyle(fontSize: 12),
                              ),
                            ] else
                              SizedBox(
                                width: double.infinity,
                                child: FilledButton.icon(
                                  onPressed: c.installAvailableUpdate,
                                  icon: const Icon(Icons.download_rounded),
                                  label: const Text('Update & Install Now'),
                                ),
                              ),
                            if (!c.canInstallPackages)
                              Padding(
                                padding: const EdgeInsets.only(top: 8),
                                child: Text(
                                  'Enable "Allow from this source" in Android Settings, then tap Update & Install Now again.',
                                  style: TextStyle(
                                      fontSize: 11.5, color: scheme.error),
                                ),
                              ),
                          ],
                        ),
                      ),
                    )
                  else if (info?.error != null)
                    Card(
                      child: ListTile(
                        leading: Icon(Icons.cloud_off_rounded,
                            color: scheme.error),
                        title: const Text('Unable to check for updates'),
                        subtitle: const Text(
                          'Check your internet connection or try again in a moment.',
                          style: TextStyle(fontSize: 12),
                        ),
                      ),
                    )
                  else
                    Card(
                      child: ListTile(
                        leading: Icon(Icons.check_circle_rounded,
                            color: scheme.secondary),
                        title: const Text('You are up to date'),
                        subtitle: Text(
                          'Installed: v${c.currentVersionName} (${c.currentVersionCode})',
                          style: const TextStyle(fontSize: 12),
                        ),
                      ),
                    ),
                  if (prog.status == 'error' && prog.error != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(
                        prog.error!,
                        style: TextStyle(fontSize: 12, color: scheme.error),
                      ),
                    ),
                  const SizedBox(height: 14),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.tonalIcon(
                      onPressed:
                          c.isCheckingUpdate ? null : () => c.checkForUpdates(),
                      icon: const Icon(Icons.sync_rounded),
                      label: const Text('Check for Updates'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}
