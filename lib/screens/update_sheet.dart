import 'package:flutter/material.dart';
import '../state/focus_controller.dart';

class UpdateSheet extends StatefulWidget {
  const UpdateSheet({super.key, required this.controller});

  final FocusController controller;

  @override
  State<UpdateSheet> createState() => _UpdateSheetState();
}

class _UpdateSheetState extends State<UpdateSheet> {
  late final TextEditingController _urlCtrl;

  @override
  void initState() {
    super.initState();
    _urlCtrl = TextEditingController(text: widget.controller.updateFeedUrl);
    if (widget.controller.availableUpdate == null &&
        !widget.controller.isCheckingUpdate &&
        widget.controller.updateFeedUrl.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) widget.controller.checkForUpdates();
      });
    }
  }

  @override
  void dispose() {
    _urlCtrl.dispose();
    super.dispose();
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
            padding: EdgeInsets.fromLTRB(
              20,
              12,
              20,
              24 + MediaQuery.of(context).viewInsets.bottom,
            ),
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
                  if (info?.hasUpdate == true)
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
                        leading: Icon(Icons.error_outline_rounded,
                            color: scheme.error),
                        title: const Text('Update check failed'),
                        subtitle: Text(info!.error!,
                            style: const TextStyle(fontSize: 12)),
                      ),
                    )
                  else if (info != null && !info.needsFeedUrl)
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
                  Text(
                    'Update Source URL (HTTPS)',
                    style: Theme.of(context)
                        .textTheme
                        .labelLarge
                        ?.copyWith(fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Point to your update.json or GitHub Releases API (https://api.github.com/repos/OWNER/REPO/releases/latest). Only signature-verified APKs are allowed.',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: _urlCtrl,
                    decoration: const InputDecoration(
                      hintText:
                          'https://api.github.com/repos/user/repo/releases/latest',
                      isDense: true,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: FilledButton.tonalIcon(
                          onPressed: c.isCheckingUpdate
                              ? null
                              : () async {
                                  await c.setUpdateFeedUrl(_urlCtrl.text);
                                  await c.checkForUpdates(
                                    overrideUrl: _urlCtrl.text,
                                  );
                                },
                          icon: c.isCheckingUpdate
                              ? const SizedBox(
                                  width: 16,
                                  height: 16,
                                  child:
                                      CircularProgressIndicator(strokeWidth: 2),
                                )
                              : const Icon(Icons.sync_rounded),
                          label: const Text('Save & Check for Update'),
                        ),
                      ),
                    ],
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
