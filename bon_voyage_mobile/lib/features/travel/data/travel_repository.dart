import 'dart:convert';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/networking/api_client.dart';
import '../../../core/storage/local_storage.dart';
import '../../../shared/models/travel_models.dart';

class JourneyComparisonBundle {
  final String searchId;
  final String originSlug;
  final String destinationSlug;
  final RankedJourneyModel? cheapest;
  final RankedJourneyModel? fastest;
  final RankedJourneyModel? fewestTransfers;
  final RankedJourneyModel? mostConvenient;
  final RankedJourneyModel? bestOverall;
  final String aiSummaryText;
  final List<RankedJourneyModel> results;

  const JourneyComparisonBundle({
    required this.searchId,
    required this.originSlug,
    required this.destinationSlug,
    this.cheapest,
    this.fastest,
    this.fewestTransfers,
    this.mostConvenient,
    this.bestOverall,
    required this.aiSummaryText,
    required this.results,
  });

  factory JourneyComparisonBundle.fromJson(Map<String, dynamic> json) {
    RankedJourneyModel? parseOpt(dynamic v) => v is Map
        ? RankedJourneyModel.fromJson(v.cast<String, dynamic>())
        : null;
    return JourneyComparisonBundle(
      searchId: json['search_id']?.toString() ?? '',
      originSlug: json['origin_slug']?.toString() ?? 'salem',
      destinationSlug: json['destination_slug']?.toString() ?? 'chennai',
      cheapest: parseOpt(json['cheapest']),
      fastest: parseOpt(json['fastest']),
      fewestTransfers: parseOpt(json['fewest_transfers']),
      mostConvenient: parseOpt(json['most_convenient']),
      bestOverall: parseOpt(json['best_overall']),
      aiSummaryText: json['ai_summary_text']?.toString() ??
          'Comparing illustrative multimodal transport options.',
      results: (json['results'] as List? ?? [])
          .map((e) =>
              RankedJourneyModel.fromJson((e as Map).cast<String, dynamic>()))
          .toList(),
    );
  }
}

class RoutePlanBundle {
  final String originSlug;
  final String destinationSlug;
  final String notice;
  final List<RouteOptionModel> routes;

  const RoutePlanBundle({
    required this.originSlug,
    required this.destinationSlug,
    required this.notice,
    required this.routes,
  });

  factory RoutePlanBundle.fromJson(Map<String, dynamic> json) {
    return RoutePlanBundle(
      originSlug: json['origin_slug']?.toString() ?? 'salem',
      destinationSlug: json['destination_slug']?.toString() ?? 'chennai',
      notice: json['notice']?.toString() ??
          'Route topology and fare totals are illustrative demo estimates.',
      routes: (json['routes'] as List? ?? [])
          .map((e) =>
              RouteOptionModel.fromJson((e as Map).cast<String, dynamic>()))
          .toList(),
    );
  }
}

class ItineraryDayItem {
  final String timeSlot;
  final String title;
  final String category;
  final String location;
  final int estimatedCostInr;
  final String notes;

  const ItineraryDayItem({
    required this.timeSlot,
    required this.title,
    required this.category,
    required this.location,
    required this.estimatedCostInr,
    required this.notes,
  });

  factory ItineraryDayItem.fromJson(Map<String, dynamic> json) {
    return ItineraryDayItem(
      timeSlot: json['slot']?.toString() ?? json['time_slot']?.toString() ?? '09:00 AM',
      title: json['title']?.toString() ?? '',
      category: json['activity_type']?.toString() ?? json['category']?.toString() ?? 'sightseeing',
      location: json['location_label']?.toString() ?? json['location']?.toString() ?? '',
      estimatedCostInr: (json['estimated_cost_inr'] as num?)?.toInt() ?? 0,
      notes: json['description']?.toString() ?? json['notes']?.toString() ?? '',
    );
  }

  Map<String, dynamic> toJson({int sequenceOrder = 1}) => {
        'sequence_order': sequenceOrder,
        'slot': timeSlot,
        'activity_type': category,
        'title': title,
        'description': notes,
        'duration_mins': 90,
        'estimated_cost_inr': estimatedCostInr,
        'location_label': location,
      };
}

