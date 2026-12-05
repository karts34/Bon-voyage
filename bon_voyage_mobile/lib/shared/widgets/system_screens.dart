import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_typography.dart';
import 'aurora_buttons.dart';
import 'aurora_surfaces.dart';

class NotFoundScreen extends StatelessWidget {
  const NotFoundScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Page Not Found'),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Center(
          child: EmptyState(
            title: 'Destination Not Found',
            description: 'The requested BON VOYAGE mobile screen does not exist.',
            actionLabel: 'Back to Home',
            onAction: () => context.go('/home'),
          ),
        ),
      ),
    );
  }
}

class MaintenanceScreen extends StatelessWidget {
  const MaintenanceScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Center(
          child: GlassCard(
            highlighted: true,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('Scheduled Maintenance',
                    style: AppTypography.heading(size: 20)),
                const SizedBox(height: 8),
                Text(
                  'BON VOYAGE backend services are temporarily updating. Saved offline itineraries remain available.',
                  textAlign: TextAlign.center,
                  style: AppTypography.body(size: 13),
                ),
                const SizedBox(height: 16),
                AuroraButton(
                  label: 'Open Offline Itinerary',
                  expanded: false,
                  onPressed: () => context.go('/itinerary'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
