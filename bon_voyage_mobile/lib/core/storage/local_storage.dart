import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

class LocalStorageService {
  static const _tokenKey = 'bv_access_token';
  static const _onboardingKey = 'bv_onboarding_done';
  static const _languageKey = 'bv_locale';
  static const _offlineItineraryKey = 'bv_offline_itinerary';
  static const _recentSearchesKey = 'bv_recent_searches';
  static const _savedBudgetKey = 'bv_saved_budget';
  static const _reducedMotionKey = 'bv_reduced_motion';

  final FlutterSecureStorage _secure = const FlutterSecureStorage();

  Future<void> saveToken(String token) =>
      _secure.write(key: _tokenKey, value: token);

  Future<String?> getToken() => _secure.read(key: _tokenKey);

  Future<void> deleteToken() => _secure.delete(key: _tokenKey);

  Future<bool> isOnboardingCompleted() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_onboardingKey) ?? false;
  }

  Future<void> setOnboardingCompleted(bool done) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_onboardingKey, done);
  }

  Future<String> getLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_languageKey) ?? 'en';
  }

  Future<void> saveLanguage(String code) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_languageKey, code);
  }

  Future<bool> getReducedMotion() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_reducedMotionKey) ?? false;
  }

  Future<void> setReducedMotion(bool enabled) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_reducedMotionKey, enabled);
  }

  Future<void> saveOfflineItineraryJson(String jsonStr) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_offlineItineraryKey, jsonStr);
  }

  Future<String?> getOfflineItineraryJson() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_offlineItineraryKey);
  }

  Future<void> saveRecentSearches(List<String> pairs) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(_recentSearchesKey, pairs);
  }

  Future<List<String>> getRecentSearches() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getStringList(_recentSearchesKey) ?? [];
  }

  Future<void> saveBudgetJson(String jsonStr) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_savedBudgetKey, jsonStr);
  }

  Future<String?> getBudgetJson() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_savedBudgetKey);
  }

  /// Clears personal cached data on logout without resetting onboarding.
  Future<void> clearPersonalCache() async {
    await deleteToken();
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_offlineItineraryKey);
    await prefs.remove(_recentSearchesKey);
    await prefs.remove(_savedBudgetKey);
  }
}

final localStorageProvider = Provider<LocalStorageService>((ref) {
  return LocalStorageService();
});
