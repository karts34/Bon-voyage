import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class ExploreDestinationsScreen extends ConsumerStatefulWidget {
  const ExploreDestinationsScreen({super.key});

  @override
  ConsumerState<ExploreDestinationsScreen> createState() =>
      _ExploreDestinationsScreenState();
}

class _ExploreDestinationsScreenState
    extends ConsumerState<ExploreDestinationsScreen> {
  List<DestinationModel> _destinations = [];
  String _query = '';
  bool _loading = true;
  String? _error;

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
      final list = await ref.read(travelRepositoryProvider).getDestinations();
      if (!mounted) return;
      setState(() {
        _destinations = list;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Failed to fetch destinations: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _destinations
        .where((d) =>
            d.title.toLowerCase().contains(_query.toLowerCase()) ||
            d.category.toLowerCase().contains(_query.toLowerCase()))
        .toList();

    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Explore Destinations'),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: AuroraTextField(
              label: 'Filter Destinations',
              hint: 'Chennai, Ooty, Hill Station, Heritage...',
              prefixIcon: Icons.search,
              onChanged: (v) => setState(() => _query = v),
            ),
          ),
          Expanded(
            child: _loading
                ? const Padding(
                    padding: EdgeInsets.all(16),
                    child: LoadingSkeleton(count: 3),
                  )
                : _error != null
                    ? Padding(
                        padding: const EdgeInsets.all(16),
                        child: ErrorState(message: _error!, onRetry: _load),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.fromLTRB(16, 8, 16, 36),
                        itemCount: filtered.length,
                        itemBuilder: (_, idx) {
                          final d = filtered[idx];
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: GlassCard(
                              padding: EdgeInsets.zero,
                              onTap: () => context.push('/guide/${d.slug}'),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  ClipRRect(
                                    borderRadius: const BorderRadius.vertical(
                                        top: Radius.circular(18)),
                                    child: AuroraAssetImage(
                                      webOrAssetPath: d.imagePath,
                                      height: 150,
                                      width: double.infinity,
                                    ),
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.all(14),
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          mainAxisAlignment:
                                              MainAxisAlignment.spaceBetween,
                                          children: [
                                            Text(d.title,
                                                style: AppTypography.heading(
                                                    size: 18)),
                                            Text(
                                              '~${FormatUtils.inr(d.avgDailyBudgetInr)}/day',
                                              style: const TextStyle(
                                                color: AppColors.cyan,
                                                fontWeight: FontWeight.w700,
                                              ),
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 4),
                                        Text(d.tagline,
                                            style: AppTypography.body(size: 13)),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
