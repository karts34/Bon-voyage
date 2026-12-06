class UserModel {
  final String id;
  final String email;
  final String role;
  final String fullName;
  final String? homeCity;
  final String preferredLanguage;
  final List<String> favouriteModes;

  const UserModel({
    required this.id,
    required this.email,
    required this.role,
    required this.fullName,
    this.homeCity,
    this.preferredLanguage = 'en',
    this.favouriteModes = const [],
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      role: json['role']?.toString() ?? 'traveler',
      fullName: json['full_name']?.toString() ?? 'Traveller',
      homeCity: json['home_city']?.toString(),
      preferredLanguage: json['preferred_language']?.toString() ?? 'en',
      favouriteModes: (json['favourite_modes'] as List?)
              ?.map((e) => e.toString())
              .toList() ??
          const [],
    );
  }
}

class LocationModel {
  final String slug;
  final String name;
  final String state;
  final double latitude;
  final double longitude;

  const LocationModel({
    required this.slug,
    required this.name,
    required this.state,
    required this.latitude,
    required this.longitude,
  });

  factory LocationModel.fromJson(Map<String, dynamic> json) {
    return LocationModel(
      slug: json['slug']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      state: json['state']?.toString() ?? '',
      latitude: (json['latitude'] as num?)?.toDouble() ?? 13.08,
      longitude: (json['longitude'] as num?)?.toDouble() ?? 80.27,
    );
  }
}

class JourneyOptionModel {
  final String id;
  final String modeCode;
  final String modeLabel;
  final String providerCode;
  final String providerName;
  final String serviceName;
  final String originSlug;
  final String originName;
  final String destinationSlug;
  final String destinationName;
  final String departureTime;
  final String arrivalTime;
  final int durationMins;
  final double distanceKm;
  final int priceMinInr;
  final int priceMaxInr;
  final int transfersCount;
  final String availabilityStatus;
  final String highlightTag;
  final String bookingProvider;
  final String bookingUrl;
  final String dataStatus;
  final String sourceName;

  const JourneyOptionModel({
    required this.id,
    required this.modeCode,
    required this.modeLabel,
    required this.providerCode,
    required this.providerName,
    required this.serviceName,
    required this.originSlug,
    required this.originName,
    required this.destinationSlug,
    required this.destinationName,
    required this.departureTime,
    required this.arrivalTime,
    required this.durationMins,
    required this.distanceKm,
    required this.priceMinInr,
    required this.priceMaxInr,
    required this.transfersCount,
    required this.availabilityStatus,
    required this.highlightTag,
    required this.bookingProvider,
    required this.bookingUrl,
    required this.dataStatus,
    required this.sourceName,
  });

  factory JourneyOptionModel.fromJson(Map<String, dynamic> json) {
    return JourneyOptionModel(
      id: json['id']?.toString() ?? '',
      modeCode: json['mode_code']?.toString() ?? 'train',
      modeLabel: json['mode_label']?.toString() ??
          (json['mode_code']?.toString().toUpperCase() ?? 'Train'),
      providerCode: json['provider_code']?.toString() ?? '',
      providerName: json['provider_name']?.toString() ?? '',
      serviceName: json['service_name']?.toString() ?? '',
      originSlug: json['origin_slug']?.toString() ?? '',
      originName: json['origin_name']?.toString() ??
          json['origin_slug']?.toString() ??
          '',
      destinationSlug: json['destination_slug']?.toString() ?? '',
      destinationName: json['destination_name']?.toString() ??
          json['destination_slug']?.toString() ??
          '',
      departureTime: json['departure_time']?.toString() ?? 'Varies',
      arrivalTime: json['arrival_time']?.toString() ?? 'Varies',
      durationMins: (json['duration_mins'] as num?)?.toInt() ?? 0,
      distanceKm: (json['distance_km'] as num?)?.toDouble() ?? 0,
      priceMinInr: (json['price_min_inr'] as num?)?.toInt() ?? 0,
      priceMaxInr: (json['price_max_inr'] as num?)?.toInt() ?? 0,
      transfersCount: (json['transfers_count'] as num?)?.toInt() ?? 0,
      availabilityStatus:
          json['availability_status']?.toString() ?? 'Illustrative Estimate',
      highlightTag: json['highlight_tag']?.toString() ?? 'Standard',
      bookingProvider: json['booking_provider']?.toString() ??
          json['provider_name']?.toString() ??
          'Provider Portal',
      bookingUrl:
          json['booking_url']?.toString() ?? 'https://www.irctc.co.in',
      dataStatus: json['data_status']?.toString() ?? 'DEMONSTRATION',
      sourceName: json['source_name']?.toString() ?? 'BON VOYAGE Catalog',
    );
  }
}

