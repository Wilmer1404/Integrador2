import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'screens/login_screen.dart';
import 'screens/admin/admin_layout_screen.dart';
import 'screens/nfc_terminal_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // Deshabilitar descarga HTTP de fuentes en runtime para ahorrar RAM y red
  GoogleFonts.config.allowRuntimeFetching = false;
  runApp(const AgroMonitorApp());
}

class AgroMonitorApp extends StatelessWidget {
  const AgroMonitorApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'AgroMonitor',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark().copyWith(
        primaryColor: const Color(0xFF34D399),
        scaffoldBackgroundColor: const Color(0xFF060D12),
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFF34D399),
          secondary: Color(0xFF10B981),
          surface: Color(0xFF0F172A),
        ),
        textTheme: ThemeData.dark().textTheme.apply(
          fontFamily: GoogleFonts.inter().fontFamily,
        ),
      ),
      home: FutureBuilder<Map<String, dynamic>>(
        future: _checkAuth(),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Scaffold(
              backgroundColor: Color(0xFF060D12),
              body: Center(child: CircularProgressIndicator(color: Color(0xFF34D399))),
            );
          }
          if (snapshot.data?['isLoggedIn'] == true) {
            final rol = snapshot.data?['rol'];
            if (rol == 'ADMINISTRADOR' || rol == 'SUPERADMIN') {
              return const AdminLayoutScreen();
            } else if (rol == 'CAPATAZ') {
              return const NFCTerminalScreen();
            }
          }
          return const LoginScreen();
        },
      ),
    );
  }

  Future<Map<String, dynamic>> _checkAuth() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('jwt_token');
    final rol = prefs.getString('user_rol');
    return {
      'isLoggedIn': token != null,
      'rol': rol,
    };
  }
}
