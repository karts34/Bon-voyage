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

class CompareScreen extends ConsumerStatefulWidget {
  final String origin;
  final String destination;
  final String initialMode;
  final int passengers;
  final int? maxPrice;

  const CompareScreen({
    super.key,
    this.origin = 'salem',
    this.destination = 'chennai',
    this.initialMode = 'all',
    this.passengers = 1,
    this.maxPrice,
  });

  @override
  ConsumerState<CompareScreen> createState() => _CompareScreenState();
}

class _CompareScreenState extends ConsumerState<CompareScreen> {
  late String _mode;
  String _sortBy = 'best_overall';
  late int? _maxPrice;
  bool _nonStopOnly = false;
  bool _loading = true;
  String? _error;
  JourneyComparisonBundle? _bundle;
  final Set<String> _compareIds = {};

  static const _tabs = [
    ('all', 'All'),
    ('train', 'Train'),
    ('bus', 'Bus'),
    ('car', 'Car / Taxi'),
    ('flight', 'Flight'),
    ('metro', 'Metro'),
  ];

  static const _sorts = [
    ('cheapest', 'Cheapest'),
    ('fastest', 'Fastest'),
    ('best_overall', 'Best Match'),
    ('fewest_transfers', 'Fewest Transfers'),
  ];

  @override
  void initState() {
    super.initState();
    _mode = widget.initialMode;
    _maxPrice = widget.maxPrice;
    _fetch();
  }