class RankedJourneyModel {
  final JourneyOptionModel option;
  final double totalScore;
  final List<String> badges;
  final String explanation;

  const RankedJourneyModel({
    required this.option,
    required this.totalScore,
    required this.badges,
    required this.explanation,
  });

  factory RankedJourneyModel.fromJson(Map<String, dynamic> json) {
    return RankedJourneyModel(
      option: JourneyOptionModel.fromJson(
          (json['option'] as Map).cast<String, dynamic>()),
      totalScore: (json['total_score'] as num?)?.toDouble() ?? 0,
      badges: (json['badges'] as List?)?.map((e) => e.toString()).toList() ??
          const [],
      explanation: json['explanation']?.toString() ?? '',
    );
  }
}

class RouteSegmentModel {
  final int sequenceOrder;
  final String modeCode;
  final String fromLabel;
  final String toLabel;
  final double fromLat;
  final double fromLng;
  final double toLat;
  final double toLng;
  final int durationMins;
  final double distanceKm;
  final int estimatedCostInr;
  final int transferWaitMins;
  final String notes;

  const RouteSegmentModel({
    required this.sequenceOrder,
    required this.modeCode,
    required this.fromLabel,
    required this.toLabel,
    required this.fromLat,
    required this.fromLng,
    required this.toLat,
    required this.toLng,
    required this.durationMins,
    required this.distanceKm,
    required this.estimatedCostInr,
    required this.transferWaitMins,
    required this.notes,
  });

  factory RouteSegmentModel.fromJson(Map<String, dynamic> json) {
    return RouteSegmentModel(
      sequenceOrder: (json['sequence_order'] as num?)?.toInt() ?? 1,
      modeCode: json['mode_code']?.toString() ?? 'train',
      fromLabel: json['from_label']?.toString() ?? '',
      toLabel: json['to_label']?.toString() ?? '',
      fromLat: (json['from_lat'] as num?)?.toDouble() ?? 11.66,
      fromLng: (json['from_lng'] as num?)?.toDouble() ?? 78.14,
      toLat: (json['to_lat'] as num?)?.toDouble() ?? 13.08,
      toLng: (json['to_lng'] as num?)?.toDouble() ?? 80.27,
      durationMins: (json['duration_mins'] as num?)?.toInt() ?? 0,
      distanceKm: (json['distance_km'] as num?)?.toDouble() ?? 0,
      estimatedCostInr: (json['estimated_cost_inr'] as num?)?.toInt() ?? 0,
      transferWaitMins: (json['transfer_wait_mins'] as num?)?.toInt() ?? 0,
      notes: json['notes']?.toString() ?? '',
    );
  }
}

class RouteOptionModel {
  final String id;
  final String title;
  final bool isMultimodal;
  final double distanceKm;
  final int totalDurationMins;
  final int estimatedTotalCostInr;
  final int transfersCount;
  final bool feasibilityVerified;
  final String dataStatus;
  final List<RouteSegmentModel> segments;

  const RouteOptionModel({
    required this.id,
    required this.title,
    required this.isMultimodal,
    required this.distanceKm,
    required this.totalDurationMins,
    required this.estimatedTotalCostInr,
    required this.transfersCount,
    required this.feasibilityVerified,
    required this.dataStatus,
    required this.segments,
  });

  factory RouteOptionModel.fromJson(Map<String, dynamic> json) {
    return RouteOptionModel(
      id: json['id']?.toString() ?? '',
      title: json['title']?.toString() ?? '',
      isMultimodal: json['is_multimodal'] == true,
      distanceKm: (json['distance_km'] as num?)?.toDouble() ?? 0,
      totalDurationMins: (json['total_duration_mins'] as num?)?.toInt() ?? 0,
      estimatedTotalCostInr:
          (json['estimated_total_cost_inr'] as num?)?.toInt() ?? 0,
      transfersCount: (json['transfers_count'] as num?)?.toInt() ?? 0,
      feasibilityVerified: json['feasibility_verified'] != false,
      dataStatus: json['data_status']?.toString() ?? 'DEMONSTRATION',
      segments: (json['segments'] as List? ?? [])
          .map((s) =>
              RouteSegmentModel.fromJson((s as Map).cast<String, dynamic>()))
          .toList(),
    );
  }
}

