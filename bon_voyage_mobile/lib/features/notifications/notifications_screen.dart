import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() =>
      _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  List<Map<String, dynamic>> _items = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final list =
          await ref.read(travelRepositoryProvider).listNotifications();
      if (!mounted) return;
      setState(() {
        _items = list;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Notifications & Alerts'),
      body: _loading
          ? const Padding(
              padding: EdgeInsets.all(16),
              child: LoadingSkeleton(count: 2),
            )
          : _items.isEmpty
              ? const Padding(
                  padding: EdgeInsets.all(16),
                  child: EmptyState(
                    title: 'All Caught Up',
                    description:
                        'Trip reminders and provider status notices will appear here.',
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: _items.length,
                  itemBuilder: (_, idx) {
                    final n = _items[idx];
                    final isRead = n['is_read'] == true;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: GlassCard(
                        highlighted: !isRead,
                        onTap: () async {
                          final id = n['id']?.toString() ?? '';
                          if (id.isNotEmpty) {
                            await ref
                                .read(travelRepositoryProvider)
                                .markNotificationRead(id);
                            _load();
                          }
                        },
                        child: Row(
                          children: [
                            Icon(
                              isRead
                                  ? Icons.notifications_none
                                  : Icons.notifications_active,
                              color: isRead
                                  ? AppColors.textMuted
                                  : AppColors.cyan,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(n['title']?.toString() ?? 'Alert',
                                      style: AppTypography.heading(size: 14)),
                                  Text(n['message']?.toString() ?? '',
                                      style: AppTypography.body(size: 12)),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
    );
  }
}
