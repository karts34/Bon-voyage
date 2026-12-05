import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_gradients.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/services/auth_provider.dart';
import '../../shared/widgets/aurora_assets.dart';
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
    if (ok && mounted) {
      context.go('/home');
    }
  }

  void _fillDemoTraveler() {
    _emailCtrl.text = 'arun.kumar@bonvoyage.in';
    _passCtrl.text = 'Traveler@123';
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);

    return Scaffold(
      backgroundColor: AppColors.bgMain,
      body: Container(
        decoration: const BoxDecoration(gradient: AppGradients.hero),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 440),
                child: Column(
                  children: [
                    const BonVoyageLogo(height: 76),
                    const SizedBox(height: 10),
                    Text(
                      'Welcome Back',
                      style: AppTypography.heading(size: 26),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Sign in to continue your journeys.',
                      style: AppTypography.body(
                          size: 13, color: AppColors.textMuted),
                    ),
                    const SizedBox(height: 22),
                    GlassCard(
                      highlighted: true,
                      child: Form(
                        key: _formKey,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            if (auth.error != null) ...[
                              ErrorState(message: auth.error!),
                              const SizedBox(height: 14),
                            ],
                            AuroraTextField(
                              controller: _emailCtrl,
                              label: 'Email',
                              hint: 'arun.kumar@bonvoyage.in',
                              prefixIcon: Icons.email_outlined,
                              keyboardType: TextInputType.emailAddress,
                              validator: (v) {
                                if (v == null || !v.contains('@')) {
                                  return 'Enter a valid email address';
                                }
                                return null;
                              },
                            ),
                            const SizedBox(height: 14),
                            AuroraTextField(
                              controller: _passCtrl,
                              label: 'Password',
                              hint: '••••••••',
                              prefixIcon: Icons.lock_outline,
                              obscureText: _obscure,
                              suffixIcon: IconButton(
                                icon: Icon(
                                  _obscure
                                      ? Icons.visibility_outlined
                                      : Icons.visibility_off_outlined,
                                  color: AppColors.textMuted,
                                  size: 18,
                                ),
                                onPressed: () =>
                                    setState(() => _obscure = !_obscure),
                              ),
                              validator: (v) {
                                if (v == null || v.length < 6) {
                                  return 'Password must be at least 6 characters';
                                }
                                return null;
                              },
                            ),
                            const SizedBox(height: 8),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                TextButton(
                                  onPressed: _fillDemoTraveler,
                                  child: const Text(
                                    'Use Demo Traveller',
                                    style: TextStyle(
                                        color: AppColors.cyan, fontSize: 12),
                                  ),
                                ),
                                TextButton(
                                  onPressed: () =>
                                      context.push('/forgot-password'),
                                  child: const Text(
                                    'Forgot Password?',
                                    style: TextStyle(
                                        color: AppColors.textLink, fontSize: 12),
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
                              onPressed: () => context.go('/home'),
                            ),
                            const SizedBox(height: 16),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Text(
                                  'New to BON VOYAGE? ',
                                  style: AppTypography.body(size: 13),
                                ),
                                GestureDetector(
                                  onTap: () => context.push('/register'),
                                  child: const Text(
                                    'Sign Up',
                                    style: TextStyle(
                                      color: AppColors.cyan,
                                      fontWeight: FontWeight.w700,
                                      fontSize: 13,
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
            ),
          ),
        ),
      ),
    );
  }
}
