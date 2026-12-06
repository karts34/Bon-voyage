import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_gradients.dart';
import '../../core/theme/app_typography.dart';
import '../../shared/widgets/aurora_assets.dart';
import '../../shared/widgets/aurora_buttons.dart';
import '../../shared/widgets/aurora_surfaces.dart';
import '../travel/data/travel_repository.dart';

class _ChatMessage {
  final bool isUser;
  final String text;
  final Map<String, dynamic>? structured;
  final String? error;

  const _ChatMessage({
    required this.isUser,
    required this.text,
    this.structured,
    this.error,
  });
}

class AiAssistantScreen extends ConsumerStatefulWidget {
  const AiAssistantScreen({super.key});

  @override
  ConsumerState<AiAssistantScreen> createState() => _AiAssistantScreenState();
}

class _AiAssistantScreenState extends ConsumerState<AiAssistantScreen> {
  final TextEditingController _ctrl = TextEditingController();
  final ScrollController _scroll = ScrollController();
  final List<_ChatMessage> _messages = [
    const _ChatMessage(
      isUser: false,
      text:
          'Where would you like to go? Ask me to compare transport options, plan a budget under ₹5,000, or build a 3-day Tamil Nadu or pan-India itinerary.',
    ),
  ];
  String? _conversationId;
  bool _sending = false;
  List<Map<String, dynamic>> _history = [];

