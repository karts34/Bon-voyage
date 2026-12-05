import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/services/auth_provider.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class MyTripsScreen extends ConsumerStatefulWidget {
  const MyTripsScreen({super.key});

  @override
  ConsumerState<MyTripsScreen> createState() => _MyTripsScreenState();
}

class _MyTripsScreenState extends ConsumerState<MyTripsScreen> {
  String _tab = 'upcoming';
  bool _loading = true;
  List<SavedTripModel> _trips = [];

  static const _tabs = [
    ('upcoming', 'Upcoming'),
    ('completed', 'Completed'),
    ('cancelled', 'Cancelled'),
    ('saved', 'Saved'),
  ];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final auth = ref.read(authProvider);
    if (!auth.isAuthenticated) {
      setState(() => _loading = false);
      return;
    }
    setState(() => _loading = true);
    try {
      final list = await ref.read(travelRepositoryProvider).listTrips();
      if (!mounted) return;
      setState(() {
        _trips = list;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final filtered = _trips
        .where((t) => t.status.toLowerCase() == _tab)
        .toList();

    return AuroraScaffold(
      appBar: AuroraAppBar(
        title: 'My Trips',
        actions: [
          IconButton(
            onPressed: () => context.push('/favourites'),
            icon: const Icon(Icons.favorite_border, color: AppColors.cyan),
            tooltip: 'Saved favourites',
          ),
        ],
      ),
      body: !auth.isAuthenticated
          ? Padding(
              padding: const EdgeInsets.all(20),
              child: EmptyState(
                title: 'Sign In to Manage Trips',
                description:
                    'Save routes, track upcoming journeys, and access offline plans.',
                actionLabel: 'Sign In',
                onAction: () => context.push('/login'),
              ),
            )
          : Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 6),
                  child: SizedBox(
                    height: 38,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: _tabs.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 8),
                      itemBuilder: (_, idx) {
                        final (code, label) = _tabs[idx];
                        return ChoiceChip(
                          selected: _tab == code,
                          label: Text(label),
                          onSelected: (_) => setState(() => _tab = code),
                        );
                      },
                    ),
                  ),
                ),
                Expanded(
                  child: _loading
                      ? const Padding(
                          padding: EdgeInsets.all(16),
                          child: LoadingSkeleton(count: 3),
                        )
                      : filtered.isEmpty
                          ? Padding(
                              padding: const EdgeInsets.all(16),
                              child: EmptyState(
                                title: 'No $_tab trips yet',
                                description:
                                    'Compare transport options or save a multimodal route to populate this tab.',
                                actionLabel: 'Compare Routes',
                                onAction: () => context.go('/compare'),
                              ),
                            )
                          : RefreshIndicator(
                              onRefresh: _load,
                              child: ListView.builder(
                                padding:
                                    const EdgeInsets.fromLTRB(16, 8, 16, 110),
                                itemCount: filtered.length,
                                itemBuilder: (_, idx) {
                                  final t = filtered[idx];
                                  return Padding(
                                    padding: const EdgeInsets.only(bottom: 12),
                                    child: GlassCard(
                                      onTap: () =>
                                          context.push('/trips/${t.id}', extra: t),
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Row(
                                            mainAxisAlignment:
                                                MainAxisAlignment.spaceBetween,
                                            children: [
                                              Expanded(
                                                child: Text(t.title,
                                                    style:
                                                        AppTypography.heading(
                                                            size: 16)),
                                              ),
                                              Text(
                                                FormatUtils.inr(
                                                    t.estimatedTotalInr),
                                                style: const TextStyle(
                                                  color: AppColors.cyan,
                                                  fontWeight: FontWeight.w700,
                                                ),
                                              ),
                                            ],
                                          ),
                                          const SizedBox(height: 4),
                                          Text(
                                            '${t.originSlug.toUpperCase()} → ${t.destinationSlug.toUpperCase()} • ${t.departureDate} • ${t.passengers} pax',
                                            style: AppTypography.body(
                                                size: 12,
                                                color: AppColors.textMuted),
                                          ),
                                        ],
                                      ),
                                    ),
                                  );
                                },
                              ),
                            ),
                ),
              ],
            ),
    );
  }
}
