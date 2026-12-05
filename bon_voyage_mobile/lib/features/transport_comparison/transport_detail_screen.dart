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

class TransportDetailScreen extends ConsumerWidget {
  final RankedJourneyModel ranked;

  const TransportDetailScreen({super.key, required this.ranked});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final o = ranked.option;

    return AuroraScaffold(
      appBar: AuroraAppBar(title: '${o.modeLabel} Details'),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          GlassCard(
            highlighted: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    DataStatusBadge(status: o.dataStatus),
                    Text(o.highlightTag,
                        style: const TextStyle(
                            color: AppColors.cyan,
                            fontWeight: FontWeight.w700,
                            fontSize: 12)),
                  ],
                ),
                const SizedBox(height: 12),
                Text(o.serviceName, style: AppTypography.heading(size: 22)),
                const SizedBox(height: 4),
                Text(
                  '${o.originName} → ${o.destinationName} • ${o.providerName}',
                  style: AppTypography.body(
                      size: 13, color: AppColors.textSecondary),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: _MetricTile(
                        label: 'Estimated Fare',
                        value:
                            '${FormatUtils.inr(o.priceMinInr)} - ${FormatUtils.inr(o.priceMaxInr)}',
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _MetricTile(
                        label: 'Duration',
                        value: FormatUtils.duration(o.durationMins),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: _MetricTile(
                          label: 'Departure / Arrival',
                          value: '${o.departureTime} → ${o.arrivalTime}'),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _MetricTile(
                          label: 'Transfers',
                          value: o.transfersCount == 0
                              ? 'Direct'
                              : '${o.transfersCount} transfer(s)'),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          GlassCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('AI Ranking Insight',
                    style: AppTypography.heading(size: 16)),
                const SizedBox(height: 6),
                Text(
                  ranked.explanation.isEmpty
                      ? 'Evaluated across estimated cost, duration, and transfer convenience.'
                      : ranked.explanation,
                  style: AppTypography.body(size: 13),
                ),
                const SizedBox(height: 8),
                Text('Source: ${o.sourceName}',
                    style: AppTypography.body(
                        size: 12, color: AppColors.textMuted)),
              ],
            ),
          ),
          const SizedBox(height: 16),
          AuroraButton(
            label: 'Continue to ${o.bookingProvider}',
            icon: Icons.open_in_new,
            onPressed: () => context.push('/booking-summary', extra: o),
          ),
          const SizedBox(height: 10),
          SecondaryButton(
            label: 'Save to My Trips',
            icon: Icons.bookmark_add_outlined,
            expanded: true,
            onPressed: () async {
              try {
                await ref.read(travelRepositoryProvider).createTrip({
                  'title': '${o.originName} to ${o.destinationName} (${o.modeLabel})',
                  'origin_slug': o.originSlug,
                  'destination_slug': o.destinationSlug,
                  'departure_date': DateTime.now()
                      .add(const Duration(days: 2))
                      .toIso8601String()
                      .split('T')
                      .first,
                  'passengers': 1,
                  'estimated_total_inr': o.priceMinInr,
                  'selected_mode': o.modeCode,
                  'notes': 'Saved from Transport Detail (${o.serviceName})',
                });
                if (!context.mounted) return;
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Trip saved to My Trips.')),
                );
              } catch (e) {
                if (!context.mounted) return;
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Sign in required to save trips: $e')),
                );
              }
            },
          ),
        ],
      ),
    );
  }
}

class _MetricTile extends StatelessWidget {
  final String label;
  final String value;
  const _MetricTile({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.bgInput,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.borderDefault),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label,
              style: AppTypography.body(size: 11, color: AppColors.textMuted)),
          const SizedBox(height: 3),
          Text(value,
              style: AppTypography.body(
                  size: 13,
                  weight: FontWeight.w700,
                  color: AppColors.textPrimary)),
        ],
      ),
    );
  }
}