class ItineraryDayPlan {
  final int dayNumber;
  final String theme;
  final int estimatedDayCostInr;
  final List<ItineraryDayItem> items;

  const ItineraryDayPlan({
    required this.dayNumber,
    required this.theme,
    required this.estimatedDayCostInr,
    required this.items,
  });

  factory ItineraryDayPlan.fromJson(Map<String, dynamic> json) {
    return ItineraryDayPlan(
      dayNumber: (json['day_number'] as num?)?.toInt() ?? 1,
      theme: json['theme_title']?.toString() ?? json['theme']?.toString() ?? 'City Discovery',
      estimatedDayCostInr:
          (json['estimated_daily_cost_inr'] as num?)?.toInt() ??
              (json['estimated_day_cost_inr'] as num?)?.toInt() ??
              0,
      items: (json['activities'] as List? ?? json['items'] as List? ?? [])
          .map((e) =>
              ItineraryDayItem.fromJson((e as Map).cast<String, dynamic>()))
          .toList(),
    );
  }

  Map<String, dynamic> toJson() => {
        'day_number': dayNumber,
        'theme_title': theme,
        'estimated_daily_cost_inr': estimatedDayCostInr,
        'activities': List.generate(
          items.length,
          (i) => items[i].toJson(sequenceOrder: i + 1),
        ),
      };
}

class ItineraryPlanModel {
  final String id;
  final String title;
  final String destinationSlug;
  final int daysCount;
  final int travellersCount;
  final String travelStyle;
  final int totalEstimatedInr;
  final String dataStatus;
  final List<ItineraryDayPlan> days;

  const ItineraryPlanModel({
    required this.id,
    required this.title,
    required this.destinationSlug,
    required this.daysCount,
    required this.travellersCount,
    required this.travelStyle,
    required this.totalEstimatedInr,
    this.dataStatus = 'ESTIMATED',
    required this.days,
  });

