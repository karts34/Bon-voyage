import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/localization/locale_provider.dart';
import '../../core/storage/local_storage.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/services/auth_provider.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  bool _reducedMotion = false;
  bool _notifications = true;

  @override
  void initState() {
    super.initState();
    _loadPrefs();
  }

  Future<void> _loadPrefs() async {
    final rm = await ref.read(localStorageProvider).getReducedMotion();
    if (mounted) setState(() => _reducedMotion = rm);
  }

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final auth = ref.watch(authProvider);

    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Settings & Preferences'),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          GlassCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Language (EN / TA / HI)',
                    style: AppTypography.heading(size: 16)),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  children: [
                    ChoiceChip(
                      selected: locale.languageCode == 'en',
                      label: const Text('English'),
                      onSelected: (_) =>
                          ref.read(localeProvider.notifier).setLocale('en'),
                    ),
                    ChoiceChip(
                      selected: locale.languageCode == 'ta',
                      label: const Text('தமிழ்'),
                      onSelected: (_) =>
                          ref.read(localeProvider.notifier).setLocale('ta'),
                    ),
                    ChoiceChip(
                      selected: locale.languageCode == 'hi',
                      label: const Text('हिन्दी'),
                      onSelected: (_) =>
                          ref.read(localeProvider.notifier).setLocale('hi'),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          GlassCard(
            child: Column(
              children: [
                SwitchListTile(
                  title: const Text('Trip Reminders & Alerts'),
                  value: _notifications,
                  onChanged: (v) => setState(() => _notifications = v),
                ),
                const Divider(color: AppColors.borderDefault),
                SwitchListTile(
                  title: const Text('Reduced Motion (Accessibility)'),
                  value: _reducedMotion,
                  onChanged: (v) async {
                    setState(() => _reducedMotion = v);
                    await ref.read(localStorageProvider).setReducedMotion(v);
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          GlassCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Offline Storage & Account',
                    style: AppTypography.heading(size: 16)),
                const SizedBox(height: 10),
                SecondaryButton(
                  label: 'Clear Offline Cache',
                  icon: Icons.cleaning_services_outlined,
                  expanded: true,
                  onPressed: () async {
                    await ref
                        .read(localStorageProvider)
                        .saveOfflineItineraryJson('');
                    if (!context.mounted) return;
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Offline cache cleared.')),
                    );
                  },
                ),
                if (auth.isAuthenticated) ...[
                  const SizedBox(height: 10),
                  SecondaryButton(
                    label: 'Export Account Data (JSON)',
                    icon: Icons.download_outlined,
                    expanded: true,
                    onPressed: () async {
                      final data = await ref
                          .read(travelRepositoryProvider)
                          .exportProfile();
                      if (!context.mounted) return;
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                            content: Text(
                                'Export ready (${data.keys.length} sections).')),
                      );
                    },
                  ),
                  const SizedBox(height: 10),
                  SecondaryButton(
                    label: 'Delete Account',
                    icon: Icons.delete_forever_outlined,
                    expanded: true,
                    onPressed: () async {
                      final ok = await showConfirmationDialog(
                        context,
                        title: 'Delete Account Permanently?',
                        message:
                            'All personal trips and profile preferences will be deleted.',
                        confirmLabel: 'Delete Account',
                      );
                      if (!ok) return;
                      await ref
                          .read(travelRepositoryProvider)
                          .deleteAccount();
                      await ref.read(authProvider.notifier).logout();
                      if (!context.mounted) return;
                      context.go('/login');
                    },
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 12),
          GlassCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('About BON VOYAGE',
                    style: AppTypography.heading(size: 15)),
                const SizedBox(height: 4),
                Text(
                  'Version 2.0.0 • AI-Powered Multimodal Travel Intelligence Platform • India First.',
                  style: AppTypography.body(size: 12),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
