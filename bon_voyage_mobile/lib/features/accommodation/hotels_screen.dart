import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class HotelsScreen extends ConsumerStatefulWidget {
  final String destination;
  const HotelsScreen({super.key, this.destination = 'chennai'});

  @override
  ConsumerState<HotelsScreen> createState() => _HotelsScreenState();
}

class _HotelsScreenState extends ConsumerState<HotelsScreen> {
  late String _destination;
  String? _tier;
  final int _guests = 2;
  final int _rooms = 1;
  bool _loading = true;
  String? _error;
  List<StayModel> _stays = [];

  @override
  void initState() {
    super.initState();
    _destination = widget.destination;
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final stays = await ref.read(travelRepositoryProvider).searchStays(
            destination: _destination,
            tier: _tier,
          );
      if (!mounted) return;
      setState(() {
        _stays = stays;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Could not load stays: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: AuroraAppBar(
        title: 'Hotels & Stays (${_destination.toUpperCase()})',
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 6),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const DataStatusBadge(status: 'DEMONSTRATION'),
                    const Spacer(),
                    Text('$_guests Guests • $_rooms Room',
                        style: AppTypography.body(
                            size: 12, color: AppColors.cyan)),
                  ],
                ),
                const SizedBox(height: 10),
                SizedBox(
                  height: 36,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      ChoiceChip(
                        selected: _tier == null,
                        label: const Text('All Tiers'),
                        onSelected: (_) {
                          setState(() => _tier = null);
                          _load();
                        },
                      ),
                      const SizedBox(width: 8),
                      ChoiceChip(
                        selected: _tier == 'budget',
                        label: const Text('Budget'),
                        onSelected: (_) {
                          setState(() => _tier = 'budget');
                          _load();
                        },
                      ),
                      const SizedBox(width: 8),
                      ChoiceChip(
                        selected: _tier == 'mid_range',
                        label: const Text('Mid-Range'),
                        onSelected: (_) {
                          setState(() => _tier = 'mid_range');
                          _load();
                        },
                      ),
                      const SizedBox(width: 8),
                      ChoiceChip(
                        selected: _tier == 'luxury',
                        label: const Text('Luxury'),
                        onSelected: (_) {
                          setState(() => _tier = 'luxury');
                          _load();
                        },
                      ),
                    ],
                  ),
                ),
              ],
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
                        itemCount: _stays.length,
                        itemBuilder: (_, idx) {
                          final s = _stays[idx];
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: GlassCard(
                              onTap: () =>
                                  context.push('/hotels/${s.id}', extra: s),
                              child: Row(
                                children: [
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(12),
                                    child: AuroraAssetImage(
                                      webOrAssetPath: s.imagePath,
                                      width: 88,
                                      height: 88,
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(s.name,
                                            style: AppTypography.heading(
                                                size: 16)),
                                        const SizedBox(height: 2),
                                        Text(
                                          '${s.accommodationType} • ${s.distanceToCenterKm} km from center',
                                          style: AppTypography.body(
                                              size: 12,
                                              color: AppColors.textMuted),
                                        ),
                                        const SizedBox(height: 6),
                                        Text(
                                          '${FormatUtils.inr(s.estimatedPricePerNightInr)} / night',
                                          style: const TextStyle(
                                            color: AppColors.cyan,
                                            fontWeight: FontWeight.w700,
                                            fontSize: 14,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const Icon(Icons.chevron_right,
                                      color: AppColors.textMuted),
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
