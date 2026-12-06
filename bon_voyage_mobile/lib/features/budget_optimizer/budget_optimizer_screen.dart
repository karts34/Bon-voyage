import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/models/travel_models.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../../shared/widgets/expense_donut_chart.dart';
import '../travel/data/travel_repository.dart';

class BudgetOptimizerScreen extends ConsumerStatefulWidget {
  const BudgetOptimizerScreen({super.key});

  @override
  ConsumerState<BudgetOptimizerScreen> createState() =>
      _BudgetOptimizerScreenState();
}

class _BudgetOptimizerScreenState extends ConsumerState<BudgetOptimizerScreen> {
  double _totalBudget = 8000;
  int _days = 3;
  int _passengers = 1;
  double _transport = 400;
  double _stay = 3000;
  double _food = 2000;
  double _sightseeing = 1200;
  double _others = 800;

  bool _loading = false;
  BudgetResponseModel? _serverResult;
  String? _statusMsg;

  List<BudgetExpenseItemModel> get _currentItems => [
        BudgetExpenseItemModel(
            category: 'Transport',
            amountInr: _transport.round(),
            valueSource: 'custom',
            notes: 'Intercity + local transfers'),
        BudgetExpenseItemModel(
            category: 'Accommodation',
            amountInr: _stay.round(),
            valueSource: 'custom',
            notes: 'Per-night estimated stays'),
        BudgetExpenseItemModel(
            category: 'Food',
            amountInr: _food.round(),
            valueSource: 'custom',
            notes: 'Local meals'),
        BudgetExpenseItemModel(
            category: 'Sightseeing',
            amountInr: _sightseeing.round(),
            valueSource: 'custom',
            notes: 'Entry tickets & tours'),
        BudgetExpenseItemModel(
            category: 'Others',
            amountInr: _others.round(),
            valueSource: 'custom',
            notes: 'Contingency buffer'),
      ];

  int get _estimatedTotal =>
      (_transport + _stay + _food + _sightseeing + _others).round();
  int get _remaining => _totalBudget.round() - _estimatedTotal;

