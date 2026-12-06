import 'package:bon_voyage_mobile/core/networking/api_client.dart';
import 'package:bon_voyage_mobile/core/storage/local_storage.dart';
import 'package:bon_voyage_mobile/core/theme/app_theme.dart';
import 'package:bon_voyage_mobile/features/authentication/login_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

class _TestStorage extends LocalStorageService {
  @override
  Future<String?> getToken() async => null;

  @override
  Future<List<String>> getRecentSearches() async => [];
}

Widget _app({required Size size, double textScale = 1}) {
  final storage = _TestStorage();
  final router = GoRouter(
    initialLocation: '/login',
    routes: [
      GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
      GoRoute(
        path: '/forgot-password',
        builder: (_, __) => const Scaffold(body: Text('Password recovery')),
      ),
      GoRoute(
        path: '/register',
        builder: (_, __) => const Scaffold(body: Text('Registration page')),
      ),
      GoRoute(
        path: '/home',
        builder: (_, __) => const Scaffold(body: Text('Guest home')),
      ),
    ],
  );
  return ProviderScope(
    overrides: [
      localStorageProvider.overrideWithValue(storage),
      apiClientProvider.overrideWithValue(ApiClient(storage)),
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
  const sizes = [
    Size(320, 568),
    Size(360, 640),
    Size(390, 844),
    Size(430, 932),
    Size(768, 1024),
    Size(1024, 600),
    Size(1280, 720),
    Size(1920, 1080),
  ];

  for (final size in sizes) {
    testWidgets('login page fits ${size.width} × ${size.height}',
        (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = size;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      await tester.pumpWidget(_app(size: size));
      await tester.pumpAndSettle();

      expect(find.text('Welcome Back'), findsOneWidget);
      expect(find.text('Sign in to continue your journeys.'), findsOneWidget);
      expect(find.text('Email'), findsOneWidget);
      expect(find.text('Password'), findsOneWidget);
      expect(find.text('Login'), findsOneWidget);
      expect(find.text('Continue as Guest'), findsOneWidget);
      expect(find.text('Forgot Password?'), findsOneWidget);
      expect(find.text('Sign Up'), findsOneWidget);
      expect(
        find.bySemanticsLabel('BON VOYAGE official Earth logo'),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets('login controls remain scrollable with keyboard and large text',
      (tester) async {
    const size = Size(320, 568);
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    tester.view.viewInsets = const FakeViewPadding(bottom: 300);
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(tester.view.resetViewInsets);

    await tester.pumpWidget(_app(size: size, textScale: 1.5));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Continue as Guest'));
    await tester.pumpAndSettle();

    expect(find.text('Continue as Guest'), findsOneWidget);
    expect(tester.getRect(find.text('Continue as Guest')).bottom,
        lessThanOrEqualTo(size.height));
    expect(tester.takeException(), isNull);
  });

  testWidgets('guest action keeps its existing home navigation',
      (tester) async {
    const size = Size(390, 844);
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = size;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(_app(size: size));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Continue as Guest'));
    await tester.pumpAndSettle();

    expect(find.text('Guest home'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  for (final entry in [
    (name: 'mobile', size: const Size(390, 844)),
    (name: 'desktop', size: const Size(1440, 900)),
  ]) {
    testWidgets('captures the ${entry.name} login screen', (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = entry.size;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      await tester.pumpWidget(_app(size: entry.size));
      await tester.pumpAndSettle();
      await expectLater(
        find.byType(LoginScreen),
        matchesGoldenFile('goldens/login-${entry.name}.png'),
      );
      expect(tester.takeException(), isNull);
    });
  }
}
