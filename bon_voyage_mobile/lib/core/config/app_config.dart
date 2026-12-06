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
      if (kReleaseMode && !_isSafeProductionApiUrl(_envApiBaseUrl)) {
        throw StateError(
          'Production builds require a public HTTPS API_BASE_URL (not localhost or an emulator address).',
        );
      }
      return _envApiBaseUrl;
    }
    return kIsWeb
        ? 'http://127.0.0.1:8000/api/v1'
        : 'http://10.0.2.2:8000/api/v1';
  }

  static void assertSafeReleaseConfig() {
    if (kReleaseMode && !_isSafeProductionApiUrl(apiBaseUrl)) {
      throw StateError(
        'Production builds require a public HTTPS API_BASE_URL (not localhost or an emulator address).',
      );
    }
  }

  static bool _isSafeProductionApiUrl(String value) {
    final uri = Uri.tryParse(value);
    return uri != null &&
        uri.scheme == 'https' &&
        uri.host.isNotEmpty &&
        !const {'localhost', '127.0.0.1', '::1', '10.0.2.2'}
            .contains(uri.host.toLowerCase());
  }

  static const String appName = 'BON VOYAGE';
  static const String officialTagline = 'One Journey. Every Possibility.';
  static const String brandMessage = 'All Transport. All Prices. One AI.';
  static const String defaultCurrency = 'INR';
  static const String defaultLocale = 'en';

  static const Duration connectTimeout = Duration(seconds: 10);
  static const Duration receiveTimeout = Duration(seconds: 20);
}
