import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/localization/locale_provider.dart';
import '../../core/storage/local_storage.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_gradients.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/services/auth_provider.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  String _selectedMode = 'all';
  String _origin = 'Salem';
  String _destination = 'Chennai';
  DateTime _departureDate = DateTime.now().add(const Duration(days: 2));
  int _passengers = 1;
  int? _budgetCeiling;

  List<DestinationModel> _destinations = [];
  List<String> _recentSearches = [];
  bool _loadingDest = true;

  static const _modes = [
    ('all', 'All', Icons.apps_rounded),
    ('train', 'Train', Icons.train_outlined),
    ('bus', 'Bus', Icons.directions_bus_outlined),
    ('flight', 'Flight', Icons.flight_outlined),
    ('metro', 'Metro', Icons.subway_outlined),
    ('taxi', 'Taxi', Icons.local_taxi_outlined),
    ('car', 'Car', Icons.directions_car_outlined),
    ('bike', 'Bike', Icons.two_wheeler_outlined),
  ];

  @override
  void initState() {
    super.initState();
    _loadHomeData();
  }

  Future<void> _loadHomeData() async {
    final repo = ref.read(travelRepositoryProvider);
    final storage = ref.read(localStorageProvider);
    try {
      final dests = await repo.getDestinations();
      final recent = await storage.getRecentSearches();
      if (!mounted) return;
      setState(() {
        _destinations = dests;
        _recentSearches = recent;
        _loadingDest = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loadingDest = false);
    }
  }

  void _swapCities() {
    setState(() {
      final tmp = _origin;
      _origin = _destination;
      _destination = tmp;
    });
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _departureDate,
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );
    if (picked != null) {
      setState(() => _departureDate = picked);
    }
  }

  void _launchCompare() {
    final dateStr =
        '${_departureDate.year}-${_departureDate.month.toString().padLeft(2, '0')}-${_departureDate.day.toString().padLeft(2, '0')}';
    final uri = Uri(
      path: '/compare',
      queryParameters: {
        'origin': _origin.toLowerCase(),
        'destination': _destination.toLowerCase(),
        'mode': _selectedMode,
        'passengers': '$_passengers',
        'date': dateStr,
        if (_budgetCeiling != null) 'maxPrice': '$_budgetCeiling',
      },
    );
    context.go(uri.toString());
  }

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final lang = locale.languageCode;
    final auth = ref.watch(authProvider);
    final onlineAsync = ref.watch(connectivityStatusProvider);
    final isOnline = onlineAsync.valueOrNull ?? true;

    return AuroraScaffold(
      body: RefreshIndicator(
        onRefresh: _loadHomeData,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 110),
          children: [
            // Top bar matching Midnight Aurora 2.0 mobile reference
            Row(
              children: [
                const BonVoyageLogo(height: 36),
                const Spacer(),
                _LanguageChip(
                  current: lang,
                  onSelected: (c) =>
                      ref.read(localeProvider.notifier).setLocale(c),
                ),
                const SizedBox(width: 8),
                IconButton(
                  onPressed: () => context.push('/notifications'),
                  icon: const Icon(Icons.notifications_none_rounded,
                      color: AppColors.textPrimary),
                  tooltip: 'Notifications',
                ),
                GestureDetector(
                  onTap: () =>
                      context.go(auth.isAuthenticated ? '/profile' : '/login'),
                  child: CircleAvatar(
                    radius: 17,
                    backgroundColor: AppColors.bgElevated,
                    child: Text(
                      auth.user?.fullName.isNotEmpty == true
                          ? auth.user!.fullName[0].toUpperCase()
                          : 'G',
                      style: const TextStyle(
                        color: AppColors.cyan,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            if (!isOnline)
              OfflineBanner(onOpenSaved: () => context.push('/itinerary')),
            Text(
              auth.isAuthenticated
                  ? 'Hello, ${auth.user!.fullName.split(' ').first}!'
                  : AppStrings.get(lang, 'hello'),
              style: AppTypography.heading(size: 24),
            ),
            const SizedBox(height: 4),
            Text(
              AppStrings.get(lang, 'subtitle'),
              style: AppTypography.body(size: 13, color: AppColors.textMuted),
            ),
            const SizedBox(height: 14),

            // Cinematic Hero Banner with Multimodal Artwork
            ClipRRect(
              borderRadius: BorderRadius.circular(22),
              child: Container(
                height: 185,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(
                      color: AppColors.borderActive.withValues(alpha: 0.45)),
                ),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    const AuroraAssetImage(
                      webOrAssetPath: 'assets/images/hero/hero-ecosystem.jpg',
                      fit: BoxFit.cover,
                    ),
                    Container(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [
                            AppColors.bgMain.withValues(alpha: 0.35),
                            AppColors.bgMain.withValues(alpha: 0.90),
                          ],
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          const DataStatusBadge(status: 'DEMONSTRATION'),
                          const SizedBox(height: 8),
                          Text(
                            AppStrings.get(lang, 'tagline'),
                            style: AppTypography.heading(size: 21),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            AppStrings.get(lang, 'brand_message'),
                            style: AppTypography.body(
                              size: 12,
                              color: AppColors.cyan,
                              weight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),

            // 8 Transport Mode Selector Chips
            SizedBox(
              height: 42,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: _modes.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (_, i) {
                  final (code, label, icon) = _modes[i];
                  final active = _selectedMode == code;
                  return ChoiceChip(
                    selected: active,
                    onSelected: (_) => setState(() => _selectedMode = code),
                    avatar: Icon(
                      icon,
                      size: 16,
                      color: active
                          ? AppColors.textPrimary
                          : AppColors.cyan,
                    ),
                    label: Text(label),
                    backgroundColor: AppColors.bgCard,
                    selectedColor: AppColors.electricBlue,
                    labelStyle: TextStyle(
                      color: active
                          ? AppColors.textPrimary
                          : AppColors.textSecondary,
                      fontWeight: FontWeight.w600,
                      fontSize: 12,
                    ),
                    side: BorderSide(
                      color: active
                          ? AppColors.borderActive
                          : AppColors.borderDefault,
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 14),

            // Universal Search Card
            GlassCard(
              highlighted: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: _CitySelectorTile(
                          label: AppStrings.get(lang, 'from'),
                          value: _origin,
                          onTap: () => context.push(
                              '/search?origin=$_origin&destination=$_destination'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton(
                        onPressed: _swapCities,
                        style: IconButton.styleFrom(
                          backgroundColor: AppColors.bgInput,
                          side: const BorderSide(color: AppColors.borderActive),
                        ),
                        icon: const Icon(Icons.swap_horiz_rounded,
                            color: AppColors.cyan),
                        tooltip: 'Swap locations',
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _CitySelectorTile(
                          label: AppStrings.get(lang, 'to'),
                          value: _destination,
                          onTap: () => context.push(
                              '/search?origin=$_origin&destination=$_destination'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: _MetaPill(
                          icon: Icons.calendar_today_outlined,
                          label:
                              '${_departureDate.day}/${_departureDate.month}/${_departureDate.year}',
                          onTap: _pickDate,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _MetaPill(
                          icon: Icons.group_outlined,
                          label:
                              '$_passengers ${_passengers == 1 ? 'Traveller' : 'Travellers'}',
                          onTap: () => setState(() =>
                              _passengers = _passengers >= 6 ? 1 : _passengers + 1),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: _MetaPill(
                          icon: Icons.currency_rupee,
                          label: _budgetCeiling == null
                              ? 'Any Budget'
                              : '≤ ${FormatUtils.inr(_budgetCeiling!)}',
                          onTap: () {
                            const opts = [null, 1000, 3000, 5000, 10000];
                            final nextIdx =
                                (opts.indexOf(_budgetCeiling) + 1) % opts.length;
                            setState(() => _budgetCeiling = opts[nextIdx]);
                          },
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  AuroraButton(
                    label: AppStrings.get(lang, 'search_cta'),
                    icon: Icons.search_rounded,
                    onPressed: _launchCompare,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),

            // 8 Quick Service Tiles
            Text('Travel Intelligence Tools',
                style: AppTypography.heading(size: 17)),
            const SizedBox(height: 10),
            GridView.count(
              crossAxisCount: 4,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 8,
              crossAxisSpacing: 8,
              childAspectRatio: 0.92,
              children: [
                _QuickServiceTile(
                  icon: Icons.compare_arrows_rounded,
                  label: 'Compare',
                  onTap: () => context.go('/compare'),
                ),
                _QuickServiceTile(
                  icon: Icons.alt_route_rounded,
                  label: 'Routes',
                  onTap: () => context.push('/routes'),
                ),
                _QuickServiceTile(
                  icon: Icons.auto_awesome,
                  label: 'AI Guide',
                  onTap: () => context.go('/ai'),
                ),
                _QuickServiceTile(
                  icon: Icons.pie_chart_outline_rounded,
                  label: 'Budget',
                  onTap: () => context.push('/budget'),
                ),
                _QuickServiceTile(
                  icon: Icons.museum_outlined,
                  label: 'Guide',
                  onTap: () => context.push('/guide/chennai'),
                ),
                _QuickServiceTile(
                  icon: Icons.hotel_outlined,
                  label: 'Hotels',
                  onTap: () => context.push('/hotels'),
                ),
                _QuickServiceTile(
                  icon: Icons.event_note_outlined,
                  label: 'Itinerary',
                  onTap: () => context.push('/itinerary'),
                ),
                _QuickServiceTile(
                  icon: Icons.sensors_outlined,
                  label: 'Live Status',
                  onTap: () => context.push('/live-status'),
                ),
              ],
            ),
            const SizedBox(height: 18),

            // Explore Destinations Horizontal Carousel
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Explore Destinations',
                    style: AppTypography.heading(size: 17)),
                TextButton(
                  onPressed: () => context.push('/explore'),
                  child: const Text('View All',
                      style: TextStyle(color: AppColors.cyan)),
                ),
              ],
            ),
            const SizedBox(height: 8),
            if (_loadingDest)
              const LoadingSkeleton(count: 1)
            else if (_destinations.isEmpty)
              EmptyState(
                title: 'Destinations Catalog Offline',
                description:
                    'Connect to BON VOYAGE API or tap below to browse Salem → Chennai demo routes.',
                actionLabel: 'Compare Salem → Chennai',
                onAction: _launchCompare,
              )
            else
              SizedBox(
                height: 204,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: _destinations.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 12),
                  itemBuilder: (_, idx) {
                    final d = _destinations[idx];
                    return SizedBox(
                      width: 176,
                      child: GlassCard(
                        padding: EdgeInsets.zero,
                        onTap: () => context.push('/guide/${d.slug}'),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            ClipRRect(
                              borderRadius: const BorderRadius.vertical(
                                  top: Radius.circular(18)),
                              child: AuroraAssetImage(
                                webOrAssetPath: d.imagePath,
                                height: 112,
                                width: double.infinity,
                              ),
                            ),
                            Padding(
                              padding: const EdgeInsets.all(10),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    d.title,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: AppTypography.heading(size: 14),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    d.category,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: AppTypography.body(
                                        size: 11, color: AppColors.textMuted),
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    '~${FormatUtils.inr(d.avgDailyBudgetInr)}/day',
                                    style: const TextStyle(
                                      color: AppColors.cyan,
                                      fontWeight: FontWeight.w700,
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
            const SizedBox(height: 18),

            // Personal Command Center Shortcut + Recent Searches
            GlassCard(
              onTap: () => context.push('/dashboard'),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      gradient: AppGradients.primaryButton,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.dashboard_customize_outlined,
                        color: AppColors.textPrimary),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Personal Travel Hub',
                            style: AppTypography.heading(size: 15)),
                        Text(
                          _recentSearches.isEmpty
                              ? 'View saved routes, favourites & AI suggestions'
                              : 'Recent: ${_recentSearches.take(2).join(', ')}',
                          style: AppTypography.body(
                              size: 12, color: AppColors.textMuted),
                        ),
                      ],
                    ),
                  ),
                  const Icon(Icons.chevron_right, color: AppColors.cyan),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LanguageChip extends StatelessWidget {
  final String current;
  final ValueChanged<String> onSelected;
  const _LanguageChip({required this.current, required this.onSelected});

  @override
  Widget build(BuildContext context) {
    return PopupMenuButton<String>(
      color: AppColors.bgElevated,
      onSelected: onSelected,
      itemBuilder: (_) => const [
        PopupMenuItem(value: 'en', child: Text('English (EN)')),
        PopupMenuItem(value: 'ta', child: Text('தமிழ் (TA)')),
        PopupMenuItem(value: 'hi', child: Text('हिन्दी (HI)')),
      ],
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: AppColors.bgCard,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: AppColors.borderDefault),
        ),
        child: Text(
          current.toUpperCase(),
          style: const TextStyle(
            color: AppColors.cyan,
            fontSize: 12,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
    );
  }
}

class _CitySelectorTile extends StatelessWidget {
  final String label;
  final String value;
  final VoidCallback onTap;

  const _CitySelectorTile({
    required this.label,
    required this.value,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: AppColors.bgInput,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppColors.borderDefault),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label,
                style: AppTypography.body(size: 11, color: AppColors.textMuted)),
            const SizedBox(height: 2),
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: AppTypography.heading(size: 15),
            ),
          ],
        ),
      ),
    );
  }
}

class _MetaPill extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _MetaPill({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
        decoration: BoxDecoration(
          color: AppColors.bgInput,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: AppColors.borderDefault),
        ),
        child: Row(
          children: [
            Icon(icon, size: 14, color: AppColors.cyan),
            const SizedBox(width: 5),
            Expanded(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppTypography.body(size: 11, color: AppColors.textPrimary),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _QuickServiceTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _QuickServiceTile({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GlassCard(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 10),
      radius: 14,
      onTap: onTap,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, color: AppColors.cyan, size: 22),
          const SizedBox(height: 6),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: AppTypography.body(
              size: 11,
              color: AppColors.textPrimary,
              weight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
