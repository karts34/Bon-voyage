import 'dart:ui' show ImageFilter;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/services/auth_provider.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  bool _obscure = true;

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final ok = await ref
        .read(authProvider.notifier)
        .login(_emailCtrl.text, _passCtrl.text);
    if (ok && mounted) context.go('/home');
  }

  void _fillDemoTraveler() {
    _emailCtrl.text = 'traveler@bonvoyage.in';
    _passCtrl.text = 'Traveler@BonVoyage2026!';
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final reduceMotion = MediaQuery.disableAnimationsOf(context);

    return Scaffold(
      backgroundColor: AppColors.bgMain,
      resizeToAvoidBottomInset: true,
      body: Stack(
        fit: StackFit.expand,
        children: [
          const _CinematicAuthBackground(),
          SafeArea(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final isMobile = constraints.maxWidth < 720;
                final maxPanelWidth = isMobile ? 560.0 : 560.0;
                final horizontalPadding = isMobile ? 18.0 : 28.0;
                final logoWidth = isMobile
                    ? (constraints.maxWidth * 0.72).clamp(220.0, 260.0)
                    : constraints.maxWidth < 1024
                        ? 290.0
                        : 340.0;
                return SingleChildScrollView(
                  keyboardDismissBehavior:
                      ScrollViewKeyboardDismissBehavior.onDrag,
                  padding: EdgeInsets.symmetric(
                    horizontal: horizontalPadding,
                    vertical: isMobile ? 16 : 24,
                  ),
                  child: ConstrainedBox(
                    constraints:
                        BoxConstraints(minHeight: constraints.maxHeight),
                    child: Center(
                      child: ConstrainedBox(
                        constraints: BoxConstraints(maxWidth: maxPanelWidth),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            TweenAnimationBuilder<double>(
                              tween: Tween(begin: 0, end: 1),
                              duration: reduceMotion
                                  ? Duration.zero
                                  : const Duration(milliseconds: 380),
                              curve: Curves.easeOutCubic,
                              builder: (context, value, child) => Opacity(
                                opacity: value,
                                child: Transform.translate(
                                  offset: Offset(0, (1 - value) * 12),
                                  child: child,
                                ),
                              ),
                              child: Column(
                                children: [
                                  Semantics(
                                    label: 'BON VOYAGE official Earth logo',
                                    child: Image.asset(
                                      'assets/branding/bon-voyage-official.webp',
                                      width: logoWidth,
                                      fit: BoxFit.contain,
                                      excludeFromSemantics: true,
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  Text(
                                    'Welcome Back',
                                    textAlign: TextAlign.center,
                                    style: AppTypography.heading(
                                      size: isMobile ? 30 : 38,
                                      weight: FontWeight.w800,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    'Sign in to continue your journeys.',
                                    textAlign: TextAlign.center,
                                    style: AppTypography.body(
                                      size: isMobile ? 15 : 17,
                                      color: AppColors.textSecondary,
                                    ),
                                  ),
                                  SizedBox(height: isMobile ? 20 : 28),
                                  _GlassAuthenticationCard(
                                    padding: EdgeInsets.all(isMobile ? 20 : 28),
                                    child: Form(
                                      key: _formKey,
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.stretch,
                                        children: [
                                          if (auth.error != null) ...[
                                            ErrorState(message: auth.error!),
                                            const SizedBox(height: 14),
                                          ],
                                          AuroraTextField(
                                            controller: _emailCtrl,
                                            label: 'Email',
                                            hint: 'traveler@bonvoyage.in',
                                            prefixIcon: Icons.email_outlined,
                                            keyboardType:
                                                TextInputType.emailAddress,
                                            validator: (value) {
                                              final email = value?.trim() ?? '';
                                              if (!RegExp(
                                                r'^[^\s@]+@[^\s@]+\.[^\s@]+$',
                                              ).hasMatch(email)) {
                                                return 'Enter a valid email address';
                                              }
                                              return null;
                                            },
                                          ),
                                          const SizedBox(height: 14),
                                          AuroraTextField(
                                            controller: _passCtrl,
                                            label: 'Password',
                                            hint: 'Enter your password',
                                            prefixIcon: Icons.lock_outline,
                                            obscureText: _obscure,
                                            suffixIcon: IconButton(
                                              tooltip: _obscure
                                                  ? 'Show password'
                                                  : 'Hide password',
                                              icon: Icon(
                                                _obscure
                                                    ? Icons.visibility_outlined
                                                    : Icons
                                                        .visibility_off_outlined,
                                                color: AppColors.textMuted,
                                                size: 19,
                                              ),
                                              onPressed: () => setState(
                                                () => _obscure = !_obscure,
                                              ),
                                            ),
                                            validator: (value) {
                                              if (value == null ||
                                                  value.length < 6) {
                                                return 'Password must be at least 6 characters';
                                              }
                                              return null;
                                            },
                                          ),
                                          const SizedBox(height: 4),
                                          Wrap(
                                            alignment:
                                                WrapAlignment.spaceBetween,
                                            runSpacing: 0,
                                            children: [
                                              TextButton(
                                                style: TextButton.styleFrom(
                                                  padding: const EdgeInsets
                                                      .symmetric(
                                                    horizontal: 4,
                                                  ),
                                                  minimumSize: const Size(
                                                    0,
                                                    44,
                                                  ),
                                                ),
                                                onPressed: _fillDemoTraveler,
                                                child: const Text(
                                                  'Use Demo Traveller',
                                                  maxLines: 1,
                                                  overflow:
                                                      TextOverflow.ellipsis,
                                                  style: TextStyle(
                                                    color: AppColors.cyan,
                                                    fontSize: 12,
                                                    fontWeight: FontWeight.w700,
                                                  ),
                                                ),
                                              ),
                                              TextButton(
                                                style: TextButton.styleFrom(
                                                  padding: const EdgeInsets
                                                      .symmetric(
                                                    horizontal: 4,
                                                  ),
                                                  minimumSize:
                                                      const Size(0, 44),
                                                ),
                                                onPressed: () => context
                                                    .push('/forgot-password'),
                                                child: const Text(
                                                  'Forgot Password?',
                                                  maxLines: 1,
                                                  overflow:
                                                      TextOverflow.ellipsis,
                                                  style: TextStyle(
                                                    color: AppColors.textLink,
                                                    fontSize: 12,
                                                    fontWeight: FontWeight.w700,
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ),
                                          const SizedBox(height: 8),
                                          AuroraButton(
                                            label: 'Login',
                                            loading: auth.loading,
                                            onPressed: _submit,
                                          ),
                                          const SizedBox(height: 12),
                                          SecondaryButton(
                                            label: 'Continue as Guest',
                                            expanded: true,
                                            icon: Icons.explore_outlined,
                                            onPressed: () =>
                                                context.go('/home'),
                                          ),
                                          const SizedBox(height: 18),
                                          Wrap(
                                            alignment: WrapAlignment.center,
                                            crossAxisAlignment:
                                                WrapCrossAlignment.center,
                                            children: [
                                              Text(
                                                'New to BON VOYAGE? ',
                                                style: AppTypography.body(
                                                  size: 14,
                                                  color:
                                                      AppColors.textSecondary,
                                                ),
                                              ),
                                              TextButton(
                                                style: TextButton.styleFrom(
                                                  padding: const EdgeInsets
                                                      .symmetric(
                                                    horizontal: 2,
                                                    vertical: 4,
                                                  ),
                                                  minimumSize:
                                                      const Size(0, 40),
                                                ),
                                                onPressed: () =>
                                                    context.push('/register'),
                                                child: const Text(
                                                  'Sign Up',
                                                  style: TextStyle(
                                                    color: AppColors.cyan,
                                                    fontWeight: FontWeight.w700,
                                                    fontSize: 14,
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _CinematicAuthBackground extends StatelessWidget {
  const _CinematicAuthBackground();

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        Positioned.fill(
          child: Image.asset(
            'assets/images/backgrounds/login-cinematic.webp',
            fit: BoxFit.cover,
            alignment: Alignment.center,
          ),
        ),
        const ColoredBox(
          color: Color(0x1A06102F),
        ),
      ],
    );
  }
}

class _GlassAuthenticationCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;

  const _GlassAuthenticationCard({required this.child, required this.padding});

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(26),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 13, sigmaY: 13),
        child: Container(
          width: double.infinity,
          padding: padding,
          decoration: BoxDecoration(
            color: AppColors.bgCard.withValues(alpha: 0.92),
            borderRadius: BorderRadius.circular(26),
            border: Border.all(color: AppColors.borderActive, width: 1.4),
            boxShadow: [
              BoxShadow(
                color: AppColors.electricBlue.withValues(alpha: 0.20),
                blurRadius: 28,
                spreadRadius: 1,
              ),
              BoxShadow(
                color: AppColors.auroraViolet.withValues(alpha: 0.10),
                blurRadius: 38,
                offset: const Offset(0, 14),
              ),
            ],
          ),
          child: child,
        ),
      ),
    );
  }
}
