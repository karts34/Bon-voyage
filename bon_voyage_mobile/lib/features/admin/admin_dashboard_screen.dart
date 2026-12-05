import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/services/auth_provider.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class AdminDashboardScreen extends ConsumerStatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  ConsumerState<AdminDashboardScreen> createState() =>
      _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends ConsumerState<AdminDashboardScreen> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic>? _overview;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res =
          await ref.read(travelRepositoryProvider).getAdminOverview();
      if (!mounted) return;
      setState(() {
        _overview = res;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Admin access or backend unavailable: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    if (!auth.isAdmin) {
      return const AuroraScaffold(
        appBar: AuroraAppBar(title: 'Admin Dashboard'),
        body: Padding(
          padding: EdgeInsets.all(16),
          child: EmptyState(
            title: 'Administrator Access Required',
            description:
                'Sign in with an administrator account to monitor providers and system health.',
          ),
        ),
      );
    }

    final analytics =
        (_overview?['analytics'] as Map?)?.cast<String, dynamic>() ?? {};
    final providersRaw = _overview?['providers'];
    final providersList = providersRaw is List
        ? providersRaw
        : ((providersRaw as Map?)?['providers'] as List? ?? []);

    return AuroraScaffold(
      appBar: AuroraAppBar(
        title: 'Admin — Provider Monitoring',
        actions: [
          IconButton(
            onPressed: _load,
            icon: const Icon(Icons.refresh, color: AppColors.cyan),
          ),
        ],
      ),
      body: _loading
          ? const Padding(
              padding: EdgeInsets.all(16),
              child: LoadingSkeleton(count: 3),
            )
          : _error != null
              ? Padding(
                  padding: const EdgeInsets.all(16),
                  child: ErrorState(message: _error!, onRetry: _load),
                )
              : ListView(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 40),
                  children: [
                    GlassCard(
                      highlighted: true,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Platform KPIs',
                              style: AppTypography.heading(size: 16)),
                          const SizedBox(height: 8),
                          Text(
                            'Total Users: ${analytics['total_users'] ?? '-'} • Searches: ${analytics['total_searches'] ?? '-'} • Saved Trips: ${analytics['total_trips'] ?? '-'}',
                            style: AppTypography.body(size: 13),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text('Provider Status (Demo)',
                        style: AppTypography.heading(size: 16)),
                    const SizedBox(height: 8),
                    ...providersList.map((raw) {
                      final p = (raw as Map).cast<String, dynamic>();
                      final id = p['id']?.toString() ?? '';
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: GlassCard(
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(p['name']?.toString() ?? 'Provider',
                                        style:
                                            AppTypography.heading(size: 15)),
                                    Text(p['status']?.toString() ?? 'NON_LIVE',
                                        style: AppTypography.body(
                                            size: 12,
                                            color: AppColors.cyan)),
                                  ],
                                ),
                              ),
                              SecondaryButton(
                                label: 'Test',
                                onPressed: () async {
                                  final res = await ref
                                      .read(travelRepositoryProvider)
                                      .testAdminProvider(id);
                                  if (!context.mounted) return;
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                        content: Text(
                                            res['message']?.toString() ??
                                                'Tested provider')),
                                  );
                                },
                              ),
                            ],
                          ),
                        ),
                      );
                    }),
                  ],
                ),
    );
  }
}
