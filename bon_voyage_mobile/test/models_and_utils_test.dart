import 'package:bon_voyage_mobile/core/localization/locale_provider.dart';
import 'package:bon_voyage_mobile/shared/models/travel_models.dart';
import 'package:bon_voyage_mobile/shared/widgets/aurora_assets.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('Travel models serialization', () {
    test('JourneyOptionModel parses Salem to Chennai fields', () {
      final option = JourneyOptionModel.fromJson({
        'id': 'j-1',
        'mode_code': 'train',
        'mode_label': 'Train',
        'provider_name': 'IRCTC Rail',
        'service_name': 'Yercaud Express',
        'origin_slug': 'salem',
        'origin_name': 'Salem',
        'destination_slug': 'chennai',
        'destination_name': 'Chennai',
        'duration_mins': 330,
        'price_min_inr': 180,
        'price_max_inr': 400,
        'transfers_count': 0,
        'data_status': 'DEMONSTRATION',
      });

      expect(option.id, 'j-1');
      expect(option.modeCode, 'train');
      expect(option.durationMins, 330);
      expect(option.priceMinInr, 180);
      expect(option.dataStatus, 'DEMONSTRATION');
    });

    test('BudgetResponseModel parses totals and suggestions', () {
      final budget = BudgetResponseModel.fromJson({
        'total_budget_inr': 8000,
        'estimated_total_inr': 7400,
        'remaining_budget_inr': 600,
        'per_person_inr': 7400,
        'within_budget': true,
        'items': [
          {
            'category': 'Transport',
            'amount_inr': 400,
            'value_source': 'estimated',
            'notes': 'Train',
          }
        ],
        'savings_suggestions': ['Book early for lower fares.'],
      });

      expect(budget.withinBudget, true);
      expect(budget.remainingBudgetInr, 600);
      expect(budget.items.length, 1);
      expect(budget.savingsSuggestions.first, contains('Book early'));
    });
  });

  group('Formatting and Localization', () {
    test('FormatUtils formats INR and durations cleanly', () {
      expect(FormatUtils.inr(7400), contains('7,400'));
      expect(FormatUtils.duration(330), '5h 30m');
      expect(FormatUtils.duration(45), '45m');
      expect(FormatUtils.duration(120), '2h');
    });

    test('AppStrings returns EN, TA, and HI copy with EN fallback', () {
      expect(AppStrings.get('en', 'tagline'), 'One Journey. Every Possibility.');
      expect(AppStrings.get('ta', 'nav_home'), 'முகப்பு');
      expect(AppStrings.get('hi', 'nav_home'), 'होम');
      expect(AppStrings.get('fr', 'tagline'), 'One Journey. Every Possibility.');
    });
  });
}
