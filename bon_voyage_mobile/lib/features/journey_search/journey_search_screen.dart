import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class JourneySearchScreen extends ConsumerStatefulWidget {
  final String initialOrigin;
  final String initialDestination;

  const JourneySearchScreen({
    super.key,
    this.initialOrigin = 'Salem',
    this.initialDestination = 'Chennai',
  });

  @override
  ConsumerState<JourneySearchScreen> createState() =>
      _JourneySearchScreenState();
}

class _JourneySearchScreenState extends ConsumerState<JourneySearchScreen> {
  late TextEditingController _originCtrl;
  late TextEditingController _destCtrl;
  bool _roundTrip = false;
  DateTime _departDate = DateTime.now().add(const Duration(days: 2));
  DateTime? _returnDate;
  int _passengers = 1;
  int? _maxBudget;
  List<LocationModel> _suggestions = [];
  bool _editingOrigin = true;
  bool _locating = false;
  String? _locationStatus;

  static const _fallbackCities = [
    LocationModel(
        slug: 'salem',
        name: 'Salem',
        state: 'Tamil Nadu',
        latitude: 11.6643,
        longitude: 78.1460),
    LocationModel(
        slug: 'chennai',
        name: 'Chennai',
        state: 'Tamil Nadu',
        latitude: 13.0827,
        longitude: 80.2707),
    LocationModel(
        slug: 'bengaluru',
        name: 'Bengaluru',
        state: 'Karnataka',
        latitude: 12.9716,
        longitude: 77.5946),
    LocationModel(
        slug: 'coimbatore',
        name: 'Coimbatore',
        state: 'Tamil Nadu',
        latitude: 11.0168,
        longitude: 76.9558),
    LocationModel(
        slug: 'madurai',
        name: 'Madurai',
        state: 'Tamil Nadu',
        latitude: 9.9252,
        longitude: 78.1198),
    LocationModel(
        slug: 'ooty',
        name: 'Ooty',
        state: 'Tamil Nadu',
        latitude: 11.4102,
        longitude: 76.6950),
    LocationModel(
        slug: 'kodaikanal',
        name: 'Kodaikanal',
        state: 'Tamil Nadu',
        latitude: 10.2381,
        longitude: 77.4892),
    LocationModel(
        slug: 'delhi',
        name: 'Delhi',
        state: 'Delhi',
        latitude: 28.6139,
        longitude: 77.2090),
  ];

  @override
  void initState() {
    super.initState();
    _originCtrl = TextEditingController(text: widget.initialOrigin);
    _destCtrl = TextEditingController(text: widget.initialDestination);
    _suggestions = _fallbackCities;
  }

  @override
  void dispose() {
    _originCtrl.dispose();
    _destCtrl.dispose();
    super.dispose();
  }

  Future<void> _queryLocations(String q) async {
    try {
      final list = await ref.read(travelRepositoryProvider).searchLocations(q);
      if (mounted && list.isNotEmpty) {
        setState(() => _suggestions = list);
      }
    } catch (_) {
      final lower = q.trim().toLowerCase();
      setState(() {
        _suggestions = _fallbackCities
            .where((c) =>
                c.name.toLowerCase().contains(lower) ||
                c.state.toLowerCase().contains(lower))
            .toList();
      });
    }
  }

