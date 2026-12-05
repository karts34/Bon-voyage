import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../core/theme/app_colors.dart';
import '../../core/theme/app_gradients.dart';
import '../models/travel_models.dart';

class DarkRouteMap extends StatefulWidget {
  final List<RouteOptionModel> routes;
  final String? selectedRouteId;

  const DarkRouteMap({
    super.key,
    required this.routes,
    this.selectedRouteId,
  });

  @override
  State<DarkRouteMap> createState() => _DarkRouteMapState();
}

class _DarkRouteMapState extends State<DarkRouteMap> {
  double _zoom = 1.0;

  @override
  Widget build(BuildContext context) {
    final active = widget.routes.firstWhere(
      (r) => r.id == widget.selectedRouteId,
      orElse: () => widget.routes.first,
    );

    return ClipRRect(
      borderRadius: BorderRadius.circular(20),
      child: Container(
        decoration: BoxDecoration(
          gradient: AppGradients.hero,
          border: Border.all(color: AppColors.borderDefault),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Stack(
          children: [
            Transform.scale(
              scale: _zoom,
              child: CustomPaint(
                painter: _AuroraMapPainter(
                  routes: widget.routes,
                  activeRoute: active,
                ),
                size: Size.infinite,
              ),
            ),
            // Top-right Zoom & Recenter controls
            Positioned(
              top: 12,
              right: 12,
              child: Column(
                children: [
                  _MapCtrlButton(
                    icon: Icons.add,
                    tooltip: 'Zoom in',
                    onTap: () => setState(() => _zoom = math.min(1.8, _zoom + 0.2)),
                  ),
                  const SizedBox(height: 6),
                  _MapCtrlButton(
                    icon: Icons.remove,
                    tooltip: 'Zoom out',
                    onTap: () => setState(() => _zoom = math.max(0.8, _zoom - 0.2)),
                  ),
                  const SizedBox(height: 6),
                  _MapCtrlButton(
                    icon: Icons.my_location,
                    tooltip: 'Recenter',
                    onTap: () => setState(() => _zoom = 1.0),
                  ),
                ],
              ),
            ),
            // Bottom Legend
            Positioned(
              left: 12,
              right: 12,
              bottom: 12,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: AppColors.bgMain.withValues(alpha: 0.88),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: AppColors.borderDefault),
                ),
                child: const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _LegendItem(color: AppColors.electricBlue, label: 'Primary'),
                    _LegendItem(color: AppColors.auroraViolet, label: 'Alternative'),
                    _LegendItem(color: AppColors.cyan, label: 'Destination'),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MapCtrlButton extends StatelessWidget {
  final IconData icon;
  final String tooltip;
  final VoidCallback onTap;

  const _MapCtrlButton({
    required this.icon,
    required this.tooltip,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.bgElevated.withValues(alpha: 0.92),
      borderRadius: BorderRadius.circular(10),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          width: 40,
          height: 40,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: AppColors.borderDefault),
          ),
          child: Icon(icon, size: 18, color: AppColors.textPrimary),
        ),
      ),
    );
  }
}

class _LegendItem extends StatelessWidget {
  final Color color;
  final String label;

  const _LegendItem({required this.color, required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 10,
          height: 10,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
        const SizedBox(width: 6),
        Text(
          label,
          style: const TextStyle(color: AppColors.textSecondary, fontSize: 11),
        ),
      ],
    );
  }
}

class _AuroraMapPainter extends CustomPainter {
  final List<RouteOptionModel> routes;
  final RouteOptionModel activeRoute;

  _AuroraMapPainter({required this.routes, required this.activeRoute});

  @override
  void paint(Canvas canvas, Size size) {
    // Grid background
    final gridPaint = Paint()
      ..color = AppColors.borderDefault.withValues(alpha: 0.35)
      ..strokeWidth = 0.8;
    for (double x = 0; x < size.width; x += 36) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
    }
    for (double y = 0; y < size.height; y += 36) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    final pts = <Offset>[];
    final lats = <double>[];
    final lngs = <double>[];
    for (final r in routes) {
      for (final s in r.segments) {
        lats.addAll([s.fromLat, s.toLat]);
        lngs.addAll([s.fromLng, s.toLng]);
      }
    }
    if (lats.isEmpty) return;

    final minLat = lats.reduce(math.min);
    final maxLat = lats.reduce(math.max);
    final minLng = lngs.reduce(math.min);
    final maxLng = lngs.reduce(math.max);
    final padLat = math.max(0.25, (maxLat - minLat) * 0.25);
    final padLng = math.max(0.25, (maxLng - minLng) * 0.25);

    Offset project(double lat, double lng) {
      final nx = (lng - (minLng - padLng)) / math.max(0.01, maxLng - minLng + padLng * 2);
      final ny = 1 - (lat - (minLat - padLat)) / math.max(0.01, maxLat - minLat + padLat * 2);
      return Offset(48 + nx * (size.width - 96), 48 + ny * (size.height - 110));
    }

    // Alternative routes in Aurora Violet
    final altPaint = Paint()
      ..color = AppColors.auroraViolet.withValues(alpha: 0.55)
      ..strokeWidth = 3
      ..style = PaintingStyle.stroke;

    for (final r in routes.where((r) => r.id != activeRoute.id)) {
      for (final seg in r.segments) {
        final p1 = project(seg.fromLat, seg.fromLng);
        final p2 = project(seg.toLat, seg.toLng);
        final path = Path()
          ..moveTo(p1.dx, p1.dy)
          ..quadraticBezierTo(
            (p1.dx + p2.dx) / 2 + 18,
            (p1.dy + p2.dy) / 2 - 18,
            p2.dx,
            p2.dy,
          );
        canvas.drawPath(path, altPaint);
      }
    }

    // Active route in Electric Blue & Cyan markers
    final primaryPaint = Paint()
      ..color = AppColors.electricBlue
      ..strokeWidth = 4.5
      ..strokeCap = StrokeCap.round;

    for (int i = 0; i < activeRoute.segments.length; i++) {
      final seg = activeRoute.segments[i];
      final p1 = project(seg.fromLat, seg.fromLng);
      final p2 = project(seg.toLat, seg.toLng);
      canvas.drawLine(p1, p2, primaryPaint);
      pts.addAll([p1, p2]);

      canvas.drawCircle(p1, i == 0 ? 7 : 4.5, Paint()..color = AppColors.bgMain);
      canvas.drawCircle(
        p1,
        i == 0 ? 7 : 4.5,
        Paint()
          ..color = i == 0 ? AppColors.cyan : AppColors.purpleGlow
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.5,
      );

      if (i == activeRoute.segments.length - 1) {
        canvas.drawCircle(p2, 8, Paint()..color = AppColors.cyan);
        _drawLabel(canvas, seg.toLabel.split('(').first.trim(), Offset(p2.dx, p2.dy - 22), AppColors.neonCyan);
      }
      if (i == 0) {
        _drawLabel(canvas, seg.fromLabel.split('(').first.trim(), Offset(p1.dx, p1.dy + 12), AppColors.textPrimary);
      }
    }
  }

  void _drawLabel(Canvas canvas, String text, Offset pos, Color color) {
    final tp = TextPainter(
      text: TextSpan(
        text: text,
        style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w700),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, Offset(pos.dx - tp.width / 2, pos.dy));
  }

  @override
  bool shouldRepaint(covariant _AuroraMapPainter oldDelegate) =>
      oldDelegate.activeRoute.id != activeRoute.id ||
      oldDelegate.routes.length != routes.length;
}
