import 'package:bon_voyage_mobile/core/theme/app_theme.dart';
import 'package:bon_voyage_mobile/features/onboarding/onboarding_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

const _titles = [
  'All Transport Options',
  'Plan Smart Routes',
  'AI Travel Assistant',
  'Explore Destinations',
];

const _subtitles = [
  'One search compares Trains, Buses, Flights, Metro, Taxis, Cars, Auto, Ferry, and Bike options with transparent INR estimates.',
  'Visualize direct and multimodal corridors across Train + Metro and Bus + Auto with dark interactive route maps.',
  'Ask BON VOYAGE AI in English, Tamil, or Hindi to build trip plans and optimize every rupee of your budget.',
  'Discover curated hill stations, heritage temples, beaches, hotels, and day-by-day itineraries across India.',
];

Widget _app({required double textScale}) {
  return ProviderScope(
    child: MaterialApp(
      theme: AppTheme.darkTheme,
      home: const OnboardingScreen(),
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(
          textScaler: TextScaler.linear(textScale),
        ),
        child: child!,
      ),
    ),
  );
}

void _expectInside(Finder finder, WidgetTester tester, Size viewport) {
  final rect = tester.getRect(finder);
  expect(rect.left, greaterThanOrEqualTo(0));
  expect(rect.top, greaterThanOrEqualTo(0));
  expect(rect.right, lessThanOrEqualTo(viewport.width + 0.5));
  expect(rect.bottom, lessThanOrEqualTo(viewport.height + 0.5));
}

void main() {
  const viewports = <Size>[
    Size(320, 568),
    Size(360, 640),
    Size(390, 844),
    Size(412, 915),
    Size(430, 932),
    Size(768, 1024),
    Size(1024, 600),
    Size(1280, 720),
    Size(1920, 1080),
    Size(844, 390),
    Size(932, 430),
  ];

  for (final viewport in viewports) {
    testWidgets(
      'onboarding fits ${viewport.width.toInt()}x${viewport.height.toInt()} and keeps controls reachable',
      (tester) async {
        tester.view.devicePixelRatio = 1;
        tester.view.physicalSize = viewport;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        await tester.pumpWidget(_app(textScale: 1));
        await tester.pumpAndSettle();

        for (var page = 0; page < _titles.length; page++) {
          expect(find.text(_titles[page]), findsOneWidget);
          expect(find.text(_subtitles[page]), findsOneWidget);
          expect(tester.takeException(), isNull);

          if (page < _titles.length - 1) {
            _expectInside(find.text('Next'), tester, viewport);
            await tester.tap(find.text('Next'));
            await tester.pumpAndSettle();
          }
        }

        _expectInside(find.text('Skip'), tester, viewport);
        _expectInside(find.text('Get Started — Sign In'), tester, viewport);
        _expectInside(find.text('Continue as Guest'), tester, viewport);
        expect(find.bySemanticsLabel('Onboarding page 4 of 4'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );
  }

  testWidgets('onboarding text remains readable at larger accessibility scale',
      (tester) async {
    const viewport = Size(320, 568);
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = viewport;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(_app(textScale: 2));
    await tester.pumpAndSettle();
    expect(find.text(_titles.first), findsOneWidget);
    expect(find.text(_subtitles.first), findsOneWidget);
    expect(tester.takeException(), isNull);

    // Long copy scrolls within the page viewport while the page controls stay fixed.
    await tester.ensureVisible(find.text(_subtitles.first));
    await tester.pumpAndSettle();
    _expectInside(find.text('Skip'), tester, viewport);
    _expectInside(find.text('Next'), tester, viewport);
    expect(tester.takeException(), isNull);
  });
}
