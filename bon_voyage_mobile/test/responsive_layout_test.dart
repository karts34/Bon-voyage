import 'package:bon_voyage_mobile/core/theme/app_theme.dart';
import 'package:bon_voyage_mobile/features/budget_optimizer/budget_optimizer_screen.dart';
import 'package:bon_voyage_mobile/features/tourist_guide/attraction_detail_screen.dart';
import 'package:bon_voyage_mobile/features/tourist_guide/tourist_guide_screen.dart';
import 'package:bon_voyage_mobile/features/travel/data/travel_repository.dart';
import 'package:bon_voyage_mobile/shared/models/travel_models.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

class _GuideRepository implements TravelRepository {
  @override
  Future<Map<String, dynamic>> getDestinationDetail(String slug) async => {
        'destination': {
          'id': 'chennai',
          'slug': 'chennai',
          'title': 'Chennai',
          'description': 'Beaches, heritage, temples and modern attractions.',
          'image_path': '/images/destinations/chennai.webp',
        },
      };

  @override
  Future<List<AttractionModel>> getAttractions(String destination) async => [
        const AttractionModel(
          id: 'marina',
          name: 'Marina Beach',
          category: 'Beach',
          description:
              'A long city beach with nearby transport, walking paths and local food options.',
          entryFeeNote: 'No verified entry fee available',
          openingHoursNote: 'Open access; check local advisories',
          suggestedDurationMins: 90,
          distanceFromCenterKm: 4.2,
          accessibilityNote: 'Some accessible paths are available',
          nearbyTransport: 'Bus, taxi and local rail',
          imagePath: '/images/attractions/marina-beach.webp',
          dataStatus: 'DEMONSTRATION',
        ),
      ];

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

Widget _screenHarness({
  required Widget child,
  double textScale = 1,
  List<Override> overrides = const [],
}) {
  return ProviderScope(
    overrides: overrides,
    child: MaterialApp(
      theme: AppTheme.darkTheme,
      home: Scaffold(
        extendBody: true,
        body: child,
        bottomNavigationBar: const SizedBox(height: 72),
      ),
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(
          textScaler: TextScaler.linear(textScale),
        ),
        child: child!,
      ),
    ),
  );
}

void _setViewport(WidgetTester tester, Size size) {
  tester.view.devicePixelRatio = 1;
  tester.view.physicalSize = size;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);
}

void main() {
  testWidgets('budget optimizer stays usable at narrow width and large text',
      (tester) async {
    const viewport = Size(320, 568);
    _setViewport(tester, viewport);

    await tester.pumpWidget(
      _screenHarness(
        child: const BudgetOptimizerScreen(),
        textScale: 2,
      ),
    );
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);

    expect(find.text('Total Budget'), findsOneWidget);
    expect(find.byType(Slider), findsOneWidget);
  });

  testWidgets('tourist guide actions stack on narrow accessible layouts',
      (tester) async {
    const viewport = Size(320, 568);
    _setViewport(tester, viewport);

    await tester.pumpWidget(
      _screenHarness(
        child: const TouristGuideScreen(slug: 'chennai'),
        textScale: 2,
        overrides: [
          travelRepositoryProvider.overrideWithValue(_GuideRepository()),
        ],
      ),
    );
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);

    final list = find.byType(ListView);
    await tester.drag(list, const Offset(0, -1200));
    await tester.pumpAndSettle();
    final plan = find.text('Plan Itinerary');
    expect(find.text('Find Stays'), findsOneWidget);
    expect(plan, findsOneWidget);
    expect(tester.getRect(plan).right, lessThanOrEqualTo(viewport.width + 0.5));
    expect(tester.takeException(), isNull);
  });

  testWidgets('attraction details wrap into a vertical layout on mobile',
      (tester) async {
    const viewport = Size(320, 568);
    _setViewport(tester, viewport);
    const attraction = AttractionModel(
      id: 'marina',
      name: 'Marina Beach',
      category: 'Beach',
      description:
          'A long city beach with nearby transport, walking paths and local food options.',
      entryFeeNote: 'No verified entry fee available for this attraction',
      openingHoursNote: 'Open access; check local advisories before travelling',
      suggestedDurationMins: 90,
      distanceFromCenterKm: 4.2,
      accessibilityNote:
          'Some accessible paths are available; conditions can vary by area.',
      nearbyTransport: 'Bus, taxi and local rail connections nearby',
      imagePath: '/images/attractions/marina-beach.webp',
      dataStatus: 'DEMONSTRATION',
    );

    await tester.pumpWidget(
      _screenHarness(
        child: const AttractionDetailScreen(attraction: attraction),
        textScale: 2,
      ),
    );
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);

    final addButton = find.text('Add to Itinerary Notes');
    await tester.scrollUntilVisible(
      addButton,
      500,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    expect(tester.getRect(addButton).right,
        lessThanOrEqualTo(viewport.width + 0.5));
    expect(tester.takeException(), isNull);
  });
}
