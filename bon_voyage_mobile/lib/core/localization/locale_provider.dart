import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../storage/local_storage.dart';

class AppStrings {
  static const Map<String, Map<String, String>> _strings = {
    'en': {
      'tagline': 'One Journey. Every Possibility.',
      'brand_message': 'All Transport. All Prices. One AI.',
      'nav_home': 'Home',
      'nav_compare': 'Compare',
      'nav_ai': 'AI',
      'nav_trips': 'My Trips',
      'nav_profile': 'Profile',
      'hello': 'Hello, Traveller!',
      'subtitle': 'Where are we going today?',
      'search_cta': 'Search All Transport',
      'from': 'From',
      'to': 'To',
      'demo_notice': 'Illustrative demo estimates — not live verified fares.',
    },
    'ta': {
      'tagline': 'ஒரு பயணம். அனைத்து வாய்ப்புகளும்.',
      'brand_message': 'அனைத்து போக்குவரத்து. அனைத்து கட்டணங்கள். ஒரே AI.',
      'nav_home': 'முகப்பு',
      'nav_compare': 'ஒப்பிடு',
      'nav_ai': 'AI',
      'nav_trips': 'பயணங்கள்',
      'nav_profile': 'சுயவிவரம்',
      'hello': 'வணக்கம், பயணி!',
      'subtitle': 'இன்று நாம் எங்கு செல்கிறோம்?',
      'search_cta': 'அனைத்து போக்குவரத்தும் தேடு',
      'from': 'புறப்படும் இடம்',
      'to': 'சேருமிடம்',
      'demo_notice': 'இவை மாதிரி மதிப்பீடுகள் மட்டுமே — நேரலை கட்டணங்கள் அல்ல.',
    },
    'hi': {
      'tagline': 'एक यात्रा। हर संभावना।',
      'brand_message': 'सभी परिवहन। सभी किराए। एक AI।',
      'nav_home': 'होम',
      'nav_compare': 'तुलना',
      'nav_ai': 'AI',
      'nav_trips': 'मेरी यात्राएं',
      'nav_profile': 'प्रोफ़ाइल',
      'hello': 'नमस्ते, यात्री!',
      'subtitle': 'आज हम कहाँ जा रहे हैं?',
      'search_cta': 'सभी परिवहन खोजें',
      'from': 'कहां से',
      'to': 'कहां तक',
      'demo_notice': 'ये केवल उदाहरणात्मक अनुमान हैं — लाइव किराया नहीं।',
    },
  };

  static String get(String langCode, String key) {
    return _strings[langCode]?[key] ?? _strings['en']?[key] ?? key;
  }
}

class LocaleNotifier extends StateNotifier<Locale> {
  final LocalStorageService _storage;

  LocaleNotifier(this._storage) : super(const Locale('en')) {
    _load();
  }

  Future<void> _load() async {
    final code = await _storage.getLanguage();
    if (code == 'en' || code == 'ta' || code == 'hi') {
      state = Locale(code);
    }
  }

  Future<void> setLocale(String code) async {
    if (code != 'en' && code != 'ta' && code != 'hi') return;
    state = Locale(code);
    await _storage.saveLanguage(code);
  }
}

final localeProvider = StateNotifierProvider<LocaleNotifier, Locale>((ref) {
  return LocaleNotifier(ref.read(localStorageProvider));
});
