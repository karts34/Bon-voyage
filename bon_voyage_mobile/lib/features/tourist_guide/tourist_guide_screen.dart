import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class TouristGuideScreen extends ConsumerStatefulWidget {
  final String slug;
  const TouristGuideScreen({super.key, this.slug = 'chennai'});

  @override
  ConsumerState<TouristGuideScreen> createState() => _TouristGuideScreenState();
}

class _TouristGuideScreenState extends ConsumerState<TouristGuideScreen> {
  String _tab = 'Attractions';
  bool _loading = true;
  String? _error;
  DestinationModel? _destination;
  List<AttractionModel> _attractions = [];
  bool _isFavourite = false;

  static const _tabs = [
    'Attractions',
    'Food',
    'Activities',
    'Culture',
    'Nearby Places',
  ];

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
    final repo = ref.read(travelRepositoryProvider);
    try {
      final detail = await repo.getDestinationDetail(widget.slug);
      final dest = DestinationModel.fromJson(
          (detail['destination'] as Map?)?.cast<String, dynamic>() ?? detail);
      final attrs = await repo.getAttractions(widget.slug);
      if (!mounted) return;
      setState(() {
        _destination = dest;
        _attractions = attrs;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Could not load destination guide: $e';
      });
    }
  }

  Future<void> _toggleFav() async {
    try {
      await ref
          .read(travelRepositoryProvider)
          .toggleFavourite(widget.slug, add: !_isFavourite);
      setState(() => _isFavourite = !_isFavourite);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Sign in to save favourites: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final dest = _destination;

    return AuroraScaffold(
      appBar: AuroraAppBar(
        title: 'Guide — ${dest?.title ?? widget.slug.toUpperCase()}',
        actions: [
          IconButton(
            onPressed: _toggleFav,
            icon: Icon(
              _isFavourite ? Icons.favorite : Icons.favorite_border,
              color: _isFavourite ? AppColors.error : AppColors.textPrimary,
            ),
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
                    if (dest != null) ...[
                      ClipRRect(
                        borderRadius: BorderRadius.circular(20),
                        child: Stack(
                          children: [
                            AuroraAssetImage(
                              webOrAssetPath: dest.imagePath,
                              height: 190,
                              width: double.infinity,
                            ),
                            Positioned(
                              left: 12,
                              bottom: 12,
                              child: DataStatusBadge(status: dest.dataStatus),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(dest.title, style: AppTypography.heading(size: 24)),
                      const SizedBox(height: 4),
                      Text(dest.description,
                          style: AppTypography.body(size: 13)),
                      const SizedBox(height: 10),
                      LayoutBuilder(
                        builder: (context, constraints) {
                          final largeText =
                              MediaQuery.textScalerOf(context).scale(1) > 1.25;
                          final compact =
                              constraints.maxWidth < 520 || largeText;
                          final findStays = SecondaryButton(
                            label: 'Find Stays',
                            icon: Icons.hotel_outlined,
                            expanded: compact,
                            onPressed: () => context
                                .push('/hotels?destination=${dest.slug}'),
                          );
                          final plan = AuroraButton(
                            label: 'Plan Itinerary',
                            expanded: compact,
                            onPressed: () => context
                                .push('/itinerary?destination=${dest.slug}'),
                          );

                          if (compact) {
                            return Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                findStays,
                                const SizedBox(height: 8),
                                plan,
                              ],
                            );
                          }

                          return Row(
                            children: [
                              findStays,
                              const SizedBox(width: 8),
                              plan,
                            ],
                          );
                        },
                      ),
                      const SizedBox(height: 16),
                    ],

                    // Section Tabs
                    SizedBox(
                      height: 38,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: _tabs.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 8),
                        itemBuilder: (_, idx) {
                          final t = _tabs[idx];
                          return ChoiceChip(
                            selected: _tab == t,
                            label: Text(t),
                            onSelected: (_) => setState(() => _tab = t),
                          );
                        },
                      ),
                    ),
                    const SizedBox(height: 14),

                    if (_tab == 'Food' && dest != null)
                      GlassCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Local Cuisine Highlights',
                                style: AppTypography.heading(size: 16)),
                            const SizedBox(height: 8),
                            ...dest.localFoods.map(
                              (f) => Padding(
                                padding: const EdgeInsets.only(bottom: 6),
                                child: Text('• $f',
                                    style: AppTypography.body(size: 13)),
                              ),
                            ),
                          ],
                        ),
                      )
                    else if (_tab == 'Culture' && dest != null)
                      GlassCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('Cultural & Seasonal Notes',
                                style: AppTypography.heading(size: 16)),
                            const SizedBox(height: 6),
                            Text('Best Season: ${dest.bestSeason}',
                                style: AppTypography.body(
                                    size: 13, color: AppColors.cyan)),
                            const SizedBox(height: 8),
                            ...dest.travelTips.map(
                              (tip) => Padding(
                                padding: const EdgeInsets.only(bottom: 6),
                                child: Text('• $tip',
                                    style: AppTypography.body(size: 13)),
                              ),
                            ),
                          ],
                        ),
                      )
                    else
                      ..._attractions.map(
                        (a) => Padding(
                          padding: const EdgeInsets.only(bottom: 12),
                          child: GlassCard(
                            onTap: () => context
                                .push('/guide/attraction/${a.id}', extra: a),
                            child: Row(
                              children: [
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(12),
                                  child: AuroraAssetImage(
                                    webOrAssetPath: a.imagePath,
                                    width: 84,
                                    height: 84,
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(a.name,
                                          style:
                                              AppTypography.heading(size: 15)),
                                      const SizedBox(height: 2),
                                      Text(a.category,
                                          style: const TextStyle(
                                              color: AppColors.cyan,
                                              fontSize: 11,
                                              fontWeight: FontWeight.w600)),
                                      const SizedBox(height: 4),
                                      Text(
                                        '${a.openingHoursNote} • ${a.entryFeeNote}',
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                        style: AppTypography.body(
                                            size: 12,
                                            color: AppColors.textMuted),
                                      ),
                                    ],
                                  ),
                                ),
                                const Icon(Icons.chevron_right,
                                    color: AppColors.textMuted),
                              ],
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
    );
  }
}
