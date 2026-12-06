import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class BookingSummaryScreen extends ConsumerStatefulWidget {
  final JourneyOptionModel option;
  const BookingSummaryScreen({super.key, required this.option});

  @override
  ConsumerState<BookingSummaryScreen> createState() =>
      _BookingSummaryScreenState();
}

class _BookingSummaryScreenState extends ConsumerState<BookingSummaryScreen> {
  bool _preparing = false;
  BookingRedirectBundle? _handoff;

  Future<void> _continueToProvider() async {
    setState(() => _preparing = true);
    String url = widget.option.bookingUrl;
    String notice =
        'You will be redirected to ${widget.option.bookingProvider} to complete your booking outside BON VOYAGE.';
    try {
      final res =
          await ref.read(travelRepositoryProvider).prepareBookingRedirect(
                providerCode: widget.option.providerCode.isNotEmpty
                    ? widget.option.providerCode
                    : 'irctc',
                journeySummary:
                    '${widget.option.modeLabel}: ${widget.option.originName} → ${widget.option.destinationName}',
                estimatedPriceInr: widget.option.priceMinInr,
                targetUrl: widget.option.bookingUrl,
              );
      setState(() {
        _handoff = res;
        _preparing = false;
      });
      url = res.redirectUrl;
      notice = res.notice;
    } catch (_) {
      setState(() => _preparing = false);
    }

    if (!mounted) return;
    final confirmed = await showConfirmationDialog(
      context,
      title: 'Leaving BON VOYAGE',
      message: notice,
      confirmLabel: 'Open Partner Site',
    );
    if (!confirmed) return;

    final uri = Uri.tryParse(url);
    if (uri != null && uri.scheme == 'https') {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    final o = widget.option;
    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Booking Redirect'),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          GlassCard(
            highlighted: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const DataStatusBadge(status: 'DEMONSTRATION'),
                const SizedBox(height: 10),
                Text('Selected Journey',
                    style: AppTypography.body(size: 12, color: AppColors.textMuted)),
                const SizedBox(height: 2),
                Text(
                  '${o.modeLabel} • ${o.originName} → ${o.destinationName}',
                  style: AppTypography.heading(size: 20),
                ),
                const SizedBox(height: 14),
                _Row('Estimated Price',
                    '${FormatUtils.inr(o.priceMinInr)} - ${FormatUtils.inr(o.priceMaxInr)}'),
                _Row('Estimated Duration', FormatUtils.duration(o.durationMins)),
                _Row('External Provider', '${o.bookingProvider} (External)'),
                if (_handoff != null)
                  _Row('Handoff Ref', _handoff!.referenceId),
              ],
            ),
          ),
          const SizedBox(height: 14),
          GlassCard(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.info_outline, color: AppColors.cyan, size: 20),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'This is a booking redirect, not a ticket purchase within BON VOYAGE. Live fares and seat availability are confirmed on ${o.bookingProvider}.',
                    style: AppTypography.body(size: 12),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          AuroraButton(
            label: 'Continue to ${o.bookingProvider}',
            icon: Icons.open_in_new,
            loading: _preparing,
            onPressed: _continueToProvider,
          ),
        ],
      ),
    );
  }
}

class _Row extends StatelessWidget {
  final String k;
  final String v;
  const _Row(this.k, this.v);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(k, style: AppTypography.body(size: 13, color: AppColors.textMuted)),
          Flexible(
            child: Text(
              v,
              textAlign: TextAlign.right,
              style: AppTypography.body(
                size: 13,
                weight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
