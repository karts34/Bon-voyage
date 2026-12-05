import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/services/auth_provider.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class DashboardScreen extends ConsumerStatefulWidget {
  const DashboardScreen({super.key});

  @override
  ConsumerState<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends ConsumerState<DashboardScreen> {
  List<SavedTripModel> _trips = [];
  List<String> _favourites = [];
  bool _loading = true;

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
    final repo = ref.read(travelRepositoryProvider);
    try {
      final results = await Future.wait([
        repo.listTrips(),
        repo.listFavourites(),
      ]);
      if (!mounted) return;
      setState(() {
        _trips = results[0] as List<SavedTripModel>;
        _favourites = results[1] as List<String>;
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

    return AuroraScaffold(
      appBar: AuroraAppBar(
        title: 'Travel Hub Dashboard',
        actions: [
          IconButton(
            onPressed: () => context.push('/settings'),
            icon: const Icon(Icons.settings_outlined,
                color: AppColors.textPrimary),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 40),
        children: [
          GlassCard(
            highlighted: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  auth.isAuthenticated
                      ? 'Welcome back, ${auth.user!.fullName}'
                      : 'Guest Travel Hub',
                  style: AppTypography.heading(size: 20),
                ),
                const SizedBox(height: 4),
                Text(
                  auth.isAuthenticated
                      ? 'Your multimodal plans, budgets, and favourites sync with BON VOYAGE cloud.'
                      : 'Sign in to sync saved trips, favourites, and itineraries across devices.',
                  style: AppTypography.body(size: 13),
                ),
                if (!auth.isAuthenticated) ...[
                  const SizedBox(height: 12),
                  AuroraButton(
                    label: 'Sign In / Create Account',
                    expanded: false,
                    onPressed: () => context.push('/login'),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Bento Quick Metrics
          Row(
            children: [
              Expanded(
                child: GlassCard(
                  onTap: () => context.go('/trips'),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.luggage_outlined, color: AppColors.cyan),
                      const SizedBox(height: 8),
                      Text('${_trips.length}',
                          style: AppTypography.price(size: 24)),
                      Text('Saved Trips',
                          style: AppTypography.body(
                              size: 12, color: AppColors.textMuted)),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: GlassCard(
                  onTap: () => context.push('/favourites'),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.favorite_border,
                          color: AppColors.purpleGlow),
                      const SizedBox(height: 8),
                      Text('${_favourites.length}',
                          style: AppTypography.price(size: 24)),
                      Text('Favourites',
                          style: AppTypography.body(
                              size: 12, color: AppColors.textMuted)),
                    ],
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),

          // Upcoming Trips Bento Block
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Upcoming & Saved Journeys',
                  style: AppTypography.heading(size: 17)),
              TextButton(
                onPressed: () => context.go('/trips'),
                child: const Text('See All',
                    style: TextStyle(color: AppColors.cyan)),
              ),
            ],
          ),
          if (_loading)
            const LoadingSkeleton(count: 2)
          else if (_trips.isEmpty)
            EmptyState(
              title: 'No Saved Trips Yet',
              description:
                  'Compare multimodal options on Salem → Chennai or plan a route to save your first trip.',
              actionLabel: 'Explore Routes',
              onAction: () => context.push('/routes'),
            )
          else
            ..._trips.take(3).map(
                  (t) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: GlassCard(
                      onTap: () => context.push('/trips/${t.id}'),
                      child: Row(
                        children: [
                          const Icon(Icons.route, color: AppColors.cyan),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(t.title,
                                    style: AppTypography.heading(size: 15)),
                                Text(
                                  '${t.originSlug.toUpperCase()} → ${t.destinationSlug.toUpperCase()} • ${t.departureDate}',
                                  style: AppTypography.body(
                                      size: 12, color: AppColors.textMuted),
                                ),
                              ],
                            ),
                          ),
                          Text(
                            FormatUtils.inr(t.estimatedTotalInr),
                            style: const TextStyle(
                              color: AppColors.cyan,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
          const SizedBox(height: 14),

          // AI Recommendation + Budget Card
          GlassCard(
            onTap: () => context.push('/budget'),
            child: Row(
              children: [
                const Icon(Icons.pie_chart_rounded,
                    color: AppColors.electricBlue, size: 30),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Smart Budget Optimizer',
                          style: AppTypography.heading(size: 15)),
                      Text(
                        'Balance Transport, Stay, Food & Sightseeing inside your INR limit.',
                        style: AppTypography.body(size: 12),
                      ),
                    ],
                  ),
                ),
                const Icon(Icons.arrow_forward_ios,
                    size: 16, color: AppColors.textMuted),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
