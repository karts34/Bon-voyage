import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/storage/local_storage.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_gradients.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';

class _OnboardingSlide {
  final String title;
  final String subtitle;
  final String assetPath;

  const _OnboardingSlide({
    required this.title,
    required this.subtitle,
    required this.assetPath,
  });
}

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final PageController _controller = PageController();
  int _page = 0;

  static const List<_OnboardingSlide> _slides = [
    _OnboardingSlide(
      title: 'All Transport Options',
      subtitle:
          'One search compares Trains, Buses, Flights, Metro, Taxis, Cars, Auto, Ferry, and Bike options with transparent INR estimates.',
      assetPath: 'assets/images/onboarding/onboarding-transport.webp',
    ),
    _OnboardingSlide(
      title: 'Plan Smart Routes',
      subtitle:
          'Visualize direct and multimodal corridors across Train + Metro and Bus + Auto with dark interactive route maps.',
      assetPath: 'assets/images/onboarding/onboarding-routes.webp',
    ),
    _OnboardingSlide(
      title: 'AI Travel Assistant',
      subtitle:
          'Ask BON VOYAGE AI in English, Tamil, or Hindi to build trip plans and optimize every rupee of your budget.',
      assetPath: 'assets/images/onboarding/onboarding-ai.webp',
    ),
    _OnboardingSlide(
      title: 'Explore Destinations',
      subtitle:
          'Discover curated hill stations, heritage temples, beaches, hotels, and day-by-day itineraries across India.',
      assetPath: 'assets/images/onboarding/onboarding-explore.webp',
    ),
  ];

  Future<void> _finish({String targetRoute = '/login'}) async {
    await ref.read(localStorageProvider).setOnboardingCompleted(true);
    if (!mounted) return;
    context.go(targetRoute);
  }

  Widget _slideImage(_OnboardingSlide slide, {double? height}) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: Container(
        height: height,
        width: double.infinity,
        decoration: BoxDecoration(
          color: AppColors.bgCard,
          border: Border.all(
            color: AppColors.borderActive.withValues(alpha: 0.45),
          ),
          borderRadius: BorderRadius.circular(24),
        ),
        child: AuroraAssetImage(
          webOrAssetPath: slide.assetPath,
          fit: BoxFit.cover,
        ),
      ),
    );
  }

  Widget _slideImageSemantics(_OnboardingSlide slide, {double? height}) {
    return Semantics(
      image: true,
      label: 'Illustration: ${slide.title}',
      child: _slideImage(slide, height: height),
    );
  }

  Widget _slideCopy(_OnboardingSlide slide, {required bool wide}) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment:
          wide ? CrossAxisAlignment.start : CrossAxisAlignment.center,
      children: [
        Text(
          slide.title,
          textAlign: wide ? TextAlign.left : TextAlign.center,
          style: AppTypography.heading(size: wide ? 32 : 24),
        ),
        const SizedBox(height: 12),
        Text(
          slide.subtitle,
          textAlign: wide ? TextAlign.left : TextAlign.center,
          style: AppTypography.body(
            size: 14,
            color: AppColors.textSecondary,
          ),
        ),
      ],
    );
  }

  Widget _buildSlide(_OnboardingSlide slide, BoxConstraints constraints) {
    final wide = constraints.maxWidth >= 900;
    final availableHeight = constraints.maxHeight.isFinite
        ? constraints.maxHeight
        : MediaQuery.sizeOf(context).height;

    if (wide) {
      return SizedBox(
        height: availableHeight,
        child: Row(
          children: [
            Expanded(
              flex: 5,
              child: Center(
                child: ConstrainedBox(
                  constraints: BoxConstraints(
                    maxWidth: 480,
                    maxHeight: availableHeight,
                  ),
                  child: AspectRatio(
                    aspectRatio: 1.0,
                    child: _slideImageSemantics(slide),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 40),
            Expanded(
              flex: 6,
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(vertical: 20),
                child: ConstrainedBox(
                  constraints: BoxConstraints(minHeight: availableHeight - 40),
                  child: Center(
                    child: _slideCopy(slide, wide: true),
                  ),
                ),
              ),
            ),
          ],
        ),
      );
    }

    final compact = availableHeight < 370;
    final imageHeight = math.min(
      280.0,
      math.max(compact ? 112.0 : 144.0, availableHeight * 0.46),
    );

    return SingleChildScrollView(
      physics: const ClampingScrollPhysics(),
      child: ConstrainedBox(
        constraints: BoxConstraints(minHeight: availableHeight),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 12),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              _slideImageSemantics(slide, height: imageHeight),
              SizedBox(height: compact ? 16 : 24),
              _slideCopy(slide, wide: false),
            ],
          ),
        ),
      ),
    );
  }

  Widget _pageIndicator() {
    return Semantics(
      label: 'Onboarding page ${_page + 1} of ${_slides.length}',
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: List.generate(_slides.length, (i) {
          final active = i == _page;
          return AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            margin: const EdgeInsets.symmetric(horizontal: 4),
            width: active ? 26 : 8,
            height: 8,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(8),
              gradient: active ? AppGradients.primaryButton : null,
              color: active ? null : AppColors.borderDefault,
            ),
          );
        }),
      ),
    );
  }

  Widget _actions({required bool wide}) {
    if (_page < _slides.length - 1) {
      return AuroraButton(
        label: 'Next',
        icon: Icons.arrow_forward,
        onPressed: () => _controller.nextPage(
          duration: const Duration(milliseconds: 280),
          curve: Curves.easeOut,
        ),
      );
    }

    final signIn = AuroraButton(
      label: 'Get Started — Sign In',
      icon: Icons.rocket_launch_outlined,
      onPressed: () => _finish(targetRoute: '/login'),
    );
    final guest = SecondaryButton(
      label: 'Continue as Guest',
      expanded: true,
      onPressed: () => _finish(targetRoute: '/home'),
    );

    if (wide) {
      return Row(
        children: [
          Expanded(child: signIn),
          const SizedBox(width: 12),
          Expanded(child: guest),
        ],
      );
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        signIn,
        const SizedBox(height: 8),
        guest,
      ],
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bgMain,
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: const BoxDecoration(gradient: AppGradients.hero),
        child: SafeArea(
          child: LayoutBuilder(
            builder: (context, viewport) {
              final wide = viewport.maxWidth >= 900;
              final compact = viewport.maxHeight < 650;
              final horizontalPadding = wide ? 32.0 : 16.0;

              return Center(
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 1200),
                  child: Padding(
                    padding: EdgeInsets.symmetric(
                      horizontal: horizontalPadding,
                      vertical: compact ? 8 : 16,
                    ),
                    child: Column(
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const BonVoyageLogo(height: 36),
                            TextButton(
                              onPressed: () => _finish(targetRoute: '/home'),
                              child: const Text(
                                'Skip',
                                style: TextStyle(
                                  color: AppColors.textSecondary,
                                ),
                              ),
                            ),
                          ],
                        ),
                        SizedBox(height: compact ? 4 : 12),
                        Expanded(
                          child: PageView.builder(
                            controller: _controller,
                            itemCount: _slides.length,
                            onPageChanged: (i) => setState(() => _page = i),
                            itemBuilder: (context, idx) {
                              return LayoutBuilder(
                                builder: (context, pageConstraints) =>
                                    _buildSlide(
                                  _slides[idx],
                                  pageConstraints,
                                ),
                              );
                            },
                          ),
                        ),
                        _pageIndicator(),
                        SizedBox(height: compact ? 8 : 16),
                        _actions(wide: wide),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
