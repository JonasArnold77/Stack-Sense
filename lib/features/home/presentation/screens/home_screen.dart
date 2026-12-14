import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/router/app_router.dart';
import '../../../settings/data/tenant_config_provider.dart';
import '../../../../core/widgets/web_frame.dart';
import '../nav_destinations.dart';

/// Shell-Screen mit Bottom Navigation.
/// Tabs: Heute | Stack | Insights | Profil
/// "Entdecken" (Problemfelder) hat keinen eigenen Tab mehr — erreichbar über
/// die "Problemfelder"-/"Phasenziele"-Buttons auf der Optimization-Kachel
/// des Heute-Screens (siehe foundation_optimization_levels.dart). "Rezepte"
/// hat bewusst keinen Bottom-Nav-Tab (lokale Build-Entscheidung) — die Route
/// selbst existiert weiter (app_router.dart), ist aber nur noch per Deep-Link
/// erreichbar. "Insights" wird ausgegraut, wenn das Feature für die aktuelle
/// Partei deaktiviert ist — siehe FeatureKeys/TenantConfig. "Heute", "Stack"
/// und "Profil" sind immer aktiv, da sie keinem der konfigurierbaren Features
/// entsprechen.
class HomeScreen extends ConsumerStatefulWidget {
  final Widget child;

  const HomeScreen({super.key, required this.child});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> with RouteAware {
  // HomeScreen wird von ShellRoute.builder direkt im ROOT-Navigator gebaut
  // (bevor der Shell-eigene, innere Navigator für Heute/Rezepte/Insights/...
  // beginnt) — ModalRoute.of(context) liefert hier also genau die Seite, auf
  // der Push-Routen wie Basissupplementierung/Phasenziele landen. Darüber
  // hält shellCoveredProvider fest, ob die ganze Shell (inkl. Heute-Screen
  // darunter) gerade verdeckt ist — siehe LevelUpOverlay.
  PageRoute<dynamic>? _subscribedRoute;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final route = ModalRoute.of(context);
    if (route is PageRoute<dynamic> && route != _subscribedRoute) {
      if (_subscribedRoute != null) routeObserver.unsubscribe(this);
      _subscribedRoute = route;
      routeObserver.subscribe(this, route);
    }
  }

  @override
  void dispose() {
    routeObserver.unsubscribe(this);
    super.dispose();
  }

  // didPushNext/didPopNext können synchron während eines laufenden
  // Rebuilds der Router-Navigation feuern (z.B. wenn context.push() direkt
  // aus einem Build-abhängigen Zustand heraus einen neuen Eintrag ins
  // Navigator-Widget-Tree einfügt) — Riverpod verbietet das direkte
  // Modifizieren eines Providers währenddessen ("Tried to modify a
  // provider while the widget tree was building"). Deshalb hier immer erst
  // nach dem aktuellen Frame anwenden.
  void _setShellCovered(bool covered) {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) ref.read(shellCoveredProvider.notifier).state = covered;
    });
  }

  @override
  void didPushNext() => _setShellCovered(true);

  @override
  void didPopNext() => _setShellCovered(false);

  int _selectedIndex(BuildContext context) =>
      navIndexForLocation(GoRouterState.of(context).uri.toString());

  void _onTap(BuildContext context, int index, Set<int> disabledIndices) {
    if (disabledIndices.contains(index)) return;
    context.go(kNavDestinations[index].route);
  }

  @override
  Widget build(BuildContext context) {
    final selectedIndex = _selectedIndex(context);
    final tenantConfig = ref.watch(tenantConfigProvider);
    final disabledIndices = <int>{
      for (var i = 0; i < kNavDestinations.length; i++)
        if (kNavDestinations[i].featureKey != null &&
            !tenantConfig.featureEnabled(kNavDestinations[i].featureKey!))
          i,
    };

    return Scaffold(
      body: widget.child,
      // Im Desktop-Browser übernimmt die Seitenleiste (web_frame.dart) die
      // Navigation — dort keine zweite Leiste am unteren Rand zeigen.
      bottomNavigationBar: WebLayout.hasSidebar(context)
          ? null
          : _StackSenseNavBar(
              selectedIndex: selectedIndex,
              disabledIndices: disabledIndices,
              onTap: (i) => _onTap(context, i, disabledIndices),
            ),
    );
  }
}

// ─── Custom NavigationBar ────────────────────────────────────────────────────

class _StackSenseNavBar extends StatelessWidget {
  final int selectedIndex;
  final Set<int> disabledIndices;
  final ValueChanged<int> onTap;

  const _StackSenseNavBar({
    required this.selectedIndex,
    required this.onTap,
    this.disabledIndices = const {},
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.surface,
        boxShadow: [
          BoxShadow(
            color: AppColors.primaryDark.withOpacity(0.08),
            blurRadius: 20,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: kNavDestinations.asMap().entries.map((e) {
              final index = e.key;
              final item = e.value;
              final isSelected = selectedIndex == index;
              final isDisabled = disabledIndices.contains(index);
              return _NavBarItem(
                item: item,
                isSelected: isSelected,
                isDisabled: isDisabled,
                onTap: () => onTap(index),
              );
            }).toList(),
          ),
        ),
      ),
    );
  }
}

class _NavBarItem extends StatelessWidget {
  final NavDestination item;
  final bool isSelected;
  final bool isDisabled;
  final VoidCallback onTap;

  const _NavBarItem({
    required this.item,
    required this.isSelected,
    required this.onTap,
    this.isDisabled = false,
  });

  @override
  Widget build(BuildContext context) {
    final iconColor = isDisabled
        ? AppColors.textTertiary.withOpacity(0.35)
        : (isSelected ? AppColors.primary : AppColors.textTertiary);

    return Opacity(
      opacity: isDisabled ? 0.6 : 1.0,
      child: GestureDetector(
        onTap: isDisabled ? null : onTap,
        behavior: HitTestBehavior.opaque,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          curve: Curves.easeInOut,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          decoration: BoxDecoration(
            color: isSelected && !isDisabled
                ? AppColors.primary.withOpacity(0.10)
                : Colors.transparent,
            borderRadius: BorderRadius.circular(24),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 200),
                child: Icon(
                  isSelected ? item.activeIcon : item.icon,
                  key: ValueKey(isSelected),
                  size: 24,
                  color: iconColor,
                ),
              ),
              const SizedBox(height: 3),
              AnimatedDefaultTextStyle(
                duration: const Duration(milliseconds: 200),
                style: TextStyle(
                  fontSize: 11,
                  fontWeight:
                      isSelected && !isDisabled ? FontWeight.w700 : FontWeight.w400,
                  color: iconColor,
                ),
                child: Text(item.label),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
