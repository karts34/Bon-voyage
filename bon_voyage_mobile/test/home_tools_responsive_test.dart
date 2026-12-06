import 'package:bon_voyage_mobile/core/theme/app_theme.dart';
import 'package:bon_voyage_mobile/features/home/home_screen.dart';
import 'package:bon_voyage_mobile/shared/widgets/aurora_assets.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

Widget _app(
    {required double width, required double height, double textScale = 1}) {
  final router = GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(
        path: '/',
        builder: (_, __) => const Scaffold(
          body: SingleChildScrollView(
            padding: EdgeInsets.all(16),
            child: TravelIntelligenceToolsSection(),
          ),
        ),
      ),
      for (final path in [
        '/compare',
        '/routes',
        '/ai',
        '/budget',
        '/guide/:slug',
        '/hotels',
        '/itinerary',
        '/live-status',
      ])
        GoRoute(
          path: path,
          builder: (_, __) => Scaffold(body: Center(child: Text(path))),
        ),
    ],
  );

  return MaterialApp.router(
    theme: AppTheme.darkTheme,
    routerConfig: router,
    builder: (context, child) => MediaQuery(
      data: MediaQuery.of(context).copyWith(
        size: Size(width, height),
        textScaler: TextScaler.linear(textScale),
      ),
      child: child!,
    ),
  );
}

void main() {
  for (final size in [
    const Size(320, 568),
    const Size(390, 844),
    const Size(768, 1024),
    const Size(1024, 600),
    const Size(1280, 720),
    const Size(1920, 1080),
  ]) {
    testWidgets('Travel Intelligence cards fit ${size.width} × ${size.height}',
        (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = size;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      await tester.pumpWidget(
        _app(width: size.width, height: size.height),
      );
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
          find.text('Travel Intelligence Tools'), 250,
          scrollable: find.byType(Scrollable).first);
      await tester.pumpAndSettle();

      final compare = find.text('Compare');
      final routes = find.text('Routes');
      final ai = find.text('AI Guide');
      final budget = find.text('Budget');
      final guide = find.text('Guide');
      final hotels = find.text('Hotels');
      final itinerary = find.text('Itinerary');
      final live = find.text('Live Status');
      for (final finder in [
        compare,
        routes,
        ai,
        budget,
        guide,
        hotels,
        itinerary,
        live,
      ]) {
        expect(finder, findsOneWidget);
      }

      final compareRect = tester.getRect(compare);
      final routesRect = tester.getRect(routes);
      final aiRect = tester.getRect(ai);
      final budgetRect = tester.getRect(budget);
      if (size.width >= 900) {
        expect(routesRect.top, closeTo(compareRect.top, 1));
        expect(aiRect.top, closeTo(compareRect.top, 1));
        expect(budgetRect.top, closeTo(compareRect.top, 1));
        expect(tester.getRect(guide).top, greaterThan(compareRect.top));
      } else {
        expect(routesRect.top, closeTo(compareRect.top, 1));
        expect(aiRect.top, greaterThan(compareRect.top));
        expect(budgetRect.top, closeTo(aiRect.top, 1));
      }

      expect(find.byType(AuroraAssetImage), findsAtLeastNWidgets(8));
      final layoutError = tester.takeException();
      expect(
        layoutError,
        isNull,
        reason: layoutError is FlutterError
            ? layoutError.toStringDeep()
            : layoutError.toString(),
      );
      await tester.pumpWidget(const SizedBox.shrink());
    });
  }

  testWidgets('Travel Intelligence cards remain usable with larger text',
      (tester) async {
    const size = Size(320, 568);
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      _app(width: size.width, height: size.height, textScale: 1.5),
    );
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('Travel Intelligence Tools'), 250,
        scrollable: find.byType(Scrollable).first);
    await tester.pumpAndSettle();
    expect(find.text('Compare'), findsOneWidget);
    expect(find.text('Live Status'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('a whole tool card remains clickable to its original route',
      (tester) async {
    const size = Size(1280, 900);
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(_app(width: size.width, height: size.height));
    await tester.pumpAndSettle();
    final routesCard = find
        .ancestor(
          of: find.text('Routes'),
          matching: find.byType(InkWell),
        )
        .first;
    final cardRect = tester.getRect(routesCard);
    await tester.tapAt(
      Offset(cardRect.center.dx, cardRect.top + cardRect.height * 0.25),
    );
    await tester.pumpAndSettle();
    expect(find.text('/routes'), findsOneWidget);
  });
}
