import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class SavedCollectionsScreen extends ConsumerStatefulWidget {
  const SavedCollectionsScreen({super.key});

  @override
  ConsumerState<SavedCollectionsScreen> createState() =>
      _SavedCollectionsScreenState();
}

class _SavedCollectionsScreenState
    extends ConsumerState<SavedCollectionsScreen> {
  List<String> _favs = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final list = await ref.read(travelRepositoryProvider).listFavourites();
      if (!mounted) return;
      setState(() {
        _favs = list;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Saved & Favourites'),
      body: _loading
          ? const Padding(
              padding: EdgeInsets.all(16),
              child: LoadingSkeleton(count: 2),
            )
          : _favs.isEmpty
              ? Padding(
                  padding: const EdgeInsets.all(16),
                  child: EmptyState(
                    title: 'No Saved Destinations Yet',
                    description:
                        'Tap the heart icon inside any Destination Guide to save it here.',
                    actionLabel: 'Explore Destinations',
                    onAction: () => context.push('/explore'),
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: _favs.length,
                  itemBuilder: (_, idx) {
                    final slug = _favs[idx];
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: GlassCard(
                        onTap: () => context.push('/guide/$slug'),
                        child: Row(
                          children: [
                            const Icon(Icons.favorite, color: AppColors.error),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Text(slug.toUpperCase(),
                                  style: AppTypography.heading(size: 16)),
                            ),
                            IconButton(
                              onPressed: () async {
                                await ref
                                    .read(travelRepositoryProvider)
                                    .toggleFavourite(slug, add: false);
                                _load();
                              },
                              icon: const Icon(Icons.delete_outline,
                                  color: AppColors.textMuted),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
    );
  }
}