class BudgetExpenseItemModel {
  final String category;
  final int amountInr;
  final String valueSource;
  final String notes;

  const BudgetExpenseItemModel({
    required this.category,
    required this.amountInr,
    required this.valueSource,
    required this.notes,
  });

  factory BudgetExpenseItemModel.fromJson(Map<String, dynamic> json) {
    return BudgetExpenseItemModel(
      category: json['category']?.toString() ?? '',
      amountInr: (json['amount_inr'] as num?)?.toInt() ?? 0,
      valueSource: json['value_source']?.toString() ?? 'estimated',
      notes: json['notes']?.toString() ?? '',
    );
  }
}

class BudgetResponseModel {
  final int totalBudgetInr;
  final int estimatedTotalInr;
  final int remainingBudgetInr;
  final int perPersonInr;
  final bool withinBudget;
  final List<BudgetExpenseItemModel> items;
  final List<String> savingsSuggestions;

  const BudgetResponseModel({
    required this.totalBudgetInr,
    required this.estimatedTotalInr,
    required this.remainingBudgetInr,
    required this.perPersonInr,
    required this.withinBudget,
    required this.items,
    required this.savingsSuggestions,
  });

  factory BudgetResponseModel.fromJson(Map<String, dynamic> json) {
    return BudgetResponseModel(
      totalBudgetInr: (json['total_budget_inr'] as num?)?.toInt() ?? 0,
      estimatedTotalInr: (json['estimated_total_inr'] as num?)?.toInt() ?? 0,
      remainingBudgetInr: (json['remaining_budget_inr'] as num?)?.toInt() ?? 0,
      perPersonInr: (json['per_person_inr'] as num?)?.toInt() ?? 0,
      withinBudget: json['within_budget'] == true,
      items: (json['items'] as List? ?? [])
          .map((e) => BudgetExpenseItemModel.fromJson(
              (e as Map).cast<String, dynamic>()))
          .toList(),
      savingsSuggestions: (json['savings_suggestions'] as List? ?? [])
          .map((e) => e.toString())
          .toList(),
    );
  }
}

class DestinationModel {
  final String id;
  final String slug;
  final String title;
  final String tagline;
  final String description;
  final String category;
  final String bestSeason;
  final int avgDailyBudgetInr;
  final String imagePath;
  final List<String> localFoods;
  final List<String> travelTips;
  final String dataStatus;

  const DestinationModel({
    required this.id,
    required this.slug,
    required this.title,
    required this.tagline,
    required this.description,
    required this.category,
    required this.bestSeason,
    required this.avgDailyBudgetInr,
    required this.imagePath,
    this.localFoods = const [],
    this.travelTips = const [],
    this.dataStatus = 'DEMONSTRATION',
  });

  factory DestinationModel.fromJson(Map<String, dynamic> json) {
    return DestinationModel(
      id: json['id']?.toString() ?? '',
      slug: json['slug']?.toString() ?? '',
      title: json['title']?.toString() ?? '',
      tagline: json['tagline']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      category: json['category']?.toString() ?? '',
      bestSeason: json['best_season']?.toString() ?? '',
      avgDailyBudgetInr: (json['avg_daily_budget_inr'] as num?)?.toInt() ?? 0,
      imagePath: json['image_path']?.toString() ?? '/images/destinations/chennai.webp',
      localFoods:
          (json['local_foods'] as List?)?.map((e) => e.toString()).toList() ??
              const [],
      travelTips:
          (json['travel_tips'] as List?)?.map((e) => e.toString()).toList() ??
              const [],
      dataStatus: json['data_status']?.toString() ?? 'DEMONSTRATION',
    );
  }
}

class AttractionModel {
  final String id;
  final String name;
  final String category;
  final String description;
  final int? entryFeeInr;
  final String entryFeeNote;
  final String openingHoursNote;
  final int suggestedDurationMins;
  final double distanceFromCenterKm;
  final String accessibilityNote;
  final String nearbyTransport;
  final String imagePath;
  final String dataStatus;