  Future<void> _optimizeWithAi() async {
    setState(() {
      _loading = true;
      _statusMsg = null;
    });
    try {
      final res = await ref.read(travelRepositoryProvider).optimizeBudget(
            origin: 'salem',
            destination: 'chennai',
            totalBudgetInr: _totalBudget.round(),
            days: _days,
            passengers: _passengers,
          );
      if (!mounted) return;
      setState(() {
        _serverResult = res;
        for (final item in res.items) {
          final c = item.category.toLowerCase();
          if (c.contains('transport')) _transport = item.amountInr.toDouble();
          if (c.contains('accom') || c.contains('stay')) {
            _stay = item.amountInr.toDouble();
          }
          if (c.contains('food')) _food = item.amountInr.toDouble();
          if (c.contains('sight')) _sightseeing = item.amountInr.toDouble();
          if (c.contains('other')) _others = item.amountInr.toDouble();
        }
        _loading = false;
        _statusMsg =
            'AI budget optimization applied for $_days days / $_passengers traveller(s).';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _statusMsg = 'Applied local proportional optimization (offline mode).';
        final ratio = _totalBudget / 8000;
        _transport = (400 * ratio).roundToDouble();
        _stay = (3000 * ratio).roundToDouble();
        _food = (2000 * ratio).roundToDouble();
        _sightseeing = (1200 * ratio).roundToDouble();
        _others = (800 * ratio).roundToDouble();
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final items = _serverResult?.items ?? _currentItems;
    final perPerson = (_estimatedTotal / _passengers).round();
    final dailyCost = (_estimatedTotal / _days).round();

    return AuroraScaffold(
      appBar: const AuroraAppBar(title: 'Smart Budget Optimizer'),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 40),
        children: [
          GlassCard(
            highlighted: true,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                LayoutBuilder(
                  builder: (context, constraints) {
                    final largeText =
                        MediaQuery.textScalerOf(context).scale(1) > 1.25;
                    final compact = constraints.maxWidth < 420 || largeText;
                    final title = Text(
                      'Total Budget',
                      style: AppTypography.body(size: 13),
                    );
                    const status = DataStatusBadge(status: 'ESTIMATED');
                    if (compact) {
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [title, const SizedBox(height: 6), status],
                      );
                    }
                    return Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [title, status],
                    );
                  },
                ),
                const SizedBox(height: 4),
                Text(
                  FormatUtils.inr(_totalBudget.round()),
                  style: AppTypography.price(size: 28, color: AppColors.cyan),
                ),
                Slider(
                  value: _totalBudget,
                  min: 2000,
                  max: 40000,
                  divisions: 38,
                  activeColor: AppColors.cyan,
                  onChanged: (v) => setState(() {
                    _serverResult = null;
                    _totalBudget = v;
                  }),
                ),
                LayoutBuilder(
                  builder: (context, constraints) {
                    final largeText =
                        MediaQuery.textScalerOf(context).scale(1) > 1.25;
                    final compact = constraints.maxWidth < 460 || largeText;
                    final days = DropdownButtonFormField<int>(
                      isExpanded: true,
                      initialValue: _days,
                      decoration: const InputDecoration(labelText: 'Days'),
                      items: [1, 2, 3, 4, 5, 7]
                          .map((d) => DropdownMenuItem(
                              value: d, child: Text('$d days')))
                          .toList(),
                      onChanged: (v) => setState(() => _days = v ?? 3),
                    );
                    final travellers = DropdownButtonFormField<int>(
                      isExpanded: true,
                      initialValue: _passengers,
                      decoration:
                          const InputDecoration(labelText: 'Travellers'),
                      items: [1, 2, 3, 4, 5, 6]
                          .map((p) => DropdownMenuItem(
                              value: p, child: Text('$p person(s)')))
                          .toList(),
                      onChanged: (v) => setState(() => _passengers = v ?? 1),
                    );
                    if (compact) {
                      return Column(
                        children: [
                          days,
                          const SizedBox(height: 10),
                          travellers,
                        ],
                      );
                    }
                    return Row(
                      children: [
                        Expanded(child: days),
                        const SizedBox(width: 10),
                        Expanded(child: travellers),
                      ],
                    );
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // Donut chart card matching Reference Group 04
          GlassCard(
            child: Column(
              children: [
                ExpenseDonutChart(
                  items: items,
                  estimatedTotal: _estimatedTotal,
                ),
                const SizedBox(height: 10),
                Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color:
                        (_remaining >= 0 ? AppColors.success : AppColors.error)
                            .withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: LayoutBuilder(
                    builder: (context, constraints) {
                      final largeText =
                          MediaQuery.textScalerOf(context).scale(1) > 1.25;
                      final compact = constraints.maxWidth < 520 || largeText;
                      final amountLabel = Text(
                        _remaining >= 0
                            ? 'Remaining Budget: ${FormatUtils.inr(_remaining)}'
                            : 'Over Budget by ${FormatUtils.inr(_remaining.abs())}',
                        style: TextStyle(
                          color: _remaining >= 0
                              ? AppColors.success
                              : AppColors.error,
                          fontWeight: FontWeight.w700,
                        ),
                      );
                      final metrics = Wrap(
                        spacing: 14,
                        runSpacing: 4,
                        children: [
                          Text(
                            '${FormatUtils.inr(perPerson)}/pax',
                            style: AppTypography.body(size: 11),
                          ),
                          Text(
                            '${FormatUtils.inr(dailyCost)}/day',
                            style: AppTypography.body(size: 11),
                          ),
                        ],
                      );

                      if (compact) {
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            amountLabel,
                            const SizedBox(height: 6),
                            metrics,
                          ],
                        );
                      }

                      return Row(
                        children: [
                          Expanded(child: amountLabel),
                          const SizedBox(width: 12),
                          metrics,
                        ],
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          GlassCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Adjust Expense Categories',
                    style: AppTypography.heading(size: 16)),
                const SizedBox(height: 10),
                _BudgetSlider(
                  label: 'Transport',
                  value: _transport,
                  max: 12000,
                  onChanged: (v) => setState(() {
                    _serverResult = null;
                    _transport = v;
                  }),
                ),
                _BudgetSlider(
                  label: 'Accommodation',
                  value: _stay,
                  max: 15000,
                  onChanged: (v) => setState(() {
                    _serverResult = null;
                    _stay = v;
                  }),
                ),
                _BudgetSlider(
                  label: 'Food',
                  value: _food,
                  max: 10000,
                  onChanged: (v) => setState(() {
                    _serverResult = null;
                    _food = v;
                  }),
                ),
                _BudgetSlider(
                  label: 'Sightseeing',
                  value: _sightseeing,
                  max: 8000,
                  onChanged: (v) => setState(() {
                    _serverResult = null;
                    _sightseeing = v;
                  }),
                ),
                _BudgetSlider(
                  label: 'Others',
                  value: _others,
                  max: 5000,
                  onChanged: (v) => setState(() {
                    _serverResult = null;
                    _others = v;
                  }),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          if (_statusMsg != null) ...[
            Text(_statusMsg!,
                style: AppTypography.body(size: 12, color: AppColors.cyan)),
            const SizedBox(height: 8),
          ],

          if (_serverResult != null &&
              _serverResult!.savingsSuggestions.isNotEmpty) ...[
            GlassCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Optimization Tips',
                      style: AppTypography.heading(size: 15)),
                  const SizedBox(height: 8),
                  ..._serverResult!.savingsSuggestions.map(
                    (tip) => Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Icon(Icons.check_circle_outline,
                              size: 16, color: AppColors.success),
                          const SizedBox(width: 8),
                          Expanded(
                              child: Text(tip,
                                  style: AppTypography.body(size: 13))),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
          ],

          AuroraButton(
            label: 'Optimize with AI',
            icon: Icons.auto_awesome,
            loading: _loading,
            onPressed: _optimizeWithAi,
          ),
        ],
      ),
    );
  }
}

class _BudgetSlider extends StatelessWidget {
  final String label;
  final double value;
  final double max;
  final ValueChanged<double> onChanged;

  const _BudgetSlider({
    required this.label,
    required this.value,
    required this.max,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(label, style: AppTypography.body(size: 13)),
            Text(
              FormatUtils.inr(value.round()),
              style: const TextStyle(
                  color: AppColors.cyan, fontWeight: FontWeight.w700),
            ),
          ],
        ),
        Slider(
          value: value.clamp(0, max),
          min: 0,
          max: max,
          divisions: 20,
          activeColor: AppColors.electricBlue,
          onChanged: onChanged,
        ),
      ],
    );
  }
}
