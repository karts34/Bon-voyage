import 'package:flutter/material.dart';
import 'app_colors.dart';
import 'app_gradients.dart';
import 'app_typography.dart';

@immutable
class AuroraThemeExtension extends ThemeExtension<AuroraThemeExtension> {
  final Color cardElevated;
  final Color borderActive;
  final LinearGradient primaryButtonGradient;
  final LinearGradient heroGradient;

  const AuroraThemeExtension({
    required this.cardElevated,
    required this.borderActive,
    required this.primaryButtonGradient,
    required this.heroGradient,
  });

  @override
  AuroraThemeExtension copyWith({
    Color? cardElevated,
    Color? borderActive,
    LinearGradient? primaryButtonGradient,
    LinearGradient? heroGradient,
  }) {
    return AuroraThemeExtension(
      cardElevated: cardElevated ?? this.cardElevated,
      borderActive: borderActive ?? this.borderActive,
      primaryButtonGradient: primaryButtonGradient ?? this.primaryButtonGradient,
      heroGradient: heroGradient ?? this.heroGradient,
    );
  }

  @override
  AuroraThemeExtension lerp(
    covariant ThemeExtension<AuroraThemeExtension>? other,
    double t,
  ) {
    if (other is! AuroraThemeExtension) return this;
    return AuroraThemeExtension(
      cardElevated: Color.lerp(cardElevated, other.cardElevated, t)!,
      borderActive: Color.lerp(borderActive, other.borderActive, t)!,
      primaryButtonGradient: primaryButtonGradient,
      heroGradient: heroGradient,
    );
  }
}

class AppTheme {
  AppTheme._();

  static ThemeData get darkTheme {
    const scheme = ColorScheme.dark(
      primary: AppColors.electricBlue,
      secondary: AppColors.auroraViolet,
      tertiary: AppColors.cyan,
      surface: AppColors.bgCard,
      error: AppColors.error,
      onPrimary: AppColors.textPrimary,
      onSecondary: AppColors.textPrimary,
      onSurface: AppColors.textPrimary,
      onError: AppColors.textPrimary,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: scheme,
      scaffoldBackgroundColor: AppColors.bgMain,
      textTheme: AppTypography.buildTextTheme(),
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.bgSecondary,
        foregroundColor: AppColors.textPrimary,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        color: AppColors.bgCard,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: AppColors.borderDefault),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.bgInput,
        hintStyle: AppTypography.body(size: 14, color: AppColors.textMuted),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: AppColors.borderDefault),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: AppColors.borderDefault),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: AppColors.borderActive, width: 1.5),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: AppColors.error),
        ),
      ),
      dividerTheme: const DividerThemeData(
        color: AppColors.borderDefault,
        thickness: 1,
      ),
      extensions: const [
        AuroraThemeExtension(
          cardElevated: AppColors.bgElevated,
          borderActive: AppColors.borderActive,
          primaryButtonGradient: AppGradients.primaryButton,
          heroGradient: AppGradients.hero,
        ),
      ],
    );
  }
}
