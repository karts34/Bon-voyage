import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:intl/intl.dart';
import '../../core/theme/app_colors.dart';

class BonVoyageLogo extends StatelessWidget {
  final double height;
  final bool compact;

  const BonVoyageLogo({
    super.key,
    this.height = 44,
    this.compact = false,
  });

  @override
  Widget build(BuildContext context) {
    final path = compact
        ? 'assets/branding/app_icon.png'
        : 'assets/branding/bon_voyage_logo.png';
    return Semantics(
      label: 'BON VOYAGE official logo',
      child: Image.asset(
        path,
        height: height,
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => Text(
          compact ? 'BV' : 'BON VOYAGE',
          style: const TextStyle(
            color: AppColors.textPrimary,
            fontWeight: FontWeight.w800,
            fontSize: 18,
            letterSpacing: 1.2,
          ),
        ),
      ),
    );
  }
}

/// Renders both raster (.jpg/.png) and vector (.svg) local assets cleanly.
class AuroraAssetImage extends StatelessWidget {
  final String webOrAssetPath;
  final BoxFit fit;
  final double? width;
  final double? height;

  const AuroraAssetImage({
    super.key,
    required this.webOrAssetPath,
    this.fit = BoxFit.cover,
    this.width,
    this.height,
  });

  String _resolveAssetPath(String raw) {
    final normalized = raw.trim();
    const legacyMap = {
      '/images/hotels/luxury.svg': 'assets/images/hotels/hotel-premium.webp',
      '/images/hotels/boutique.svg': 'assets/images/hotels/hotel-standard.webp',
      '/images/hotels/budget.svg': 'assets/images/hotels/hotel-budget.webp',
      '/images/hero/hero-ecosystem.jpg': 'assets/images/hero/hero-transport-mobile.webp',
    };
    if (legacyMap.containsKey(normalized)) return legacyMap[normalized]!;
    if (normalized.startsWith('assets/')) return normalized;
    if (normalized.startsWith('/images/')) {
      final upgraded = normalized
          .replaceAll('.jpg', '.webp')
          .replaceAll('.svg', '.webp');
      return 'assets$upgraded';
    }
    if (normalized.startsWith('/brand/')) {
      return 'assets/branding/bon_voyage_logo.png';
    }
    return 'assets/images/destinations/chennai.webp';
  }

  @override
  Widget build(BuildContext context) {
    final path = _resolveAssetPath(webOrAssetPath);
    if (path.endsWith('.svg')) {
      return SvgPicture.asset(
        path,
        width: width,
        height: height,
        fit: fit,
      );
    }
    return Image.asset(
      path,
      width: width,
      height: height,
      fit: fit,
      errorBuilder: (_, __, ___) => Container(
        width: width,
        height: height,
        color: AppColors.bgElevated,
        alignment: Alignment.center,
        child: const Icon(
          Icons.image_outlined,
          color: AppColors.textMuted,
        ),
      ),
    );
  }
}

class FormatUtils {
  FormatUtils._();

  static final NumberFormat _inrFmt = NumberFormat.currency(
    locale: 'en_IN',
    symbol: '₹',
    decimalDigits: 0,
  );

  static String inr(int amount) => _inrFmt.format(amount);

  static String duration(int mins) {
    final h = mins ~/ 60;
    final m = mins % 60;
    if (h == 0) return '${m}m';
    if (m == 0) return '${h}h';
    return '${h}h ${m}m';
  }
}
