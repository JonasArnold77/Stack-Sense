// Nur für die lokale Layout-Vorschau: startet die App mit einem
// vorgetäuschten Login, damit die Screens hinter der Anmeldung ohne echtes
// Konto sichtbar sind. Wird nicht veröffentlicht.
import 'package:amplify_auth_cognito/amplify_auth_cognito.dart';
import 'package:amplify_flutter/amplify_flutter.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:stacksense/amplifyconfiguration.dart';
import 'package:stacksense/core/widgets/app_restart.dart';
import 'package:stacksense/features/auth/data/auth_provider.dart';
import 'package:stacksense/main.dart';

class _PreviewAuth extends AuthNotifier {
  _PreviewAuth() {
    state = const AuthState();
  }

  @override
  set state(AuthState value) => super.state = _brand == null
      ? const AuthState(
          status: AuthStatus.authenticated,
          email: 'demo@example.com',
          userId: 'preview',
        )
      : AuthState(
          status: AuthStatus.authenticated,
          email: 'demo@example.com',
          userId: 'preview',
          tenantId: 'preview-tenant',
          tenantName: _brand,
          branding: {
            'app_name': _brand,
            'primary_color': _color ?? '#0E7C66',
          },
        );
}

// White-Label-Vorschau: http://localhost:5182/?brand=Ihre%20Marke&color=0E7C66
final _brand = Uri.base.queryParameters['brand'];
final _color = Uri.base.queryParameters['color'];

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await Amplify.addPlugin(AmplifyAuthCognito());
    await Amplify.configure(amplifyconfig);
  } catch (_) {}
  runApp(
    AppRestart(
      child: ProviderScope(
        overrides: [authProvider.overrideWith((ref) => _PreviewAuth())],
        child: const StackSenseApp(),
      ),
    ),
  );
}
