import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/storage/local_storage.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_gradients.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/services/auth_provider.dart';
import '../../shared/widgets/aurora_assets.dart';

class SplashScreen extends ConsumerStatefulWidget {
  const SplashScreen({super.key});

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen> {
  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    await Future.delayed(const Duration(milliseconds: 1100));
    if (!mounted) return;
    final storage = ref.read(localStorageProvider);
    final onboarded = await storage.isOnboardingCompleted();
    final auth = ref.read(authProvider);
    if (!mounted) return;
    if (!onboarded) {
      context.go('/onboarding');
    } else if (auth.isAuthenticated) {
      context.go('/home');
    } else {
      context.go('/home');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bgMain,
      body: Container(
        decoration: const BoxDecoration(gradient: AppGradients.hero),
        width: double.infinity,
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Spacer(),
            const BonVoyageLogo(height: 110),
            const SizedBox(height: 18),
            Text(
              'One Journey. Every Possibility.',
              style: AppTypography.body(
                size: 15,
                weight: FontWeight.w500,
                color: AppColors.cyan,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              'All Transport. All Prices. One AI.',
              style: AppTypography.body(size: 13, color: AppColors.textMuted),
              textAlign: TextAlign.center,
            ),
            const Spacer(),
            const SizedBox(
              width: 28,
              height: 28,
              child: CircularProgressIndicator(
                strokeWidth: 2.5,
                color: AppColors.cyan,
              ),
            ),
            const SizedBox(height: 36),
          ],
        ),
      ),
    );
  }
}
