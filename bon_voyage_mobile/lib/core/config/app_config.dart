import 'package:flutter/foundation.dart';

/// Environment configuration injected via --dart-define.
/// Android emulator uses 10.0.2.2 to reach host localhost:8000. For a physical
/// Android device, set API_BASE_URL to the development computer's LAN address;
/// localhost on the phone refers to the phone itself.
class AppConfig {
  AppConfig._();

  static const String _envApiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: '',
  );

  static String get apiBaseUrl {
    if (_envApiBaseUrl.isNotEmpty) {
      if (kReleaseMode && !_envApiBaseUrl.startsWith('https://')) {
        throw StateError(
          'Production builds require an HTTPS API_BASE_URL.',
        );
      }
      return _envApiBaseUrl;
    }
    return kIsWeb
        ? 'http://127.0.0.1:8000/api/v1'
        : 'http://10.0.2.2:8000/api/v1';
  }

  static void assertSafeReleaseConfig() {
    if (kReleaseMode && !apiBaseUrl.startsWith('https://')) {
      throw StateError('Production builds require an HTTPS API_BASE_URL.');
    }
  }

  static const String appName = 'BON VOYAGE';
  static const String officialTagline = 'One Journey. Every Possibility.';
  static const String brandMessage = 'All Transport. All Prices. One AI.';
  static const String defaultCurrency = 'INR';
  static const String defaultLocale = 'en';

  static const Duration connectTimeout = Duration(seconds: 10);
  static const Duration receiveTimeout = Duration(seconds: 20);
}
