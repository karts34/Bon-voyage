import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';

class AttractionDetailScreen extends ConsumerWidget {
  final AttractionModel attraction;

  const AttractionDetailScreen({super.key, required this.attraction});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return AuroraScaffold(
      appBar: AuroraAppBar(title: attraction.name),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: AuroraAssetImage(
              webOrAssetPath: attraction.imagePath,
              height: 210,
              width: double.infinity,
            ),
          ),
          const SizedBox(height: 14),
          GlassCard(
            highlighted: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                DataStatusBadge(status: attraction.dataStatus),
                const SizedBox(height: 8),
                Text(attraction.name, style: AppTypography.heading(size: 22)),
                const SizedBox(height: 6),
                Text(attraction.description,
                    style: AppTypography.body(size: 13)),
                const Divider(height: 24, color: AppColors.borderDefault),
                _DetailLine('Opening Hours', attraction.openingHoursNote),
                _DetailLine(
                    'Entry Fee',
                    attraction.entryFeeInr != null
                        ? '${FormatUtils.inr(attraction.entryFeeInr!)} (${attraction.entryFeeNote})'
                        : attraction.entryFeeNote),
                _DetailLine('Suggested Duration',
                    FormatUtils.duration(attraction.suggestedDurationMins)),
                _DetailLine('Distance From Center',
                    '${attraction.distanceFromCenterKm} km'),
                _DetailLine('Nearby Transport', attraction.nearbyTransport),
                _DetailLine('Accessibility', attraction.accessibilityNote),
              ],
            ),
          ),
          const SizedBox(height: 14),
          AuroraButton(
            label: 'Add to Itinerary Notes',
            icon: Icons.add_task,
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                    content: Text('${attraction.name} queued for itinerary.')),
              );
            },
          ),
        ],
      ),
    );
  }
}

class _DetailLine extends StatelessWidget {
  final String label;
  final String value;
  const _DetailLine(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final largeText = MediaQuery.textScalerOf(context).scale(1) > 1.25;
        final compact = constraints.maxWidth < 420 || largeText;
        final labelText = Text(
          label,
          style: AppTypography.body(size: 12, color: AppColors.textMuted),
        );
        final valueText = Text(
          value,
          style: AppTypography.body(size: 13, color: AppColors.textPrimary),
        );

        return Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: compact
              ? Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [labelText, const SizedBox(height: 2), valueText],
                )
              : Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SizedBox(width: 130, child: labelText),
                    const SizedBox(width: 8),
                    Expanded(child: valueText),
                  ],
                ),
        );
      },
    );
  }
}
