import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  ConsumerState<ForgotPasswordScreen> createState() =>
      _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  final _emailCtrl = TextEditingController();
  bool _loading = false;
  String? _statusMessage;

  @override
  void dispose() {
    _emailCtrl.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    setState(() {
      _loading = true;
      _statusMessage = null;
    });
    try {
      await ref
          .read(travelRepositoryProvider)
          .requestPasswordReset(_emailCtrl.text.trim());
      setState(() {
        _loading = false;
        _statusMessage =
            'If an account exists for ${_emailCtrl.text.trim()}, reset instructions have been prepared.';
      });
    } catch (e) {
      setState(() {
        _loading = false;
        _statusMessage = 'Unable to reach recovery service: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Forgot Password'),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          GlassCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Reset Your Password',
                    style: AppTypography.heading(size: 20)),
                const SizedBox(height: 8),
                Text(
                  'Enter your registered BON VOYAGE email to generate a recovery token.',
                  style: AppTypography.body(size: 13),
                ),
                const SizedBox(height: 16),
                AuroraTextField(
                  controller: _emailCtrl,
                  label: 'Email',
                  hint: 'arun.kumar@bonvoyage.in',
                  prefixIcon: Icons.email_outlined,
                ),
                const SizedBox(height: 16),
                AuroraButton(
                  label: 'Request Reset Link',
                  loading: _loading,
                  onPressed: _send,
                ),
                if (_statusMessage != null) ...[
                  const SizedBox(height: 14),
                  Text(_statusMessage!,
                      style: AppTypography.body(
                          size: 13, color: AppColors.cyan)),
                ],
                const SizedBox(height: 12),
                TextButton(
                  onPressed: () => context.push('/reset-password'),
                  child: const Text(
                    'Have a reset token? Enter it here',
                    style: TextStyle(color: AppColors.textLink),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class ResetPasswordScreen extends ConsumerStatefulWidget {
  const ResetPasswordScreen({super.key});

  @override
  ConsumerState<ResetPasswordScreen> createState() =>
      _ResetPasswordScreenState();
}

class _ResetPasswordScreenState extends ConsumerState<ResetPasswordScreen> {
  final _tokenCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  bool _loading = false;
  String? _message;

  @override
  void dispose() {
    _tokenCtrl.dispose();
    _passCtrl.dispose();
    super.dispose();
  }

  Future<void> _reset() async {
    setState(() {
      _loading = true;
      _message = null;
    });
    try {
      await ref
          .read(travelRepositoryProvider)
          .confirmPasswordReset(_tokenCtrl.text.trim(), _passCtrl.text);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Password updated. You can now log in.')),
      );
      context.go('/login');
    } catch (e) {
      setState(() {
        _loading = false;
        _message = 'Reset failed: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Set New Password'),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          GlassCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                AuroraTextField(
                  controller: _tokenCtrl,
                  label: 'Recovery Token',
                  prefixIcon: Icons.vpn_key_outlined,
                ),
                const SizedBox(height: 14),
                AuroraTextField(
                  controller: _passCtrl,
                  label: 'New Password',
                  prefixIcon: Icons.lock_outline,
                  obscureText: true,
                ),
                const SizedBox(height: 18),
                AuroraButton(
                  label: 'Update Password',
                  loading: _loading,
                  onPressed: _reset,
                ),
                if (_message != null) ...[
                  const SizedBox(height: 12),
                  ErrorState(message: _message!),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class EmailVerificationScreen extends ConsumerStatefulWidget {
  const EmailVerificationScreen({super.key});

  @override
  ConsumerState<EmailVerificationScreen> createState() =>
      _EmailVerificationScreenState();
}

class _EmailVerificationScreenState
    extends ConsumerState<EmailVerificationScreen> {
  final _tokenCtrl = TextEditingController();
  bool _loading = false;
  String? _status;

  @override
  void dispose() {
    _tokenCtrl.dispose();
    super.dispose();
  }

  Future<void> _verify() async {
    setState(() {
      _loading = true;
      _status = null;
    });
    try {
      await ref
          .read(travelRepositoryProvider)
          .verifyEmail(_tokenCtrl.text.trim());
      setState(() {
        _loading = false;
        _status = 'Email verified successfully.';
      });
    } catch (e) {
      setState(() {
        _loading = false;
        _status = 'Verification failed: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Verify Email'),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          GlassCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Confirm Your Email Address',
                    style: AppTypography.heading(size: 19)),
                const SizedBox(height: 12),
                AuroraTextField(
                  controller: _tokenCtrl,
                  label: 'Verification Token',
                  prefixIcon: Icons.verified_user_outlined,
                ),
                const SizedBox(height: 16),
                AuroraButton(
                  label: 'Verify Email',
                  loading: _loading,
                  onPressed: _verify,
                ),
                if (_status != null) ...[
                  const SizedBox(height: 12),
                  Text(_status!,
                      style: const TextStyle(color: AppColors.cyan)),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
