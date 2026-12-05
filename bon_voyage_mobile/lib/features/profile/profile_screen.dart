import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/localization/locale_provider.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/services/auth_provider.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authProvider);
    final locale = ref.watch(localeProvider);

    return AuroraScaffold(
      appBar: AuroraAppBar(
        title: 'My Profile',
        actions: [
          IconButton(
            onPressed: () => context.push('/settings'),
            icon: const Icon(Icons.settings_outlined,
                color: AppColors.textPrimary),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 110),
        children: [
          GlassCard(
            highlighted: true,
            child: Column(
              children: [
                CircleAvatar(
                  radius: 36,
                  backgroundColor: AppColors.electricBlue,
                  child: Text(
                    auth.user?.fullName.isNotEmpty == true
                        ? auth.user!.fullName[0].toUpperCase()
                        : 'G',
                    style: const TextStyle(
                      color: AppColors.textPrimary,
                      fontSize: 28,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  auth.user?.fullName ?? 'Guest Traveller',
                  style: AppTypography.heading(size: 20),
                ),
                const SizedBox(height: 4),
                Text(
                  auth.user?.email ?? 'Sign in to sync across web & Android',
                  style:
                      AppTypography.body(size: 13, color: AppColors.textMuted),
                ),
                const SizedBox(height: 14),
                if (auth.isAuthenticated)
                  SecondaryButton(
                    label: 'Edit Profile',
                    icon: Icons.edit_outlined,
                    onPressed: () => context.push('/profile/edit'),
                  )
                else
                  AuroraButton(
                    label: 'Sign In / Sign Up',
                    onPressed: () => context.push('/login'),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          GlassCard(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.language, color: AppColors.cyan),
                  title: const Text('Application Language'),
                  subtitle: Text(locale.languageCode.toUpperCase()),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/settings'),
                ),
                const Divider(color: AppColors.borderDefault),
                ListTile(
                  leading:
                      const Icon(Icons.notifications_none, color: AppColors.cyan),
                  title: const Text('Notifications & Alerts'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/notifications'),
                ),
                const Divider(color: AppColors.borderDefault),
                ListTile(
                  leading: const Icon(Icons.sensors_outlined,
                      color: AppColors.cyan),
                  title: const Text('Live Travel Intelligence Status'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push('/live-status'),
                ),
                if (auth.isAdmin) ...[
                  const Divider(color: AppColors.borderDefault),
                  ListTile(
                    leading: const Icon(Icons.admin_panel_settings_outlined,
                        color: AppColors.purpleGlow),
                    title: const Text('Admin & Provider Monitoring'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push('/admin'),
                  ),
                ],
              ],
            ),
          ),
          if (auth.isAuthenticated) ...[
            const SizedBox(height: 16),
            SecondaryButton(
              label: 'Log Out',
              icon: Icons.logout,
              expanded: true,
              onPressed: () async {
                await ref.read(authProvider.notifier).logout();
                if (!context.mounted) return;
                context.go('/login');
              },
            ),
          ],
        ],
      ),
    );
  }
}
