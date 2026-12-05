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

class TripDetailScreen extends ConsumerWidget {
  final SavedTripModel trip;
  const TripDetailScreen({super.key, required this.trip});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return AuroraScaffold(
      appBar: AuroraAppBar(title: trip.title),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          GlassCard(
            highlighted: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${trip.originSlug.toUpperCase()} → ${trip.destinationSlug.toUpperCase()}',
                  style: AppTypography.heading(size: 20),
                ),
                const SizedBox(height: 8),
                Text('Date: ${trip.departureDate}',
                    style: AppTypography.body(size: 13)),
                Text('Mode: ${trip.selectedMode.toUpperCase()}',
                    style: AppTypography.body(size: 13)),
                Text('Passengers: ${trip.passengers}',
                    style: AppTypography.body(size: 13)),
                const SizedBox(height: 8),
                Text(
                  'Estimated Total: ${FormatUtils.inr(trip.estimatedTotalInr)}',
                  style: AppTypography.price(size: 20, color: AppColors.cyan),
                ),
                if (trip.notes.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Text('Notes: ${trip.notes}',
                      style: AppTypography.body(
                          size: 12, color: AppColors.textMuted)),
                ],
              ],
            ),
          ),
          const SizedBox(height: 16),
          AuroraButton(
            label: 'Mark Completed',
            icon: Icons.check_circle_outline,
            onPressed: () async {
              await ref
                  .read(travelRepositoryProvider)
                  .updateTrip(trip.id, {'status': 'completed'});
              if (!context.mounted) return;
              context.pop();
            },
          ),
          const SizedBox(height: 10),
          SecondaryButton(
            label: 'Delete Trip',
            icon: Icons.delete_outline,
            expanded: true,
            onPressed: () async {
              final ok = await showConfirmationDialog(
                context,
                title: 'Delete Saved Trip?',
                message: 'This removes ${trip.title} from your saved trips.',
                confirmLabel: 'Delete',
              );
              if (!ok) return;
              await ref.read(travelRepositoryProvider).deleteTrip(trip.id);
              if (!context.mounted) return;
              context.pop();
            },
          ),
        ],
      ),
    );
  }
}
