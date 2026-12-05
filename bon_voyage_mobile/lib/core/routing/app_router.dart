import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../features/accommodation/hotel_detail_screen.dart';
import '../../features/accommodation/hotels_screen.dart';
import '../../features/admin/admin_dashboard_screen.dart';
import '../../features/ai_assistant/ai_assistant_screen.dart';
import '../../features/authentication/login_screen.dart';
import '../../features/authentication/recovery_screens.dart';
import '../../features/authentication/register_screen.dart';
import '../../features/booking/booking_summary_screen.dart';
import '../../features/budget_optimizer/budget_optimizer_screen.dart';
import '../../features/dashboard/dashboard_screen.dart';
import '../../features/explore/explore_destinations_screen.dart';
import '../../features/favourites/saved_collections_screen.dart';
import '../../features/home/home_screen.dart';
import '../../features/itinerary/itinerary_planner_screen.dart';
import '../../features/journey_search/journey_search_screen.dart';
import '../../features/live_intelligence/live_status_screen.dart';
import '../../features/my_trips/my_trips_screen.dart';
import '../../features/my_trips/trip_detail_screen.dart';
import '../../features/notifications/notifications_screen.dart';
import '../../features/onboarding/onboarding_screen.dart';
import '../../features/profile/edit_profile_screen.dart';
import '../../features/profile/profile_screen.dart';
import '../../features/route_planner/journey_timeline_screen.dart';
import '../../features/route_planner/route_planner_screen.dart';
import '../../features/settings/settings_screen.dart';
import '../../features/splash/splash_screen.dart';
import '../../features/tourist_guide/attraction_detail_screen.dart';
import '../../features/tourist_guide/tourist_guide_screen.dart';
import '../../features/transport_comparison/compare_screen.dart';
import '../../features/transport_comparison/side_by_side_compare_screen.dart';
import '../../features/transport_comparison/transport_detail_screen.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/floating_bottom_nav.dart';
import '../../shared/widgets/system_screens.dart';

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/splash',
    errorBuilder: (_, __) => const NotFoundScreen(),
    routes: [
      GoRoute(path: '/splash', builder: (_, __) => const SplashScreen()),
      GoRoute(
          path: '/onboarding', builder: (_, __) => const OnboardingScreen()),
      GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/register', builder: (_, __) => const RegisterScreen()),
      GoRoute(
          path: '/forgot-password',
          builder: (_, __) => const ForgotPasswordScreen()),
      GoRoute(
          path: '/reset-password',
          builder: (_, __) => const ResetPasswordScreen()),
      GoRoute(
          path: '/verify-email',
          builder: (_, __) => const EmailVerificationScreen()),

      // Main 5-tab Persistent Shell (Home | Compare | AI | My Trips | Profile)
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) {
          return _AppShell(navigationShell: navigationShell);
        },
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/home', builder: (_, __) => const HomeScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/compare',
                builder: (_, state) {
                  final qp = state.uri.queryParameters;
                  return CompareScreen(
                    origin: qp['origin'] ?? 'salem',
                    destination: qp['destination'] ?? 'chennai',
                    initialMode: qp['mode'] ?? 'all',
                    passengers: int.tryParse(qp['passengers'] ?? '1') ?? 1,
                    maxPrice: int.tryParse(qp['maxPrice'] ?? ''),
                  );
                },
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                  path: '/ai', builder: (_, __) => const AiAssistantScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                  path: '/trips', builder: (_, __) => const MyTripsScreen()),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                  path: '/profile', builder: (_, __) => const ProfileScreen()),
            ],
          ),
        ],
      ),

      // Detail & Feature Sub-Routes
      GoRoute(
        path: '/search',
        builder: (_, state) => JourneySearchScreen(
          initialOrigin: state.uri.queryParameters['origin'] ?? 'Salem',
          initialDestination:
              state.uri.queryParameters['destination'] ?? 'Chennai',
        ),
      ),
      GoRoute(
          path: '/dashboard', builder: (_, __) => const DashboardScreen()),
      GoRoute(
        path: '/compare/detail',
        builder: (_, state) => TransportDetailScreen(
          ranked: state.extra as RankedJourneyModel,
        ),
      ),
      GoRoute(
        path: '/compare/matrix',
        builder: (_, state) => SideBySideCompareScreen(
          options: (state.extra as List<RankedJourneyModel>?) ?? const [],
        ),
      ),
      GoRoute(
        path: '/routes',
        builder: (_, state) => RoutePlannerScreen(
          origin: state.uri.queryParameters['origin'] ?? 'salem',
          destination: state.uri.queryParameters['destination'] ?? 'chennai',
        ),
      ),
      GoRoute(
        path: '/routes/timeline',
        builder: (_, state) => JourneyTimelineScreen(
          route: state.extra as RouteOptionModel,
        ),
      ),
      GoRoute(
          path: '/budget', builder: (_, __) => const BudgetOptimizerScreen()),
      GoRoute(
          path: '/explore',
          builder: (_, __) => const ExploreDestinationsScreen()),
      GoRoute(
        path: '/guide/:slug',
        builder: (_, state) => TouristGuideScreen(
          slug: state.pathParameters['slug'] ?? 'chennai',
        ),
      ),
      GoRoute(
        path: '/guide/attraction/:id',
        builder: (_, state) => AttractionDetailScreen(
          attraction: state.extra as AttractionModel,
        ),
      ),
      GoRoute(
        path: '/hotels',
        builder: (_, state) => HotelsScreen(
          destination: state.uri.queryParameters['destination'] ?? 'chennai',
        ),
      ),
      GoRoute(
        path: '/hotels/:id',
        builder: (_, state) => HotelDetailScreen(
          stay: state.extra as StayModel,
        ),
      ),
      GoRoute(
        path: '/itinerary',
        builder: (_, state) => ItineraryPlannerScreen(
          destination: state.uri.queryParameters['destination'] ?? 'chennai',
        ),
      ),
      GoRoute(
          path: '/live-status', builder: (_, __) => const LiveStatusScreen()),
      GoRoute(
        path: '/booking-summary',
        builder: (_, state) => BookingSummaryScreen(
          option: state.extra as JourneyOptionModel,
        ),
      ),
      GoRoute(
        path: '/trips/:id',
        builder: (_, state) => TripDetailScreen(
          trip: state.extra as SavedTripModel,
        ),
      ),
      GoRoute(
          path: '/favourites',
          builder: (_, __) => const SavedCollectionsScreen()),
      GoRoute(
          path: '/notifications',
          builder: (_, __) => const NotificationsScreen()),
      GoRoute(
          path: '/profile/edit',
          builder: (_, __) => const EditProfileScreen()),
      GoRoute(path: '/settings', builder: (_, __) => const SettingsScreen()),
      GoRoute(path: '/admin', builder: (_, __) => const AdminDashboardScreen()),
      GoRoute(
          path: '/maintenance', builder: (_, __) => const MaintenanceScreen()),
    ],
  );
});

class _AppShell extends StatelessWidget {
  final StatefulNavigationShell navigationShell;
  const _AppShell({required this.navigationShell});

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: navigationShell.currentIndex == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && navigationShell.currentIndex != 0) {
          navigationShell.goBranch(0);
        }
      },
      child: Scaffold(
        extendBody: true,
        body: navigationShell,
        bottomNavigationBar: FloatingBottomNavigation(
          currentIndex: navigationShell.currentIndex,
          onTap: (index) {
            navigationShell.goBranch(
              index,
              initialLocation: index == navigationShell.currentIndex,
            );
          },
        ),
      ),
    );
  }
}