  const AttractionModel({
    required this.id,
    required this.name,
    required this.category,
    required this.description,
    this.entryFeeInr,
    required this.entryFeeNote,
    required this.openingHoursNote,
    required this.suggestedDurationMins,
    required this.distanceFromCenterKm,
    required this.accessibilityNote,
    required this.nearbyTransport,
    required this.imagePath,
    required this.dataStatus,
  });

  factory AttractionModel.fromJson(Map<String, dynamic> json) {
    return AttractionModel(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      category: json['category']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      entryFeeInr: (json['entry_fee_inr'] as num?)?.toInt(),
      entryFeeNote: json['entry_fee_note']?.toString() ?? '',
      openingHoursNote: json['opening_hours_note']?.toString() ?? '',
      suggestedDurationMins:
          (json['suggested_duration_mins'] as num?)?.toInt() ?? 60,
      distanceFromCenterKm:
          (json['distance_from_center_km'] as num?)?.toDouble() ?? 2.0,
      accessibilityNote: json['accessibility_note']?.toString() ?? '',
      nearbyTransport: json['nearby_transport']?.toString() ?? '',
      imagePath: json['image_path']?.toString() ?? '/images/destinations/chennai.webp',
      dataStatus: json['data_status']?.toString() ?? 'ESTIMATED',
    );
  }
}

class StayModel {
  final String id;
  final String locationSlug;
  final String name;
  final String accommodationType;
  final String tier;
  final int estimatedPricePerNightInr;
  final double distanceToCenterKm;
  final List<String> amenities;
  final String providerName;
  final String bookingRedirectUrl;
  final String imagePath;
  final String ratingNote;
  final String dataStatus;

  const StayModel({
    required this.id,
    required this.locationSlug,
    required this.name,
    required this.accommodationType,
    required this.tier,
    required this.estimatedPricePerNightInr,
    required this.distanceToCenterKm,
    required this.amenities,
    required this.providerName,
    required this.bookingRedirectUrl,
    required this.imagePath,
    required this.ratingNote,
    required this.dataStatus,
  });

  factory StayModel.fromJson(Map<String, dynamic> json) {
    return StayModel(
      id: json['id']?.toString() ?? '',
      locationSlug: json['location_slug']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      accommodationType: json['accommodation_type']?.toString() ?? 'Hotel',
      tier: json['tier']?.toString() ?? 'mid_range',
      estimatedPricePerNightInr:
          (json['estimated_price_per_night_inr'] as num?)?.toInt() ?? 0,
      distanceToCenterKm:
          (json['distance_to_center_km'] as num?)?.toDouble() ?? 1.5,
      amenities:
          (json['amenities'] as List?)?.map((e) => e.toString()).toList() ??
              const [],
      providerName: json['provider_name']?.toString() ?? 'Partner Slot',
      bookingRedirectUrl:
          json['booking_redirect_url']?.toString() ?? 'https://www.makemytrip.com',
      imagePath: json['image_path']?.toString() ?? '/images/hotels/hotel-standard.webp',
      ratingNote: json['rating_note']?.toString() ?? '',
      dataStatus: json['data_status']?.toString() ?? 'DEMONSTRATION',
    );
  }
}

class SavedTripModel {
  final String id;
  final String title;
  final String originSlug;
  final String destinationSlug;
  final String departureDate;
  final String? returnDate;
  final int passengers;
  final String status;
  final int estimatedTotalInr;
  final String selectedMode;
  final String notes;

  const SavedTripModel({
    required this.id,
    required this.title,
    required this.originSlug,
    required this.destinationSlug,
    required this.departureDate,
    this.returnDate,
    required this.passengers,
    required this.status,
    required this.estimatedTotalInr,
    required this.selectedMode,
    required this.notes,
  });

  factory SavedTripModel.fromJson(Map<String, dynamic> json) {
    return SavedTripModel(
      id: json['id']?.toString() ?? '',
      title: json['title']?.toString() ?? '',
      originSlug: json['origin_slug']?.toString() ?? '',
      destinationSlug: json['destination_slug']?.toString() ?? '',
      departureDate: json['departure_date']?.toString() ?? '',
      returnDate: json['return_date']?.toString(),
      passengers: (json['passengers'] as num?)?.toInt() ?? 1,
      status: json['status']?.toString() ?? 'upcoming',
      estimatedTotalInr: (json['estimated_total_inr'] as num?)?.toInt() ?? 0,
      selectedMode: json['selected_mode']?.toString() ?? 'train',
      notes: json['notes']?.toString() ?? '',
    );
  }
}
