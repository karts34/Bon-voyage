// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'BON VOYAGE';

  @override
  String get tagline => 'One Journey. Every Possibility.';

  @override
  String get brandMessage => 'All Transport. All Prices. One AI.';

  @override
  String get navHome => 'Home';

  @override
  String get navCompare => 'Compare';

  @override
  String get navAi => 'AI';

  @override
  String get navMyTrips => 'My Trips';

  @override
  String get navProfile => 'Profile';

  @override
  String get helloTraveler => 'Hello, Traveller!';

  @override
  String get whereGoingToday => 'Where are we going today?';

  @override
  String get searchAllTransport => 'Search All Transport';

  @override
  String get demoEstimatesNotice =>
      'Illustrative demo estimates — verify live fares before booking.';
}
