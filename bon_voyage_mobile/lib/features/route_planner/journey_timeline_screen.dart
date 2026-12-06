import 'package:flutter/material.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_surfaces.dart';

class JourneyTimelineScreen extends StatelessWidget {
  final RouteOptionModel route;

  const JourneyTimelineScreen({super.key, required this.route});

  IconData _modeIcon(String mode) {
    switch (mode.toLowerCase()) {
      case 'train':
        return Icons.train_outlined;
      case 'bus':
        return Icons.directions_bus_outlined;
      case 'metro':
        return Icons.subway_outlined;
      case 'walk':
        return Icons.directions_walk_rounded;
      case 'taxi':
      case 'auto':
      case 'car':
        return Icons.local_taxi_outlined;
      default:
        return Icons.route;
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Journey Timeline'),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          GlassCard(
            highlighted: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(route.title, style: AppTypography.heading(size: 18)),
                const SizedBox(height: 6),
                Text(
                  '${FormatUtils.duration(route.totalDurationMins)} total • ${route.transfersCount} transfer(s) • ${FormatUtils.inr(route.estimatedTotalCostInr)}',
                  style: const TextStyle(
                      color: AppColors.cyan, fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          ...List.generate(route.segments.length, (idx) {
            final seg = route.segments[idx];
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Column(
                    children: [
                      CircleAvatar(
                        radius: 18,
                        backgroundColor: AppColors.electricBlue,
                        child: Icon(_modeIcon(seg.modeCode),
                            size: 18, color: AppColors.textPrimary),
                      ),
                      if (idx < route.segments.length - 1)
                        Container(
                          width: 2,
                          height: 46,
                          color: AppColors.borderActive,
                        ),
                    ],
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: GlassCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(seg.modeCode.toUpperCase(),
                                  style: const TextStyle(
                                      color: AppColors.cyan,
                                      fontWeight: FontWeight.w700,
                                      fontSize: 12)),
                              Text(FormatUtils.inr(seg.estimatedCostInr),
                                  style: AppTypography.heading(size: 14)),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text('${seg.fromLabel} → ${seg.toLabel}',
                              style: AppTypography.heading(size: 15)),
                          const SizedBox(height: 4),
                          Text(
                            '${FormatUtils.duration(seg.durationMins)} • ${seg.distanceKm} km${seg.transferWaitMins > 0 ? ' • Transfer wait ${seg.transferWaitMins}m' : ''}',
                            style: AppTypography.body(
                                size: 12, color: AppColors.textMuted),
                          ),
                          if (seg.notes.isNotEmpty) ...[
                            const SizedBox(height: 6),
                            Text(seg.notes, style: AppTypography.body(size: 12)),
                          ],
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }
}
