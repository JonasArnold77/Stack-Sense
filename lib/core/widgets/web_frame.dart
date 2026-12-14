import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:go_router/go_router.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../features/auth/data/auth_provider.dart';
import '../../features/home/presentation/nav_destinations.dart';
import '../../features/onboarding/data/onboarding_provider.dart';
import '../../features/settings/data/tenant_config_provider.dart';
import '../router/app_router.dart';
import '../theme/app_colors.dart';

/// Verrät den Screens, in welchem Browser-Layout sie gerade stecken.
/// Außerhalb des Webs (Android) gibt es dieses Widget nicht — alle Abfragen
/// liefern dann den Handy-Standard.
class WebLayout extends InheritedWidget {
  const WebLayout({super.key, required this.sidebar, required super.child});

  /// True, wenn die Desktop-Seitenleiste die Hauptnavigation übernimmt.
  final bool sidebar;

  static bool hasSidebar(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<WebLayout>()?.sidebar ?? false;

  @override
  bool updateShouldNotify(WebLayout oldWidget) => sidebar != oldWidget.sidebar;
}

/// Passt die App an die Fensterbreite im Browser an:
///
/// * **Handy** (< 600 px): unverändert, volle Breite mit Bottom-Nav.
/// * **Tablet / schmales Fenster** (600–899 px): dieselbe Handy-Ansicht als
///   zentrierte Spalte.
/// * **Desktop** (≥ 900 px): Seitenleiste mit Navigation links, Inhalt füllt
///   die ganze Breite daneben. Login, Registrierung und Onboarding erscheinen
///   als zentrierte Karte neben einem Marken-Block.
///
/// Auf nativen Plattformen bleibt alles wie es ist.
class WebFrame extends ConsumerStatefulWidget {
  const WebFrame({super.key, required this.child});

  final Widget child;

  static const double tabletBreakpoint = 600;
  static const double desktopBreakpoint = 900;
  static const double tabletColumnWidth = 600;
  static const double sidebarWidth = 248;
  static const double authCardWidth = 480;

  @override
  ConsumerState<WebFrame> createState() => _WebFrameState();
}

class _WebFrameState extends ConsumerState<WebFrame> {
  // Hält den Navigator-Teilbaum beim Wechsel zwischen den Layouts (Fenster
  // schmaler ziehen, Login → App) am Leben, statt ihn neu aufzubauen.
  final _contentKey = GlobalKey();

  GoRouter? _router;

  void _listenTo(GoRouter router) {
    if (identical(router, _router)) return;
    _router?.routerDelegate.removeListener(_onRouteChanged);
    _router = router..routerDelegate.addListener(_onRouteChanged);
  }

  // Der Router meldet Routenwechsel teils mitten im Build (z.B. beim ersten
  // Aufbau) — dann erst nach dem laufenden Frame neu zeichnen.
  void _onRouteChanged() {
    if (!mounted) return;
    if (SchedulerBinding.instance.schedulerPhase ==
        SchedulerPhase.persistentCallbacks) {
      SchedulerBinding.instance.addPostFrameCallback((_) {
        if (mounted) setState(() {});
      });
    } else {
      setState(() {});
    }
  }

  @override
  void dispose() {
    _router?.routerDelegate.removeListener(_onRouteChanged);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!kIsWeb) return widget.child;

    final width = MediaQuery.of(context).size.width;
    final content = KeyedSubtree(key: _contentKey, child: widget.child);

    if (width < WebFrame.tabletBreakpoint) {
      return WebLayout(sidebar: false, child: content);
    }

    if (width < WebFrame.desktopBreakpoint) {
      return WebLayout(
        sidebar: false,
        child: ColoredBox(
          color: AppColors.primary,
          child: Center(
            child: SizedBox(
              width: WebFrame.tabletColumnWidth,
              child: _SizedContent(child: content),
            ),
          ),
        ),
      );
    }

    final router = ref.watch(routerProvider);
    final signedIn = ref.watch(authProvider).isAuthenticated;
    final onboardingDone =
        ref.watch(onboardingProvider).onboardingCompletedAt != null;

    _listenTo(router);

    final config = router.routerDelegate.currentConfiguration;
    final topLocation = config.isEmpty ? '' : config.last.matchedLocation;
    final inApp = signedIn && onboardingDone && !_isEntryRoute(topLocation);

    return WebLayout(
      sidebar: inApp,
      child: inApp
          ? _DesktopAppLayout(
              selectedIndex: navIndexForLocation(config.uri.path),
              onSelect: (route) => router.go(route),
              child: content,
            )
          : _DesktopEntryLayout(child: content),
    );
  }

  /// Login, Registrierung und Onboarding — dort gibt es keine Seitenleiste.
  static bool _isEntryRoute(String location) =>
      location.isEmpty ||
      location == AppRoutes.welcome ||
      location.startsWith(AppRoutes.login) ||
      location.startsWith(AppRoutes.register) ||
      location.startsWith(AppRoutes.confirmEmail) ||
      location.startsWith(AppRoutes.forgotPassword) ||
      location.startsWith('/onboarding');
}

