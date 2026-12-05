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
      title: 'Discover India Effortlessly',
      subtitle:
          'Explore curated destinations, tourist spots, and authentic cultural highlights across India.',
      assetPath: 'assets/images/onboarding/discover.jpg',
    ),
    _OnboardingSlide(
      title: 'Compare All Transport Options',
      subtitle:
          'One search compares Trains, Buses, Flights, Metro, Taxis, Cars, and Bike options with transparent INR estimates.',
      assetPath: 'assets/images/onboarding/compare.jpg',
    ),
    _OnboardingSlide(
      title: 'Plan Smart With BON VOYAGE AI',
      subtitle:
          'Optimize your trip budget, build day-by-day itineraries, and route multi-modal transfers seamlessly.',
      assetPath: 'assets/images/onboarding/plan.svg',
    ),
  ];

  Future<void> _finish({String targetRoute = '/login'}) async {
    await ref.read(localStorageProvider).setOnboardingCompleted(true);
    if (!mounted) return;
    context.go(targetRoute);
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
        decoration: const BoxDecoration(gradient: AppGradients.hero),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(20),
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
                        style: TextStyle(color: AppColors.textSecondary),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Expanded(
                  child: PageView.builder(
                    controller: _controller,
                    itemCount: _slides.length,
                    onPageChanged: (i) => setState(() => _page = i),
                    itemBuilder: (_, idx) {
                      final slide = _slides[idx];
                      return Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(24),
                            child: Container(
                              height: 280,
                              width: double.infinity,
                              decoration: BoxDecoration(
                                color: AppColors.bgCard,
                                border: Border.all(
                                    color: AppColors.borderActive
                                        .withValues(alpha: 0.45)),
                                borderRadius: BorderRadius.circular(24),
                              ),
                              child: AuroraAssetImage(
                                webOrAssetPath: slide.assetPath,
                                fit: BoxFit.cover,
                              ),
                            ),
                          ),
                          const SizedBox(height: 28),
                          Text(
                            slide.title,
                            textAlign: TextAlign.center,
                            style: AppTypography.heading(size: 24),
                          ),
                          const SizedBox(height: 12),
                          Text(
                            slide.subtitle,
                            textAlign: TextAlign.center,
                            style: AppTypography.body(
                              size: 14,
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ],
                      );
                    },
                  ),
                ),
                Row(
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
                const SizedBox(height: 20),
                if (_page < _slides.length - 1)
                  AuroraButton(
                    label: 'Next',
                    icon: Icons.arrow_forward,
                    onPressed: () {
                      _controller.nextPage(
                        duration: const Duration(milliseconds: 280),
                        curve: Curves.easeOut,
                      );
                    },
                  )
                else ...[
                  AuroraButton(
                    label: 'Get Started — Sign In',
                    icon: Icons.rocket_launch_outlined,
                    onPressed: () => _finish(targetRoute: '/login'),
                  ),
                  const SizedBox(height: 10),
                  SecondaryButton(
                    label: 'Continue as Guest',
                    expanded: true,
                    onPressed: () => _finish(targetRoute: '/home'),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