  static const _prompts = [
    'Plan a 3-day trip from Salem to Chennai within ₹8,000',
    'Plan my trip within ₹5,000',
    'Compare train vs bus from Salem to Chennai',
    'Suggest scenic attractions in Ooty & Kodaikanal',
  ];

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  @override
  void dispose() {
    _ctrl.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _loadHistory() async {
    try {
      final list =
          await ref.read(travelRepositoryProvider).listAiConversations();
      if (mounted) setState(() => _history = list);
    } catch (_) {}
  }

  Future<void> _send(String prompt) async {
    final trimmed = prompt.trim();
    if (trimmed.isEmpty || _sending) return;
    _ctrl.clear();
    setState(() {
      _messages.add(_ChatMessage(isUser: true, text: trimmed));
      _sending = true;
    });
    _scrollToBottom();

    try {
      final res = await ref.read(travelRepositoryProvider).aiChat(
            message: trimmed,
            conversationId: _conversationId,
          );
      if (!mounted) return;
      _conversationId = res['conversation_id']?.toString() ?? _conversationId;
      final reply = res['reply']?.toString() ??
          res['response']?.toString() ??
          'Here is a structured BON VOYAGE plan.';
      final structured = res['structured_payload'] is Map
          ? (res['structured_payload'] as Map).cast<String, dynamic>()
          : res['structured_plan'] is Map
              ? (res['structured_plan'] as Map).cast<String, dynamic>()
              : res['structured'] is Map
                  ? (res['structured'] as Map).cast<String, dynamic>()
                  : null;
      setState(() {
        _sending = false;
        _messages.add(_ChatMessage(
          isUser: false,
          text: reply,
          structured: structured,
        ));
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _sending = false;
        _messages.add(_ChatMessage(
          isUser: false,
          text: 'Could not reach BON VOYAGE AI backend.',
          error: e.toString(),
        ));
      });
    }
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(
          _scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 260),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _newConversation() {
    setState(() {
      _conversationId = null;
      _messages
        ..clear()
        ..add(const _ChatMessage(
          isUser: false,
          text: 'Started a fresh BON VOYAGE AI thread. How can I help plan your trip?',
        ));
    });
  }

  void _openHistorySheet() {
    AuroraBottomSheet.show(
      context,
      title: 'Conversation History',
      child: _history.isEmpty
          ? const Text('No past conversations available yet.')
          : Column(
              children: _history
                  .map((c) => ListTile(
                        leading:
                            const Icon(Icons.chat_bubble_outline, color: AppColors.cyan),
                        title: Text(c['title']?.toString() ?? 'Travel Chat'),
                        subtitle: Text(c['updated_at']?.toString() ?? ''),
                        onTap: () {
                          Navigator.pop(context);
                          setState(() => _conversationId = c['id']?.toString());
                        },
                      ))
                  .toList(),
            ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AuroraScaffold(
      appBar: AuroraAppBar(
        title: 'BON VOYAGE AI',
        actions: [
          IconButton(
            onPressed: _openHistorySheet,
            icon: const Icon(Icons.history, color: AppColors.cyan),
            tooltip: 'Conversation history',
          ),
          IconButton(
            onPressed: _newConversation,
            icon: const Icon(Icons.add_comment_outlined,
                color: AppColors.textPrimary),
            tooltip: 'New conversation',
          ),
        ],
      ),
      body: Column(
        children: [
          // Suggested Prompts Strip
          SizedBox(
            height: 44,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              itemCount: _prompts.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (_, idx) => ActionChip(
                backgroundColor: AppColors.bgCard,
                side: const BorderSide(color: AppColors.borderActive),
                label: Text(
                  _prompts[idx],
                  style: const TextStyle(fontSize: 11, color: AppColors.cyan),
                ),
                onPressed: () => _send(_prompts[idx]),
              ),
            ),
          ),

          Expanded(
            child: ListView.builder(
              controller: _scroll,
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
              itemCount: _messages.length + (_sending ? 1 : 0),
              itemBuilder: (_, idx) {
                if (_sending && idx == _messages.length) {
                  return const Padding(
                    padding: EdgeInsets.symmetric(vertical: 8),
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: Row(
                        children: [
                          SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(
                                strokeWidth: 2, color: AppColors.cyan),
                          ),
                          SizedBox(width: 10),
                          Text('BON VOYAGE AI is thinking...'),
                        ],
                      ),
                    ),
                  );
                }
                final msg = _messages[idx];
                if (msg.isUser) {
                  return Align(
                    alignment: Alignment.centerRight,
                    child: Container(
                      margin: const EdgeInsets.only(bottom: 12, left: 48),
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        gradient: AppGradients.primaryButton,
                        borderRadius: BorderRadius.circular(18),
                      ),
                      child: Text(
                        msg.text,
                        style: const TextStyle(
                            color: AppColors.textPrimary, fontSize: 14),
                      ),
                    ),
                  );
                }

                return Padding(
                  padding: const EdgeInsets.only(bottom: 12, right: 24),
                  child: GlassCard(
                    highlighted: msg.structured != null,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(Icons.auto_awesome,
                                size: 16, color: AppColors.cyan),
                            const SizedBox(width: 6),
                            Text('BON VOYAGE AI',
                                style: AppTypography.heading(size: 13)),
                            const Spacer(),
                            IconButton(
                              visualDensity: VisualDensity.compact,
                              icon: const Icon(Icons.copy,
                                  size: 15, color: AppColors.textMuted),
                              onPressed: () {
                                Clipboard.setData(
                                    ClipboardData(text: msg.text));
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(
                                      content: Text('Copied response.')),
                                );
                              },
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(msg.text, style: AppTypography.body(size: 13)),
                        if (msg.structured != null) ...[
                          const SizedBox(height: 10),
                          _StructuredPlanPreview(data: msg.structured!),
                        ],
                        if (msg.error != null) ...[
                          const SizedBox(height: 8),
                          SecondaryButton(
                            label: 'Retry Last Message',
                            icon: Icons.refresh,
                            onPressed: () {
                              final lastUser = _messages
                                  .lastWhere((m) => m.isUser,
                                      orElse: () => const _ChatMessage(
                                          isUser: true, text: 'Hello'))
                                  .text;
                              _send(lastUser);
                            },
                          ),
                        ],
                      ],
                    ),
                  ),
                );
              },
            ),
          ),

          // Input Bar sitting cleanly above FloatingBottomNavigation
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 102),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _ctrl,
                    onSubmitted: _send,
                    decoration: const InputDecoration(
                      hintText: 'Ask anything about travel, budget, or routes...',
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                InkWell(
                  onTap: () => _send(_ctrl.text),
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    height: 48,
                    width: 48,
                    decoration: BoxDecoration(
                      gradient: AppGradients.primaryButton,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child:
                        const Icon(Icons.send_rounded, color: AppColors.textPrimary),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _StructuredPlanPreview extends StatelessWidget {
  final Map<String, dynamic> data;
  const _StructuredPlanPreview({required this.data});

  @override
  Widget build(BuildContext context) {
    final total = (data['estimated_total_inr'] as num?)?.toInt();
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.bgInput,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.borderActive),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (total != null)
            Text(
              'Estimated Total: ${FormatUtils.inr(total)}',
              style: const TextStyle(
                  color: AppColors.cyan,
                  fontWeight: FontWeight.w700,
                  fontSize: 13),
            ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: SecondaryButton(
                  label: 'View Itinerary',
                  expanded: true,
                  onPressed: () => context.push('/itinerary'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: AuroraButton(
                  label: 'Optimize Budget',
                  onPressed: () => context.push('/budget'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
