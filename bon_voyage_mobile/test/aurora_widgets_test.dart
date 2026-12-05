import 'package:bon_voyage_mobile/core/theme/app_theme.dart';
import 'package:bon_voyage_mobile/shared/models/travel_models.dart';
import 'package:bon_voyage_mobile/shared/widgets/aurora_assets.dart';
import 'package:bon_voyage_mobile/shared/widgets/aurora_buttons.dart';
import 'package:bon_voyage_mobile/shared/widgets/expense_donut_chart.dart';
import 'package:bon_voyage_mobile/shared/widgets/floating_bottom_nav.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Widget wrap(Widget child) {
    return MaterialApp(
      theme: AppTheme.darkTheme,
      home: Scaffold(body: Center(child: child)),
    );
  }

  testWidgets('AuroraButton renders label and handles tap', (tester) async {
    var tapped = false;
    await tester.pumpWidget(
      wrap(
        AuroraButton(
          label: 'Search All Transport',
          onPressed: () => tapped = true,
        ),
      ),
    );
    expect(find.text('Search All Transport'), findsOneWidget);
    await tester.tap(find.text('Search All Transport'));
    expect(tapped, true);
  });

  testWidgets('FloatingBottomNavigation exposes 5 core tabs and AI center',
      (tester) async {
    var selected = 0;
    await tester.pumpWidget(
      wrap(
        FloatingBottomNavigation(
          currentIndex: 0,
          onTap: (i) => selected = i,
        ),
      ),
    );
    expect(find.text('Home'), findsOneWidget);
    expect(find.text('Compare'), findsOneWidget);
    expect(find.text('AI'), findsOneWidget);
    expect(find.text('My Trips'), findsOneWidget);
    expect(find.text('Profile'), findsOneWidget);

    await tester.tap(find.text('Compare'));
    expect(selected, 1);
  });

  testWidgets('ExpenseDonutChart displays estimated INR center total',
      (tester) async {
    await tester.pumpWidget(
      wrap(
        const ExpenseDonutChart(
          estimatedTotal: 7400,
          items: [
            BudgetExpenseItemModel(
              category: 'Transport',
              amountInr: 400,
              valueSource: 'estimated',
              notes: 'Train',
            ),
            BudgetExpenseItemModel(
              category: 'Accommodation',
              amountInr: 3000,
              valueSource: 'estimated',
              notes: 'Stay',
            ),
          ],
        ),
      ),
    );
    expect(find.textContaining('7,400'), findsOneWidget);
    expect(find.text('Estimated'), findsOneWidget);
  });

  testWidgets('BonVoyageLogo has accessible semantics label', (tester) async {
    await tester.pumpWidget(wrap(const BonVoyageLogo(height: 44)));
    expect(find.bySemanticsLabel('BON VOYAGE official logo'), findsOneWidget);
  });
}
