import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../../shared/widgets/dark_route_map.dart';
import '../travel/data/travel_repository.dart';

class RoutePlannerScreen extends ConsumerStatefulWidget {
  final String origin;
  final String destination;

  const RoutePlannerScreen({
    super.key,
    this.origin = 'salem',
    this.destination = 'chennai',
  });

  @override
  ConsumerState<RoutePlannerScreen> createState() => _RoutePlannerScreenState();
}

class _RoutePlannerScreenState extends ConsumerState<RoutePlannerScreen> {
  bool _multimodalTab = true;
  bool _loading = true;
  String? _error;
  RoutePlanBundle? _bundle;
  String? _selectedRouteId;

  @override
  void initState() {
    super.initState();
    _loadRoutes();
  }

  Future<void> _loadRoutes() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await ref.read(travelRepositoryProvider).planRoutes(
            origin: widget.origin,
            destination: widget.destination,
            multimodalOnly: false,
          );
      if (!mounted) return;
      setState(() {
        _bundle = res;
        _selectedRouteId =
            res.routes.isNotEmpty ? res.routes.first.id : null;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Unable to load route topology: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final allRoutes = _bundle?.routes ?? [];
    final filtered = allRoutes
        .where((r) => _multimodalTab ? r.isMultimodal : !r.isMultimodal)
        .toList();
    final visibleRoutes = filtered.isEmpty ? allRoutes : filtered;

    return AuroraScaffold(
      appBar: AuroraAppBar(
        title: 'Multimodal Route Planner',
        actions: [
          IconButton(
            onPressed: _loadRoutes,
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
                  child: ErrorState(message: _error!, onRetry: _loadRoutes),
                )
              : ListView(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 40),
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '${widget.origin.toUpperCase()} → ${widget.destination.toUpperCase()}',
                          style: AppTypography.heading(size: 16),
                        ),
                        const DataStatusBadge(status: 'DEMONSTRATION'),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: ChoiceChip(
                            selected: !_multimodalTab,
                            label: const Text('Direct Routes'),
                            onSelected: (_) =>
                                setState(() => _multimodalTab = false),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: ChoiceChip(
                            selected: _multimodalTab,
                            label: const Text('Multi-Modal (Recommended)'),
                            onSelected: (_) =>
                                setState(() => _multimodalTab = true),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    if (visibleRoutes.isNotEmpty)
                      SizedBox(
                        height: 240,
                        child: DarkRouteMap(
                          routes: visibleRoutes,
                          selectedRouteId: _selectedRouteId,
                        ),
                      ),
                    const SizedBox(height: 14),
                    ...visibleRoutes.map((route) {
                      final selected = route.id == _selectedRouteId;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: GlassCard(
                          highlighted: selected,
                          onTap: () =>
                              setState(() => _selectedRouteId = route.id),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Expanded(
                                    child: Text(route.title,
                                        style:
                                            AppTypography.heading(size: 15)),
                                  ),
                                  Text(
                                    FormatUtils.inr(
                                        route.estimatedTotalCostInr),
                                    style: const TextStyle(
                                      color: AppColors.cyan,
                                      fontWeight: FontWeight.w700,
                                      fontSize: 15,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Text(
                                '${FormatUtils.duration(route.totalDurationMins)} • ${route.distanceKm} km • ${route.transfersCount} transfer(s)',
                                style: AppTypography.body(
                                    size: 12, color: AppColors.textMuted),
                              ),
                              const SizedBox(height: 10),
                              Row(
                                children: [
                                  SecondaryButton(
                                    label: 'View Timeline',
                                    icon: Icons.timeline,
                                    onPressed: () => context.push(
                                      '/routes/timeline',
                                      extra: route,
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  AuroraButton(
                                    label: 'Save Route',
                                    expanded: false,
                                    onPressed: () async {
                                      try {
                                        await ref
                                            .read(travelRepositoryProvider)
                                            .createTrip({
                                          'title': route.title,
                                          'origin_slug': widget.origin,
                                          'destination_slug': widget.destination,
                                          'departure_date': DateTime.now()
                                              .add(const Duration(days: 2))
                                              .toIso8601String()
                                              .split('T')
                                              .first,
                                          'passengers': 1,
                                          'estimated_total_inr':
                                              route.estimatedTotalCostInr,
                                          'selected_mode': route.isMultimodal
                                              ? 'multimodal'
                                              : 'direct',
                                          'notes': 'Saved from Route Planner',
                                        });
                                        if (!context.mounted) return;
                                        ScaffoldMessenger.of(context)
                                            .showSnackBar(
                                          const SnackBar(
                                              content: Text(
                                                  'Route saved to My Trips.')),
                                        );
                                      } catch (e) {
                                        if (!context.mounted) return;
                                        ScaffoldMessenger.of(context)
                                            .showSnackBar(
                                          SnackBar(
                                              content: Text(
                                                  'Sign in to save route: $e')),
                                        );
                                      }
                                    },
                                  ),
                                ],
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