/// Gibt den Screens die Größe ihres tatsächlichen Bereichs als MediaQuery,
/// nicht die des ganzen Browserfensters — einige rechnen Breiten daraus aus.
class _SizedContent extends StatelessWidget {
  const _SizedContent({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) => MediaQuery(
        data: MediaQuery.of(context).copyWith(size: constraints.biggest),
        child: ClipRect(child: child),
      ),
    );
  }
}

// ─── Desktop: Seitenleiste + Inhalt ──────────────────────────────────────────

class _DesktopAppLayout extends StatelessWidget {
  const _DesktopAppLayout({
    required this.selectedIndex,
    required this.onSelect,
    required this.child,
  });

  final int selectedIndex;
  final ValueChanged<String> onSelect;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: AppColors.surfaceVariant,
      child: Row(
        children: [
          SizedBox(
            width: WebFrame.sidebarWidth,
            child: _DesktopSidebar(
              selectedIndex: selectedIndex,
              onSelect: onSelect,
            ),
          ),
          Expanded(
            // Volle Breite neben der Seitenleiste — keine Ränder links/rechts.
            child: _SizedContent(child: child),
          ),
        ],
      ),
    );
  }
}

class _DesktopSidebar extends ConsumerWidget {
  const _DesktopSidebar({required this.selectedIndex, required this.onSelect});

  final int selectedIndex;
  final ValueChanged<String> onSelect;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tenant = ref.watch(tenantConfigProvider);
    final email = ref.watch(authProvider).email;

    return Material(
      color: Colors.transparent,
      child: Container(
        decoration: BoxDecoration(
          gradient: tenant.primaryGradient ?? AppColors.primaryGradient,
        ),
        padding: const EdgeInsets.fromLTRB(16, 28, 16, 20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8),
              child: Row(
                children: [
                  Image.asset('assets/images/logo_icon_only.png', height: 36),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      tenant.appName ?? 'VitaShift',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        letterSpacing: -0.3,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 32),
            for (var i = 0; i < kNavDestinations.length; i++)
              _SidebarItem(
                destination: kNavDestinations[i],
                selected: i == selectedIndex,
                enabled: kNavDestinations[i].featureKey == null ||
                    tenant.featureEnabled(kNavDestinations[i].featureKey!),
                onTap: () => onSelect(kNavDestinations[i].route),
              ),
            const Spacer(),
            if (email != null && email.isNotEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8),
                child: Text(
                  email,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.6),
                    fontSize: 12,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _SidebarItem extends StatelessWidget {
  const _SidebarItem({
    required this.destination,
    required this.selected,
    required this.enabled,
    required this.onTap,
  });

  final NavDestination destination;
  final bool selected;
  final bool enabled;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = !enabled
        ? Colors.white.withOpacity(0.3)
        : (selected ? Colors.white : Colors.white.withOpacity(0.72));

    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: InkWell(
        onTap: enabled ? onTap : null,
        borderRadius: BorderRadius.circular(14),
        hoverColor: Colors.white.withOpacity(0.08),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          curve: Curves.easeInOut,
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            color: selected && enabled
                ? Colors.white.withOpacity(0.16)
                : Colors.transparent,
            borderRadius: BorderRadius.circular(14),
          ),
          child: Row(
            children: [
              Icon(
                selected ? destination.activeIcon : destination.icon,
                size: 22,
                color: color,
              ),
              const SizedBox(width: 14),
              Text(
                destination.label,
                style: TextStyle(
                  color: color,
                  fontSize: 15,
                  fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ─── Desktop: Login / Registrierung / Onboarding ─────────────────────────────

class _DesktopEntryLayout extends ConsumerWidget {
  const _DesktopEntryLayout({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tenant = ref.watch(tenantConfigProvider);
    final size = MediaQuery.of(context).size;
    final showBrand = size.width >= 1100;

    final card = SizedBox(
      width: WebFrame.authCardWidth,
      height: (size.height - 64).clamp(480.0, 860.0),
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(28),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.35),
              blurRadius: 48,
              offset: const Offset(0, 20),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(28),
          child: _SizedContent(child: child),
        ),
      ),
    );

    return DecoratedBox(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [AppColors.headerDark, AppColors.primaryDark],
        ),
      ),
      child: Center(
        child: showBrand
            ? Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  SizedBox(
                    width: 380,
                    // Text oberhalb des Navigators braucht ein Material als
                    // Vorfahr, sonst greift der Debug-Textstil.
                    child: Material(
                      type: MaterialType.transparency,
                      child: _BrandBlock(appName: tenant.appName ?? 'VitaShift'),
                    ),
                  ),
                  const SizedBox(width: 96),
                  card,
                ],
              )
            : card,
      ),
    );
  }
}

class _BrandBlock extends StatelessWidget {
  const _BrandBlock({required this.appName});

  final String appName;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Image.asset('assets/images/logo_icon_only.png', height: 72),
        const SizedBox(height: 28),
        Text(
          appName,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 44,
            fontWeight: FontWeight.w800,
            letterSpacing: -1,
            height: 1.1,
          ),
        ),
        const SizedBox(height: 16),
        Text(
          'Personalisierte, evidenzbasierte Supplement-Beratung.',
          style: TextStyle(
            color: Colors.white.withOpacity(0.78),
            fontSize: 19,
            height: 1.45,
          ),
        ),
      ],
    );
  }
}
