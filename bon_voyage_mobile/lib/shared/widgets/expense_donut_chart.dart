import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_typography.dart';
import '../models/travel_models.dart';
import 'aurora_assets.dart';

class ExpenseDonutChart extends StatelessWidget {
  final List<BudgetExpenseItemModel> items;
  final int estimatedTotal;

  const ExpenseDonutChart({
    super.key,
    required this.items,
    required this.estimatedTotal,
  });

  static const List<Color> _palette = [
    AppColors.electricBlue,
    AppColors.auroraViolet,
    AppColors.cyan,
    AppColors.purpleGlow,
    AppColors.neonBlue,
    AppColors.neonCyan,
    AppColors.warning,
    AppColors.success,
  ];

  @override
  Widget build(BuildContext context) {
    final nonZero = items.where((i) => i.amountInr > 0).toList();
    return SizedBox(
      height: 220,
      child: Stack(
        alignment: Alignment.center,
        children: [
          PieChart(
            PieChartData(
              centerSpaceRadius: 62,
              sectionsSpace: 3,
              sections: List.generate(nonZero.length, (i) {
                final item = nonZero[i];
                return PieChartSectionData(
                  value: item.amountInr.toDouble(),
                  color: _palette[i % _palette.length],
                  radius: 28,
                  showTitle: false,
                );
              }),
            ),
          ),
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                FormatUtils.inr(estimatedTotal),
                style: AppTypography.price(size: 22, color: AppColors.textPrimary),
              ),
              Text(
                'Estimated',
                style: AppTypography.body(size: 11, color: AppColors.textMuted),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
