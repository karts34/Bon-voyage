import 'package:bon_voyage_mobile/core/networking/api_client.dart';
import 'package:bon_voyage_mobile/core/storage/local_storage.dart';
import 'package:bon_voyage_mobile/core/theme/app_theme.dart';
import 'package:bon_voyage_mobile/features/transport_comparison/compare_screen.dart';
import 'package:bon_voyage_mobile/features/travel/data/travel_repository.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:dio/dio.dart';

class _TestStorage extends LocalStorageService {
  @override
  Future<String?> getToken() async => null;

  @override
  Future<List<String>> getRecentSearches() async => [];
}

class _FlakyTravelRepository implements TravelRepository {
  final int failuresBeforeSuccess;
  int attempts = 0;

  _FlakyTravelRepository({this.failuresBeforeSuccess = 1});

  @override
  Future<JourneyComparisonBundle> compareJourneys({
    required String origin,
    required String destination,
    String mode = 'all',
    String sortBy = 'best_overall',
    int passengers = 1,
    int? maxPriceInr,
    String? departureDate,
  }) async {
    attempts++;
    if (attempts <= failuresBeforeSuccess) {
      throw DioException(
        requestOptions: RequestOptions(path: '/journeys/compare'),
        type: DioExceptionType.connectionError,
        message: 'XMLHttpRequest onError callback was called',
      );
    }
    return const JourneyComparisonBundle(
      searchId: 'search-1',
      originSlug: 'salem',
      destinationSlug: 'chennai',
      aiSummaryText: 'Illustrative comparison results.',
      results: [],
    );
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

Widget _app({
  required _FlakyTravelRepository repository,
  required Size size,
  double textScale = 1,
}) {
  final router = GoRouter(
    initialLocation: '/compare',
    routes: [
      GoRoute(path: '/compare', builder: (_, __) => const CompareScreen()),
      GoRoute(
        path: '/search',
        builder: (_, __) => const Scaffold(body: Text('Journey search page')),
      ),
    ],
  );

  final storage = _TestStorage();
  return ProviderScope(
    overrides: [
      localStorageProvider.overrideWithValue(storage),
      apiClientProvider.overrideWithValue(ApiClient(storage)),
      travelRepositoryProvider.overrideWithValue(repository),
    ],
    child: MaterialApp.router(
      theme: AppTheme.darkTheme,
      routerConfig: router,
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(
          size: size,
          textScaler: TextScaler.linear(textScale),
        ),
        child: child!,
      ),
    ),
  );
}

void main() {
  for (final size in [const Size(320, 568), const Size(1280, 720)]) {
    testWidgets('comparison error is responsive at ${size.width} px',
        (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = size;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final repository = _FlakyTravelRepository();

      await tester.pumpWidget(
        _app(repository: repository, size: size),
      );
      await tester.pumpAndSettle();

      expect(find.byType(CompareScreen), findsOneWidget);
      expect(repository.attempts, 1);
      expect(find.text('Transport options could not load'), findsOneWidget);
      expect(find.text('Try Again'), findsOneWidget);
      expect(find.text('Return to Search'), findsOneWidget);
      expect(find.textContaining('DioException'), findsNothing);
      expect(find.textContaining('XMLHttpRequest'), findsNothing);
      expect(find.textContaining('10.0.2.2'), findsNothing);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets('retry requests transport comparison again', (tester) async {
    const size = Size(390, 844);
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final repository = _FlakyTravelRepository(failuresBeforeSuccess: 1);

    await tester.pumpWidget(_app(repository: repository, size: size));
    await tester.pumpAndSettle();
    expect(repository.attempts, 1);

    await tester.tap(find.text('Try Again'));
    await tester.pumpAndSettle();
    expect(repository.attempts, 2);
    expect(find.text('No Matching Options'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('return to search keeps the requested journey', (tester) async {
    const size = Size(390, 844);
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      _app(repository: _FlakyTravelRepository(), size: size),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Return to Search'));
    await tester.pumpAndSettle();
    expect(find.text('Journey search page'), findsOneWidget);
  });
}