  factory ItineraryPlanModel.fromJson(Map<String, dynamic> json) {
    final parsedDays = (json['days'] as List? ?? json['plan_days'] as List? ?? [])
        .map((e) =>
            ItineraryDayPlan.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
    return ItineraryPlanModel(
      id: json['id']?.toString() ?? '',
      title: json['title']?.toString() ?? 'Trip Itinerary',
      destinationSlug: json['destination_slug']?.toString() ?? 'chennai',
      daysCount: (json['days_count'] as num?)?.toInt() ?? parsedDays.length,
      travellersCount: (json['travellers_count'] as num?)?.toInt() ?? 1,
      travelStyle: json['travel_style']?.toString() ?? 'Balanced',
      totalEstimatedInr: (json['estimated_total_inr'] as num?)?.toInt() ??
          (json['total_estimated_inr'] as num?)?.toInt() ??
          0,
      dataStatus: json['data_status']?.toString() ?? 'ESTIMATED',
      days: parsedDays,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'origin_slug': 'salem',
        'destination_slug': destinationSlug,
        'days_count': daysCount,
        'budget_inr': totalEstimatedInr > 0 ? totalEstimatedInr : 10000,
        'estimated_total_inr': totalEstimatedInr,
        'days': days.map((e) => e.toJson()).toList(),
      };
}

class ProviderStatusItem {
  final String id;
  final String name;
  final String category;
  final String modeCode;
  final String status;
  final String notice;
  final bool enabled;

  const ProviderStatusItem({
    required this.id,
    required this.name,
    required this.category,
    required this.modeCode,
    required this.status,
    required this.notice,
    required this.enabled,
  });

  factory ProviderStatusItem.fromJson(Map<String, dynamic> json) {
    return ProviderStatusItem(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      category: json['category']?.toString() ?? '',
      modeCode: json['mode_code']?.toString() ?? 'train',
      status: json['status']?.toString() ?? 'NON_LIVE',
      notice: json['notice']?.toString() ?? 'Integration pending.',
      enabled: json['enabled'] != false,
    );
  }
}

class BookingRedirectBundle {
  final String referenceId;
  final String providerName;
  final String journeySummary;
  final int estimatedPriceInr;
  final String destinationWebsite;
  final String redirectUrl;
  final String status;
  final String notice;

  const BookingRedirectBundle({
    required this.referenceId,
    required this.providerName,
    required this.journeySummary,
    required this.estimatedPriceInr,
    required this.destinationWebsite,
    required this.redirectUrl,
    required this.status,
    required this.notice,
  });

  factory BookingRedirectBundle.fromJson(Map<String, dynamic> json) {
    return BookingRedirectBundle(
      referenceId: json['reference_id']?.toString() ?? '',
      providerName: json['provider_name']?.toString() ?? 'External Provider',
      journeySummary: json['journey_summary']?.toString() ?? '',
      estimatedPriceInr: (json['estimated_price_inr'] as num?)?.toInt() ?? 0,
      destinationWebsite:
          json['destination_website']?.toString() ?? 'https://www.irctc.co.in',
      redirectUrl:
          json['redirect_url']?.toString() ?? 'https://www.irctc.co.in',
      status: json['status']?.toString() ?? 'HANDOFF_PREPARED',
      notice: json['notice']?.toString() ??
          'You will be redirected to the external provider website to complete your booking.',
    );
  }
}

class TravelRepository {
  final ApiClient _api;
  final LocalStorageService _storage;

  TravelRepository(this._api, this._storage);

  Future<List<LocationModel>> searchLocations(String query) async {
    final res = await _api.dio.get('/locations/search', queryParameters: {'q': query});
    final list = (res.data as Map)['locations'] as List? ?? [];
    return list
        .map((e) => LocationModel.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<JourneyComparisonBundle> compareJourneys({
    required String origin,
    required String destination,
    String mode = 'all',
    String sortBy = 'best_overall',
    int passengers = 1,
    int? maxPriceInr,
    String? departureDate,
  }) async {
    final defaultDate = DateTime.now()
        .add(const Duration(days: 2))
        .toIso8601String()
        .split('T')
        .first;
    final mappedSort = switch (sortBy) {
      'cheapest' => 'price_asc',
      'fastest' => 'duration_asc',
      'fewest_transfers' => 'transfers_asc',
      _ => 'recommended',
    };
    final mappedProfile = switch (sortBy) {
      'cheapest' => 'cheapest',
      'fastest' => 'fastest',
      _ => 'balanced',
    };
    final res = await _api.dio.post('/journeys/compare', data: {
      'origin_slug': origin.toLowerCase(),
      'destination_slug': destination.toLowerCase(),
      'departure_date': departureDate ?? defaultDate,
      'passengers_adults': passengers,
      'preference_profile': mappedProfile,
      'sort_by': mappedSort,
      if (mode != 'all') 'preferred_modes': [mode],
      if (maxPriceInr != null) 'max_price_inr': maxPriceInr,
    });
    final existing = await _storage.getRecentSearches();
    final entry = '${origin.toLowerCase()}->${destination.toLowerCase()}';
    final updated = [entry, ...existing.where((e) => e != entry)].take(6).toList();
    await _storage.saveRecentSearches(updated);
    return JourneyComparisonBundle.fromJson(
        (res.data as Map).cast<String, dynamic>());
  }

  Future<JourneyOptionModel> getJourneyDetail(String id) async {
    final res = await _api.dio.get('/journeys/$id');
    return JourneyOptionModel.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<RoutePlanBundle> planRoutes({
    required String origin,
    required String destination,
    bool multimodalOnly = false,
  }) async {
    final res = await _api.dio.post('/routes/plan', data: {
      'origin_slug': origin.toLowerCase(),
      'destination_slug': destination.toLowerCase(),
    });
    return RoutePlanBundle.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<BudgetResponseModel> optimizeBudget({
    required String origin,
    required String destination,
    required int totalBudgetInr,
    required int days,
    required int passengers,
    Map<String, int>? customAllocations,
  }) async {
    final res = await _api.dio.post('/budget/optimize', data: {
      'total_budget_inr': totalBudgetInr,
      'days': days,
      'passengers': passengers,
      'round_trip': true,
      if (customAllocations != null)
        'overrides': customAllocations.entries
            .map((e) => {
                  'category': e.key,
                  'amount_inr': e.value,
                  'value_source': 'user_entered',
                })
            .toList(),
    });
    final model = BudgetResponseModel.fromJson(
        (res.data as Map).cast<String, dynamic>());
    await _storage.saveBudgetJson(jsonEncode(res.data));
    return model;
  }

  Future<List<DestinationModel>> getDestinations() async {
    final res = await _api.dio.get('/destinations');
    final list = res.data is List
        ? res.data as List
        : ((res.data as Map)['destinations'] as List? ?? []);
    return list
        .map((e) => DestinationModel.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<Map<String, dynamic>> getDestinationDetail(String slug) async {
    final res = await _api.dio.get('/destinations/$slug');
    return (res.data as Map).cast<String, dynamic>();
  }

  Future<List<AttractionModel>> getAttractions(String destination) async {
    final res = await _api.dio
        .get('/attractions', queryParameters: {'destination': destination});
    final list = res.data is List
        ? res.data as List
        : ((res.data as Map)['attractions'] as List? ?? []);
    return list
        .map((e) => AttractionModel.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<AttractionModel> getAttractionDetail(String id) async {
    final res = await _api.dio.get('/attractions/$id');
    return AttractionModel.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<List<StayModel>> searchStays({
    required String destination,
    String? tier,
    int? maxPriceInr,
  }) async {
    final res = await _api.dio.get('/accommodation/search', queryParameters: {
      'destination': destination,
      if (tier != null && tier.isNotEmpty) 'tier': tier,
      if (maxPriceInr != null) 'max_price_inr': maxPriceInr,
    });
    final list = res.data is List
        ? res.data as List
        : ((res.data as Map)['accommodations'] as List? ??
            (res.data as Map)['stays'] as List? ??
            []);
    return list
        .map((e) => StayModel.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<StayModel> getStayDetail(String id) async {
    final res = await _api.dio.get('/accommodation/$id');
    return StayModel.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<ItineraryPlanModel> generateItinerary({
    required String destination,
    required int days,
    required int travellers,
    required String travelStyle,
    int? budgetInr,
  }) async {
    final res = await _api.dio.post('/itineraries/generate', data: {
      'origin_slug': 'salem',
      'destination_slug': destination.toLowerCase(),
      'days_count': days,
      'passengers': travellers,
      'budget_inr': budgetInr ?? 10000,
      'preferred_mode': travelStyle == 'Comfort' ? 'car' : 'train',
    });
    final plan = ItineraryPlanModel.fromJson(
        (res.data as Map).cast<String, dynamic>());
    await _storage.saveOfflineItineraryJson(jsonEncode(plan.toJson()));
    return plan;
  }

  Future<List<ItineraryPlanModel>> listItineraries() async {
    final res = await _api.dio.get('/itineraries');
    final list = res.data is List
        ? res.data as List
        : ((res.data as Map)['itineraries'] as List? ?? []);
    return list
        .map((e) =>
            ItineraryPlanModel.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<ItineraryPlanModel> saveItinerary(ItineraryPlanModel plan) async {
    final res = await _api.dio.post('/itineraries', data: plan.toJson());
    final saved = ItineraryPlanModel.fromJson(
        (res.data as Map).cast<String, dynamic>());
    await _storage.saveOfflineItineraryJson(jsonEncode(saved.toJson()));
    return saved;
  }

  Future<Map<String, dynamic>> aiChat({
    required String message,
    String? conversationId,
  }) async {
    final res = await _api.dio.post('/ai/chat', data: {
      'message': message,
      if (conversationId != null) 'conversation_id': conversationId,
    });
    return (res.data as Map).cast<String, dynamic>();
  }

  Future<List<Map<String, dynamic>>> listAiConversations() async {
    final res = await _api.dio.get('/ai/conversations');
    final list = res.data is List
        ? res.data as List
        : ((res.data as Map)['conversations'] as List? ?? []);
    return list.map((e) => (e as Map).cast<String, dynamic>()).toList();
  }

  Future<Map<String, dynamic>> getLiveStatus() async {
    final res = await _api.dio.get('/live/status');
    return (res.data as Map).cast<String, dynamic>();
  }

  Future<BookingRedirectBundle> prepareBookingRedirect({
    required String providerCode,
    required String journeySummary,
    required int estimatedPriceInr,
    required String targetUrl,
  }) async {
    final res = await _api.dio.post('/bookings/redirect', data: {
      'provider_code': providerCode,
      'journey_summary': journeySummary,
      'estimated_price_inr': estimatedPriceInr,
      'target_url': targetUrl,
    });
    return BookingRedirectBundle.fromJson(
        (res.data as Map).cast<String, dynamic>());
  }

  Future<List<SavedTripModel>> listTrips() async {
    final res = await _api.dio.get('/trips');
    final list = res.data is List
        ? res.data as List
        : ((res.data as Map)['trips'] as List? ?? []);
    return list
        .map((e) => SavedTripModel.fromJson((e as Map).cast<String, dynamic>()))
        .toList();
  }

  Future<SavedTripModel> createTrip(Map<String, dynamic> payload) async {
    final res = await _api.dio.post('/trips', data: payload);
    return SavedTripModel.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<SavedTripModel> updateTrip(String id, Map<String, dynamic> payload) async {
    final res = await _api.dio.patch('/trips/$id', data: payload);
    return SavedTripModel.fromJson((res.data as Map).cast<String, dynamic>());
  }

  Future<void> deleteTrip(String id) async {
    await _api.dio.delete('/trips/$id');
  }

  Future<List<String>> listFavourites() async {
    final res = await _api.dio.get('/favourites');
    final list = res.data is List
        ? res.data as List
        : ((res.data as Map)['favourites'] as List? ?? []);
    return list.map((e) => e is Map ? e['destination_slug']?.toString() ?? '' : e.toString()).toList();
  }

  Future<void> toggleFavourite(String slug, {required bool add}) async {
    if (add) {
      await _api.dio.post('/favourites/$slug');
    } else {
      await _api.dio.delete('/favourites/$slug');
    }
  }

  Future<List<Map<String, dynamic>>> listNotifications() async {
    final res = await _api.dio.get('/notifications');
    final list = res.data is List
        ? res.data as List
        : ((res.data as Map)['notifications'] as List? ?? []);
    return list.map((e) => (e as Map).cast<String, dynamic>()).toList();
  }

  Future<void> markNotificationRead(String id) async {
    await _api.dio.patch('/notifications/$id/read');
  }

  Future<Map<String, dynamic>> updateProfile(Map<String, dynamic> payload) async {
    final res = await _api.dio.patch('/profile', data: payload);
    return (res.data as Map).cast<String, dynamic>();
  }

  Future<Map<String, dynamic>> exportProfile() async {
    final res = await _api.dio.get('/profile/export');
    return (res.data as Map).cast<String, dynamic>();
  }

  Future<void> deleteAccount() async {
    await _api.dio.delete('/profile');
  }

  Future<Map<String, dynamic>> getAdminOverview() async {
    final results = await Future.wait([
      _api.dio.get('/admin/analytics'),
      _api.dio.get('/admin/providers'),
      _api.dio.get('/admin/system-health'),
      _api.dio.get('/admin/audit-logs'),
    ]);
    return {
      'analytics': results[0].data,
      'providers': results[1].data,
      'health': results[2].data,
      'audit_logs': results[3].data,
    };
  }

  Future<Map<String, dynamic>> testAdminProvider(String id) async {
    final res = await _api.dio.post('/admin/providers/$id/test');
    return (res.data as Map).cast<String, dynamic>();
  }

  Future<void> requestPasswordReset(String email) async {
    await _api.dio.post('/auth/forgot-password', data: {'email': email});
  }

  Future<void> confirmPasswordReset(String token, String newPassword) async {
    await _api.dio.post('/auth/reset-password', data: {
      'token': token,
      'new_password': newPassword,
    });
  }

  Future<void> verifyEmail(String token) async {
    await _api.dio.post('/auth/verify-email', data: {'token': token});
  }
}

final travelRepositoryProvider = Provider<TravelRepository>((ref) {
  return TravelRepository(
    ref.read(apiClientProvider),
    ref.read(localStorageProvider),
  );
});

final connectivityStatusProvider = StreamProvider<bool>((ref) {
  return Connectivity().onConnectivityChanged.map(
        (results) => !results.every((r) => r == ConnectivityResult.none),
      );
});
