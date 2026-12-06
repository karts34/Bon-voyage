import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import '../../core/storage/local_storage.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class ItineraryPlannerScreen extends ConsumerStatefulWidget {
  final String destination;
  const ItineraryPlannerScreen({super.key, this.destination = 'chennai'});

  @override
  ConsumerState<ItineraryPlannerScreen> createState() =>
      _ItineraryPlannerScreenState();
}

class _ItineraryPlannerScreenState
    extends ConsumerState<ItineraryPlannerScreen> {
  late String _destination;
  int _days = 3;
  final int _travellers = 1;
  String _style = 'Balanced';
  int _selectedDayIndex = 0;
  bool _loading = true;
  bool _offlineCached = false;
  ItineraryPlanModel? _plan;

  @override
  void initState() {
    super.initState();
    _destination = widget.destination;
    _generate();
  }

  Future<void> _generate() async {
    setState(() {
      _loading = true;
      _offlineCached = false;
    });
    try {
      final res = await ref.read(travelRepositoryProvider).generateItinerary(
            destination: _destination,
            days: _days,
            travellers: _travellers,
            travelStyle: _style,
          );
      if (!mounted) return;
      setState(() {
        _plan = res;
        _selectedDayIndex = 0;
        _loading = false;
      });
    } catch (_) {
      final cachedJson =
          await ref.read(localStorageProvider).getOfflineItineraryJson();
      if (!mounted) return;
      if (cachedJson != null) {
        final decoded =
            (jsonDecode(cachedJson) as Map).cast<String, dynamic>();
        setState(() {
          _plan = ItineraryPlanModel.fromJson(decoded);
          _offlineCached = true;
          _loading = false;
        });
      } else {
        setState(() => _loading = false);
      }
    }
  }

  Future<void> _saveOfflineAndCloud() async {
    if (_plan == null) return;
    await ref
        .read(localStorageProvider)
        .saveOfflineItineraryJson(jsonEncode(_plan!.toJson()));
    try {
      await ref.read(travelRepositoryProvider).saveItinerary(_plan!);
    } catch (_) {}
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
          content: Text('Itinerary saved for offline access & cloud sync.')),
    );
  }

  void _sharePlan() {
    if (_plan == null) return;
    final lines = <String>[
      'BON VOYAGE Itinerary: ${_plan!.title}',
      'Estimated Total: ${FormatUtils.inr(_plan!.totalEstimatedInr)}',
    ];
    for (final d in _plan!.days) {
      lines.add('\nDay ${d.dayNumber} — ${d.theme}');
      for (final item in d.items) {
        lines.add(
            '• ${item.timeSlot}: ${item.title} (${FormatUtils.inr(item.estimatedCostInr)})');
      }
    }
    Share.share(lines.join('\n'));
  }

  void _addCustomStop() {
    if (_plan == null || _plan!.days.isEmpty) return;
    final titleCtrl = TextEditingController();
    final timeCtrl = TextEditingController(text: '05:00 PM');
    final costCtrl = TextEditingController(text: '350');
    AuroraBottomSheet.show(
      context,
      title: 'Add Activity to Day ${_selectedDayIndex + 1}',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AuroraTextField(controller: timeCtrl, label: 'Time Slot'),
          const SizedBox(height: 10),
          AuroraTextField(
              controller: titleCtrl,
              label: 'Activity Title',
              hint: 'Marina Beach Sunset Walk'),
          const SizedBox(height: 10),
          AuroraTextField(
              controller: costCtrl,
              label: 'Estimated Cost (INR)',
              keyboardType: TextInputType.number),
          const SizedBox(height: 16),
          AuroraButton(
            label: 'Add to Day',
            onPressed: () {
              final day = _plan!.days[_selectedDayIndex];
              final newItem = ItineraryDayItem(
                timeSlot: timeCtrl.text,
                title: titleCtrl.text.trim().isEmpty
                    ? 'Local Discovery Walk'
                    : titleCtrl.text.trim(),
                category: 'activity',
                location: _destination,
                estimatedCostInr: int.tryParse(costCtrl.text) ?? 0,
                notes: 'Added by traveller',
              );
              final updatedDays = List<ItineraryDayPlan>.from(_plan!.days);
              final updatedItems = [...day.items, newItem];
              updatedDays[_selectedDayIndex] = ItineraryDayPlan(
                dayNumber: day.dayNumber,
                theme: day.theme,
                estimatedDayCostInr:
                    day.estimatedDayCostInr + newItem.estimatedCostInr,
                items: updatedItems,
              );
              setState(() {
                _plan = ItineraryPlanModel(
                  id: _plan!.id,
                  title: _plan!.title,
                  destinationSlug: _plan!.destinationSlug,
                  daysCount: _plan!.daysCount,
                  travellersCount: _plan!.travellersCount,
                  travelStyle: _plan!.travelStyle,
                  totalEstimatedInr:
                      _plan!.totalEstimatedInr + newItem.estimatedCostInr,
                  days: updatedDays,
                );
              });
              Navigator.pop(context);
            },
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final days = _plan?.days ?? [];
    final activeDay =
        days.isNotEmpty ? days[_selectedDayIndex.clamp(0, days.length - 1)] : null;

    return AuroraScaffold(
      appBar: AuroraAppBar(
        title: 'Itinerary — $_days Days',
        actions: [
          IconButton(
            onPressed: _sharePlan,
            icon: const Icon(Icons.share_outlined, color: AppColors.cyan),
            tooltip: 'Share itinerary',
          ),
        ],
      ),
      body: _loading
          ? const Padding(
              padding: EdgeInsets.all(16),
              child: LoadingSkeleton(count: 3),
            )
          : ListView(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 40),
              children: [
                if (_offlineCached) const OfflineBanner(),
                GlassCard(
                  highlighted: true,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: DropdownButtonFormField<int>(
                              initialValue: _days,
                              decoration:
                                  const InputDecoration(labelText: 'Duration'),
                              items: [1, 2, 3, 5]
                                  .map((d) => DropdownMenuItem(
                                      value: d, child: Text('$d Day(s)')))
                                  .toList(),
                              onChanged: (v) {
                                setState(() => _days = v ?? 3);
                                _generate();
                              },
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: DropdownButtonFormField<String>(
                              initialValue: _style,
                              decoration:
                                  const InputDecoration(labelText: 'Style'),
                              items: ['Budget', 'Balanced', 'Comfort']
                                  .map((s) => DropdownMenuItem(
                                      value: s, child: Text(s)))
                                  .toList(),
                              onChanged: (v) {
                                setState(() => _style = v ?? 'Balanced');
                                _generate();
                              },
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      if (_plan != null)
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Total Estimate: ${FormatUtils.inr(_plan!.totalEstimatedInr)}',
                              style: const TextStyle(
                                color: AppColors.cyan,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const DataStatusBadge(status: 'ESTIMATED'),
                          ],
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                if (days.isNotEmpty) ...[
                  SizedBox(
                    height: 38,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      itemCount: days.length,
                      separatorBuilder: (_, __) => const SizedBox(width: 8),
                      itemBuilder: (_, idx) => ChoiceChip(
                        selected: idx == _selectedDayIndex,
                        label: Text('Day ${days[idx].dayNumber}'),
                        onSelected: (_) =>
                            setState(() => _selectedDayIndex = idx),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
                if (activeDay != null) ...[
                  Text(activeDay.theme, style: AppTypography.heading(size: 16)),
                  const SizedBox(height: 10),
                  ...List.generate(activeDay.items.length, (i) {
                    final item = activeDay.items[i];
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: GlassCard(
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 10, vertical: 6),
                              decoration: BoxDecoration(
                                color: AppColors.bgInput,
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text(
                                item.timeSlot,
                                style: const TextStyle(
                                  color: AppColors.cyan,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 11,
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(item.title,
                                      style: AppTypography.heading(size: 14)),
                                  Text(item.notes,
                                      style: AppTypography.body(
                                          size: 12,
                                          color: AppColors.textMuted)),
                                ],
                              ),
                            ),
                            Text(FormatUtils.inr(item.estimatedCostInr),
                                style: AppTypography.heading(size: 13)),
                          ],
                        ),
                      ),
                    );
                  }),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: SecondaryButton(
                          label: 'Add Stop',
                          icon: Icons.add,
                          expanded: true,
                          onPressed: _addCustomStop,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: AuroraButton(
                          label: 'Save Offline',
                          icon: Icons.download_done,
                          onPressed: _saveOfflineAndCloud,
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
    );
  }
}
