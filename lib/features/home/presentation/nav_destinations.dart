import 'package:flutter/material.dart';

import '../../../core/router/app_router.dart';
import '../../settings/domain/models/feature_keys.dart';

/// Ein Ziel der Hauptnavigation — gemeinsam genutzt von der Bottom-Nav
/// (Handy, siehe home_screen.dart) und der Seitenleiste (Desktop-Browser,
/// siehe web_frame.dart), damit beide immer dieselben Tabs zeigen.
class NavDestination {
  final IconData icon;
  final IconData activeIcon;
  final String label;
  final String route;

  /// Feature-Schlüssel (Multi-Tenancy), der den Tab ausgraut wenn deaktiviert.
  final String? featureKey;

  const NavDestination({
    required this.icon,
    required this.activeIcon,
    required this.label,
    required this.route,
    this.featureKey,
  });
}

const kNavDestinations = [
  NavDestination(
    icon: Icons.home_outlined,
    activeIcon: Icons.home_rounded,
    label: 'Heute',
    route: AppRoutes.heute,
  ),
  NavDestination(
    icon: Icons.layers_outlined,
    activeIcon: Icons.layers_rounded,
    label: 'Stack',
    route: AppRoutes.stack,
  ),
  NavDestination(
    icon: Icons.insights_outlined,
    activeIcon: Icons.insights_rounded,
    label: 'Insights',
    route: AppRoutes.insights,
    featureKey: FeatureKeys.insights,
  ),
  NavDestination(
    icon: Icons.person_outline_rounded,
    activeIcon: Icons.person_rounded,
    label: 'Profil',
    route: AppRoutes.profile,
  ),
];

/// Index des aktiven Tabs für einen Router-Pfad (Standard: Heute).
int navIndexForLocation(String location) {
  final index = kNavDestinations.indexWhere((d) => location.startsWith(d.route));
  return index < 0 ? 0 : index;
}
