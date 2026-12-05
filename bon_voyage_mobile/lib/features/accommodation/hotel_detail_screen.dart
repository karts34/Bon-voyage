import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';

class HotelDetailScreen extends StatelessWidget {
  final StayModel stay;
  const HotelDetailScreen({super.key, required this.stay});

  Future<void> _openPartner(BuildContext context) async {
    final ok = await showConfirmationDialog(
      context,
      title: 'External Booking Redirect',
      message:
          'You will be redirected to ${stay.providerName} to check live availability for ${stay.name}. Estimated rate shown: ${FormatUtils.inr(stay.estimatedPricePerNightInr)}/night.',
      confirmLabel: 'Continue',
    );
    if (!ok) return;
    final uri = Uri.tryParse(stay.bookingRedirectUrl);
    if (uri != null) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: AuroraAppBar(title: stay.name),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: AuroraAssetImage(
              webOrAssetPath: stay.imagePath,
              height: 200,
              width: double.infinity,
            ),
          ),
          const SizedBox(height: 14),
          GlassCard(
            highlighted: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                DataStatusBadge(status: stay.dataStatus),
                const SizedBox(height: 8),
                Text(stay.name, style: AppTypography.heading(size: 22)),
                const SizedBox(height: 4),
                Text(
                  '${stay.accommodationType} • ${stay.distanceToCenterKm} km from city center',
                  style: AppTypography.body(size: 13),
                ),
                const SizedBox(height: 12),
                Text(
                  '${FormatUtils.inr(stay.estimatedPricePerNightInr)} / night (Estimated)',
                  style: AppTypography.price(size: 22, color: AppColors.cyan),
                ),
                const SizedBox(height: 8),
                Text(stay.ratingNote,
                    style: AppTypography.body(
                        size: 12, color: AppColors.textMuted)),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: stay.amenities
                      .map((a) => Chip(label: Text(a)))
                      .toList(),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          AuroraButton(
            label: 'Continue to ${stay.providerName}',
            icon: Icons.open_in_new,
            onPressed: () => _openPartner(context),
          ),
        ],
      ),
    );
  }
}