  Future<void> _detectCurrentLocation() async {
    setState(() {
      _locating = true;
      _locationStatus = null;
    });
    try {
      final serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        setState(() {
          _locating = false;
          _locationStatus = 'Enable device GPS/Location services to detect origin.';
        });
        return;
      }
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) {
        perm = await Geolocator.requestPermission();
      }
      if (perm == LocationPermission.denied ||
          perm == LocationPermission.deniedForever) {
        setState(() {
          _locating = false;
          _locationStatus = 'Location permission denied. Select a city manually.';
        });
        return;
      }
      final pos = await Geolocator.getCurrentPosition();
      LocationModel nearest = _fallbackCities.first;
      double bestDist = double.infinity;
      for (final city in _fallbackCities) {
        final d = Geolocator.distanceBetween(
            pos.latitude, pos.longitude, city.latitude, city.longitude);
        if (d < bestDist) {
          bestDist = d;
          nearest = city;
        }
      }
      setState(() {
        _originCtrl.text = nearest.name;
        _locating = false;
        _locationStatus =
            'Nearest supported hub selected: ${nearest.name} (${(bestDist / 1000).toStringAsFixed(0)} km away)';
      });
    } catch (e) {
      setState(() {
        _locating = false;
        _locationStatus = 'Could not resolve GPS location: $e';
      });
    }
  }

  void _searchNow() {
    final origin = _originCtrl.text.trim().isEmpty ? 'Salem' : _originCtrl.text.trim();
    final dest = _destCtrl.text.trim().isEmpty ? 'Chennai' : _destCtrl.text.trim();
    final uri = Uri(
      path: '/compare',
      queryParameters: {
        'origin': origin.toLowerCase(),
        'destination': dest.toLowerCase(),
        'passengers': '$_passengers',
        if (_maxBudget != null) 'maxPrice': '$_maxBudget',
      },
    );
    context.go(uri.toString());
  }

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Search Journey'),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          GlassCard(
            highlighted: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    ChoiceChip(
                      selected: !_roundTrip,
                      label: const Text('One-Way'),
                      onSelected: (_) => setState(() => _roundTrip = false),
                    ),
                    const SizedBox(width: 8),
                    ChoiceChip(
                      selected: _roundTrip,
                      label: const Text('Round-Trip'),
                      onSelected: (_) => setState(() {
                        _roundTrip = true;
                        _returnDate ??= _departDate.add(const Duration(days: 3));
                      }),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Focus(
                  onFocusChange: (has) {
                    if (has) setState(() => _editingOrigin = true);
                  },
                  child: AuroraTextField(
                    controller: _originCtrl,
                    label: 'Origin City',
                    hint: 'Salem',
                    prefixIcon: Icons.my_location,
                    suffixIcon: IconButton(
                      onPressed: _locating ? null : _detectCurrentLocation,
                      tooltip: 'Use Current Location',
                      icon: _locating
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Icon(Icons.gps_fixed,
                              color: AppColors.cyan, size: 18),
                    ),
                    onChanged: (v) {
                      _editingOrigin = true;
                      _queryLocations(v);
                    },
                  ),
                ),
                if (_locationStatus != null) ...[
                  const SizedBox(height: 6),
                  Text(
                    _locationStatus!,
                    style: AppTypography.body(size: 12, color: AppColors.cyan),
                  ),
                ],
                const SizedBox(height: 12),
                Focus(
                  onFocusChange: (has) {
                    if (has) setState(() => _editingOrigin = false);
                  },
                  child: AuroraTextField(
                    controller: _destCtrl,
                    label: 'Destination City',
                    hint: 'Chennai',
                    prefixIcon: Icons.place_outlined,
                    suffixIcon: IconButton(
                      onPressed: () {
                        final tmp = _originCtrl.text;
                        _originCtrl.text = _destCtrl.text;
                        _destCtrl.text = tmp;
                      },
                      icon: const Icon(Icons.swap_vert, color: AppColors.cyan),
                    ),
                    onChanged: (v) {
                      _editingOrigin = false;
                      _queryLocations(v);
                    },
                  ),
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: SecondaryButton(
                        label:
                            'Depart: ${_departDate.day}/${_departDate.month}/${_departDate.year}',
                        icon: Icons.calendar_today,
                        expanded: true,
                        onPressed: () async {
                          final picked = await showDatePicker(
                            context: context,
                            initialDate: _departDate,
                            firstDate: DateTime.now(),
                            lastDate:
                                DateTime.now().add(const Duration(days: 365)),
                          );
                          if (picked != null) {
                            setState(() => _departDate = picked);
                          }
                        },
                      ),
                    ),
                    if (_roundTrip) ...[
                      const SizedBox(width: 8),
                      Expanded(
                        child: SecondaryButton(
                          label:
                              'Return: ${(_returnDate ?? _departDate).day}/${(_returnDate ?? _departDate).month}',
                          icon: Icons.event,
                          expanded: true,
                          onPressed: () async {
                            final picked = await showDatePicker(
                              context: context,
                              initialDate: _returnDate ?? _departDate,
                              firstDate: _departDate,
                              lastDate:
                                  DateTime.now().add(const Duration(days: 365)),
                            );
                            if (picked != null) {
                              setState(() => _returnDate = picked);
                            }
                          },
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Travellers: $_passengers',
                        style: AppTypography.body(size: 14)),
                    Row(
                      children: [
                        IconButton(
                          onPressed: _passengers > 1
                              ? () => setState(() => _passengers--)
                              : null,
                          icon: const Icon(Icons.remove_circle_outline),
                        ),
                        IconButton(
                          onPressed: _passengers < 9
                              ? () => setState(() => _passengers++)
                              : null,
                          icon: const Icon(Icons.add_circle_outline,
                              color: AppColors.cyan),
                        ),
                      ],
                    ),
                  ],
                ),
                Wrap(
                  spacing: 8,
                  children: [null, 1000, 3000, 5000, 8000].map((cap) {
                    return ChoiceChip(
                      selected: _maxBudget == cap,
                      label: Text(cap == null ? 'All Prices' : '≤ ${FormatUtils.inr(cap)}'),
                      onSelected: (_) => setState(() => _maxBudget = cap),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 16),
                AuroraButton(
                  label: 'Compare All Transport',
                  icon: Icons.search_rounded,
                  onPressed: _searchNow,
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          Text(
            _editingOrigin ? 'Suggested Origin Hubs' : 'Suggested Destinations',
            style: AppTypography.heading(size: 16),
          ),
          const SizedBox(height: 8),
          ..._suggestions.map(
            (loc) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: const Icon(Icons.location_city, color: AppColors.cyan),
                title: Text(loc.name, style: AppTypography.heading(size: 15)),
                subtitle: Text(loc.state,
                    style: AppTypography.body(
                        size: 12, color: AppColors.textMuted)),
                trailing: const Icon(Icons.north_west,
                    size: 16, color: AppColors.textMuted),
                onTap: () {
                  setState(() {
                    if (_editingOrigin) {
                      _originCtrl.text = loc.name;
                    } else {
                      _destCtrl.text = loc.name;
                    }
                  });
                },
              ),
            ),
          ),
        ],
      ),
    );
  }
}
