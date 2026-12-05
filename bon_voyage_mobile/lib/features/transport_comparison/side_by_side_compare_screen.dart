import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';

class SideBySideCompareScreen extends StatelessWidget {
  final List<RankedJourneyModel> options;

  const SideBySideCompareScreen({super.key, required this.options});

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Side-by-Side Comparison'),
      body: options.isEmpty
          ? const Center(
              child: EmptyState(
                title: 'No Options Selected',
                description:
                    'Select 2 to 3 transport options in the Compare screen to compare attributes side by side.',
              ),
            )
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                const DataStatusBadge(status: 'DEMONSTRATION'),
                const SizedBox(height: 12),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: options.map((r) {
                      final o = r.option;
                      return Container(
                        width: 215,
                        margin: const EdgeInsets.only(right: 12),
                        child: GlassCard(
                          highlighted: true,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(o.modeLabel,
                                  style: AppTypography.heading(size: 18)),
                              Text(o.serviceName,
                                  style: AppTypography.body(
                                      size: 12, color: AppColors.cyan)),
                              const Divider(
                                  height: 22, color: AppColors.borderDefault),
                              _AttrRow('Estimated Fare',
                                  '${FormatUtils.inr(o.priceMinInr)} - ${FormatUtils.inr(o.priceMaxInr)}'),
                              _AttrRow('Duration',
                                  FormatUtils.duration(o.durationMins)),
                              _AttrRow(
                                  'Transfers',
                                  o.transfersCount == 0
                                      ? 'Direct'
                                      : '${o.transfersCount}'),
                              _AttrRow('Distance', '${o.distanceKm} km'),
                              _AttrRow('Departure', o.departureTime),
                              _AttrRow('Arrival', o.arrivalTime),
                              _AttrRow('Comfort / Score',
                                  '${r.totalScore.toStringAsFixed(1)} / 100'),
                              _AttrRow('Source', o.dataStatus),
                              const SizedBox(height: 12),
                              AuroraButton(
                                label: 'Book Handoff',
                                onPressed: () => context.push(
                                  '/booking-summary',
                                  extra: o,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
            ),
    );
  }
}

class _AttrRow extends StatelessWidget {
  final String label;
  final String value;
  const _AttrRow(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label,
              style: AppTypography.body(size: 11, color: AppColors.textMuted)),
          Text(value,
              style: AppTypography.body(
                  size: 13,
                  weight: FontWeight.w600,
                  color: AppColors.textPrimary)),
        ],
      ),
    );
  }
}
