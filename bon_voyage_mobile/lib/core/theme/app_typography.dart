import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'app_colors.dart';

class AppTypography {
  AppTypography._();

  static TextStyle heading({
    double size = 24,
    FontWeight weight = FontWeight.w700,
    Color color = AppColors.textPrimary,
    double? height,
  }) {
    return GoogleFonts.manrope(
      fontSize: size,
      fontWeight: weight,
      color: color,
      height: height ?? 1.2,
    );
  }

  static TextStyle body({
    double size = 14,
    FontWeight weight = FontWeight.w400,
    Color color = AppColors.textSecondary,
    double? height,
  }) {
    return GoogleFonts.inter(
      fontSize: size,
      fontWeight: weight,
      color: color,
      height: height ?? 1.45,
    );
  }

  static TextStyle price({
    double size = 24,
    Color color = AppColors.cyan,
  }) {
    return GoogleFonts.inter(
      fontSize: size,
      fontWeight: FontWeight.w700,
      color: color,
      fontFeatures: const [FontFeature.tabularFigures()],
    );
  }

  static TextTheme buildTextTheme() {
    final base = GoogleFonts.interTextTheme();
    return base.copyWith(
      displaySmall: heading(size: 32, weight: FontWeight.w800),
      headlineMedium: heading(size: 26, weight: FontWeight.w700),
      titleLarge: heading(size: 20, weight: FontWeight.w600),
      titleMedium: heading(size: 17, weight: FontWeight.w600),
      bodyLarge: body(size: 16, color: AppColors.textPrimary),
      bodyMedium: body(size: 14, color: AppColors.textSecondary),
      bodySmall: body(size: 12, color: AppColors.textMuted),
      labelLarge: body(
        size: 14,
        weight: FontWeight.w600,
        color: AppColors.textPrimary,
      ),
    );
  }
}