  Future<void> _fetch() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await ref.read(travelRepositoryProvider).compareJourneys(
            origin: widget.origin,
            destination: widget.destination,
            mode: _mode,
            sortBy: _sortBy,
            passengers: widget.passengers,
            maxPriceInr: _maxPrice,
          );
      if (!mounted) return;
      setState(() {
        _bundle = res;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Could not load transport comparison from API: $e';
      });
    }
  }

  String _imageForMode(String mode) {
    switch (mode.toLowerCase()) {
      case 'bus':
        return 'assets/images/transport/bus.jpg';
      case 'flight':
        return 'assets/images/transport/flight.jpg';
      case 'car':
      case 'taxi':
        return 'assets/images/transport/car.svg';
      case 'metro':
        return 'assets/images/transport/metro.svg';
      case 'bike':
        return 'assets/images/transport/bike.svg';
      default:
        return 'assets/images/transport/train.jpg';
    }
  }

  void _openFilterSheet() {
    double cap = (_maxPrice ?? 5000).toDouble();
    bool nonStop = _nonStopOnly;
    AuroraBottomSheet.show(
      context,
      title: 'Filter Comparison',
      child: StatefulBuilder(
        builder: (ctx, setModalState) => Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Max Estimated Fare: ${FormatUtils.inr(cap.round())}',
                style: AppTypography.body(size: 14)),
            Slider(
              value: cap,
              min: 300,
              max: 12000,
              divisions: 23,
              activeColor: AppColors.cyan,
              onChanged: (v) => setModalState(() => cap = v),
            ),
            SwitchListTile(
              title: const Text('Direct / Non-stop only'),
              value: nonStop,
              onChanged: (v) => setModalState(() => nonStop = v),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: SecondaryButton(
                    label: 'Reset',
                    expanded: true,
                    onPressed: () {
                      Navigator.pop(ctx);
                      setState(() {
                        _maxPrice = null;
                        _nonStopOnly = false;
                      });
                      _fetch();
                    },
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: AuroraButton(
                    label: 'Apply Filters',
                    onPressed: () {
                      Navigator.pop(ctx);
                      setState(() {
                        _maxPrice = cap.round();
                        _nonStopOnly = nonStop;
                      });
                      _fetch();
                    },
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final results = (_bundle?.results ?? []).where((r) {
      if (_nonStopOnly && r.option.transfersCount > 0) return false;
      return true;
    }).toList();

    return AuroraScaffold(
      appBar: AuroraAppBar(
        title:
            '${_cap(widget.origin)} → ${_cap(widget.destination)}',
        actions: [
          IconButton(
            onPressed: _openFilterSheet,
            icon: const Icon(Icons.tune_rounded, color: AppColors.cyan),
            tooltip: 'Filters',
          ),
          IconButton(
            onPressed: () => context.push(
                '/search?origin=${widget.origin}&destination=${widget.destination}'),
            icon: const Icon(Icons.edit_outlined, color: AppColors.textPrimary),
            tooltip: 'Modify search',
          ),
        ],
      ),
      body: Column(
        children: [
          // Transport mode chips + sort bar
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 6),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const DataStatusBadge(status: 'DEMONSTRATION'),
                const SizedBox(height: 8),
                SizedBox(
                  height: 38,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: _tabs.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 8),
                    itemBuilder: (_, idx) {
                      final (code, label) = _tabs[idx];
                      final active = _mode == code;
                      return ChoiceChip(
                        selected: active,
                        label: Text(label),
                        selectedColor: AppColors.electricBlue,
                        backgroundColor: AppColors.bgCard,
                        onSelected: (_) {
                          setState(() => _mode = code);
                          _fetch();
                        },
                      );
                    },
                  ),
                ),
                const SizedBox(height: 8),
                SizedBox(
                  height: 36,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: _sorts.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 8),
                    itemBuilder: (_, idx) {
                      final (code, label) = _sorts[idx];
                      final active = _sortBy == code;
                      return ChoiceChip(
                        selected: active,
                        label: Text(label, style: const TextStyle(fontSize: 12)),
                        selectedColor: AppColors.auroraViolet,
                        backgroundColor: AppColors.bgSecondary,
                        onSelected: (_) {
                          setState(() => _sortBy = code);
                          _fetch();
                        },
                      );
                    },
                  ),
                ),
              ],
            ),
          ),

          Expanded(
            child: _loading
                ? const Padding(
                    padding: EdgeInsets.all(16),
                    child: LoadingSkeleton(count: 4),
                  )
                : _error != null
                    ? Padding(
                        padding: const EdgeInsets.all(16),
                        child: ErrorState(message: _error!, onRetry: _fetch),
                      )
                    : RefreshIndicator(
                        onRefresh: _fetch,
                        child: ListView(
                          padding: const EdgeInsets.fromLTRB(16, 8, 16, 120),
                          children: [
                            if (_bundle != null) ...[
                              GlassCard(
                                highlighted: true,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        const Icon(Icons.auto_awesome,
                                            color: AppColors.cyan, size: 18),
                                        const SizedBox(width: 8),
                                        Text('BON VOYAGE AI Recommendation',
                                            style:
                                                AppTypography.heading(size: 15)),
                                      ],
                                    ),
                                    const SizedBox(height: 6),
                                    Text(_bundle!.aiSummaryText,
                                        style: AppTypography.body(size: 13)),
                                  ],
                                ),
                              ),
                              const SizedBox(height: 12),
                            ],
                            if (results.isEmpty)
                              EmptyState(
                                title: 'No Matching Options',
                                description:
                                    'Try raising your maximum price filter or switching back to All transport modes.',
                                actionLabel: 'Reset Filters',
                                onAction: () {
                                  setState(() {
                                    _mode = 'all';
                                    _maxPrice = null;
                                    _nonStopOnly = false;
                                  });
                                  _fetch();
                                },
                              )
                            else
                              ...results.map((r) {
                                final o = r.option;
                                final selectedForSide =
                                    _compareIds.contains(o.id);
                                return Padding(
                                  padding: const EdgeInsets.only(bottom: 12),
                                  child: GlassCard(
                                    highlighted: r.badges.isNotEmpty,
                                    onTap: () =>
                                        context.push('/compare/detail', extra: r),
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            ClipRRect(
                                              borderRadius:
                                                  BorderRadius.circular(12),
                                              child: AuroraAssetImage(
                                                webOrAssetPath:
                                                    _imageForMode(o.modeCode),
                                                width: 86,
                                                height: 64,
                                              ),
                                            ),
                                            const SizedBox(width: 12),
                                            Expanded(
                                              child: Column(
                                                crossAxisAlignment:
                                                    CrossAxisAlignment.start,
                                                children: [
                                                  Row(
                                                    children: [
                                                      Expanded(
                                                        child: Text(
                                                          o.modeLabel,
                                                          style: AppTypography
                                                              .heading(
                                                                  size: 16),
                                                        ),
                                                      ),
                                                      Text(
                                                        '${FormatUtils.inr(o.priceMinInr)} - ${FormatUtils.inr(o.priceMaxInr)}',
                                                        style: const TextStyle(
                                                          color: AppColors.cyan,
                                                          fontWeight:
                                                              FontWeight.w700,
                                                          fontSize: 14,
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                  const SizedBox(height: 2),
                                                  Text(
                                                    '${o.serviceName} • ${o.providerName}',
                                                    style: AppTypography.body(
                                                      size: 12,
                                                      color: AppColors.textMuted,
                                                    ),
                                                  ),
                                                  const SizedBox(height: 6),
                                                  Row(
                                                    children: [
                                                      const Icon(
                                                          Icons.schedule,
                                                          size: 14,
                                                          color:
                                                              AppColors.cyan),
                                                      const SizedBox(width: 4),
                                                      Text(
                                                        FormatUtils.duration(
                                                            o.durationMins),
                                                        style:
                                                            AppTypography.body(
                                                                size: 12),
                                                      ),
                                                      const SizedBox(width: 12),
                                                      Text(
                                                        o.transfersCount == 0
                                                            ? 'Direct'
                                                            : '${o.transfersCount} transfer',
                                                        style: AppTypography.body(
                                                          size: 12,
                                                          color: AppColors
                                                              .textSecondary,
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                ],
                                              ),
                                            ),
                                          ],
                                        ),
                                        if (r.badges.isNotEmpty) ...[
                                          const SizedBox(height: 10),
                                          Wrap(
                                            spacing: 6,
                                            runSpacing: 4,
                                            children: r.badges
                                                .map((b) => Container(
                                                      padding: const EdgeInsets
                                                          .symmetric(
                                                          horizontal: 8,
                                                          vertical: 3),
                                                      decoration: BoxDecoration(
                                                        color: AppColors.success
                                                            .withValues(
                                                                alpha: 0.14),
                                                        borderRadius:
                                                            BorderRadius
                                                                .circular(8),
                                                      ),
                                                      child: Text(
                                                        b,
                                                        style: const TextStyle(
                                                          color:
                                                              AppColors.success,
                                                          fontSize: 11,
                                                          fontWeight:
                                                              FontWeight.w600,
                                                        ),
                                                      ),
                                                    ))
                                                .toList(),
                                          ),
                                        ],
                                        const SizedBox(height: 10),
                                        Row(
                                          children: [
                                            Checkbox(
                                              value: selectedForSide,
                                              activeColor: AppColors.cyan,
                                              onChanged: (checked) {
                                                setState(() {
                                                  if (checked == true &&
                                                      _compareIds.length < 3) {
                                                    _compareIds.add(o.id);
                                                  } else {
                                                    _compareIds.remove(o.id);
                                                  }
                                                });
                                              },
                                            ),
                                            Text('Compare',
                                                style: AppTypography.body(
                                                    size: 12)),
                                            const Spacer(),
                                            SecondaryButton(
                                              label: 'View Details',
                                              onPressed: () => context.push(
                                                '/compare/detail',
                                                extra: r,
                                              ),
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
                      ),
          ),
        ],
      ),
      floatingActionButton: _compareIds.length >= 2
          ? Padding(
              padding: const EdgeInsets.only(bottom: 84),
              child: FloatingActionButton.extended(
                backgroundColor: AppColors.electricBlue,
                onPressed: () {
                  final picked = (_bundle?.results ?? [])
                      .where((r) => _compareIds.contains(r.option.id))
                      .toList();
                  context.push('/compare/matrix', extra: picked);
                },
                icon: const Icon(Icons.table_chart_outlined),
                label: Text('Compare (${_compareIds.length})'),
              ),
            )
          : null,
    );
  }

  String _cap(String s) =>
      s.isEmpty ? s : '${s[0].toUpperCase()}${s.substring(1)}';
}
