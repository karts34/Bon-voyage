import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class LiveStatusScreen extends ConsumerStatefulWidget {
  const LiveStatusScreen({super.key});

  @override
  ConsumerState<LiveStatusScreen> createState() => _LiveStatusScreenState();
}

class _LiveStatusScreenState extends ConsumerState<LiveStatusScreen> {
  bool _loading = true;
  String? _error;
  Map<String, dynamic>? _data;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final res = await ref.read(travelRepositoryProvider).getLiveStatus();
      if (!mounted) return;
      setState(() {
        _data = res;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Could not load live provider telemetry: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final providers = (_data?['providers'] as List? ?? [])
        .map((e) => ProviderStatusItem.fromJson((e as Map).cast<String, dynamic>()))
        .toList();

    return AuroraScaffold(
      appBar: AuroraAppBar(
        title: 'Live Travel Intelligence',
        actions: [
          IconButton(
            onPressed: _load,
            icon: const Icon(Icons.refresh, color: AppColors.cyan),
          ),
        ],
      ),
      body: _loading
          ? const Padding(
              padding: EdgeInsets.all(16),
              child: LoadingSkeleton(count: 3),
            )
          : _error != null
              ? Padding(
                  padding: const EdgeInsets.all(16),
                  child: ErrorState(message: _error!, onRetry: _load),
                )
              : ListView(
                  padding: const EdgeInsets.fromLTRB(16, 12, 16, 40),
                  children: [
                    GlassCard(
                      highlighted: true,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          DataStatusBadge(
                              status: _data?['overall_status']?.toString() ??
                                  'NON_LIVE'),
                          const SizedBox(height: 10),
                          Text(
                            'Non-Live Status — Connect authorized providers to enable live travel intelligence.',
                            style: AppTypography.heading(size: 16),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            _data?['notice']?.toString() ??
                                'This section shows illustrative update formats. Last Updated: Demo - Not a live feed.',
                            style: AppTypography.body(size: 12),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    ...providers.map(
                      (p) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: GlassCard(
                          child: Row(
                            children: [
                              const Icon(Icons.hub_outlined,
                                  color: AppColors.cyan),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(p.name,
                                        style: AppTypography.heading(size: 15)),
                                    Text(p.notice,
                                        style: AppTypography.body(
                                            size: 12,
                                            color: AppColors.textMuted)),
                                  ],
                                ),
                              ),
                              DataStatusBadge(status: p.status),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
    );
  }
}
