import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../services/api_service.dart';
import '../login_screen.dart';
import '../nfc_terminal_screen.dart';
import 'dashboard_view.dart';
import 'fundos_view.dart';
import 'cuadrillas_view.dart';
import 'jornaleros_view.dart';
import 'capataces_view.dart';

class AdminLayoutScreen extends StatefulWidget {
  const AdminLayoutScreen({super.key});

  @override
  State<AdminLayoutScreen> createState() => _AdminLayoutScreenState();
}

class _AdminLayoutScreenState extends State<AdminLayoutScreen> with SingleTickerProviderStateMixin {
  String _activeTab = 'dashboard';
  bool _isMenuOpen = false;
  late AnimationController _menuAnimController;
  late Animation<double> _menuAnim;

  @override
  void initState() {
    super.initState();
    _menuAnimController = AnimationController(vsync: this, duration: const Duration(milliseconds: 300));
    _menuAnim = CurvedAnimation(parent: _menuAnimController, curve: Curves.easeInOut);
  }

  @override
  void dispose() {
    _menuAnimController.dispose();
    super.dispose();
  }

  void _toggleMenu() {
    setState(() {
      _isMenuOpen = !_isMenuOpen;
      if (_isMenuOpen) {
        _menuAnimController.forward();
      } else {
        _menuAnimController.reverse();
      }
    });
  }

  void _switchTab(String tab) {
    if (tab == 'lector-nfc') {
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => const NFCTerminalScreen()));
    } else {
      setState(() {
        _activeTab = tab;
      });
    }
    _toggleMenu();
  }

  void _logout() async {
    await ApiService.logout();
    if (mounted) {
      Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Theme(
      data: ThemeData.light().copyWith(
        scaffoldBackgroundColor: const Color(0xFFF8FAFC),
        primaryColor: const Color(0xFF10B981),
      ),
      child: Scaffold(
        body: SafeArea(
          child: Column(
            children: [
              // Top Header (Mobile Navbar)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                color: const Color(0xFF0F172A),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(6),
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(colors: [Color(0xFF34D399), Color(0xFF059669)]),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: const Icon(Icons.eco, color: Colors.white, size: 20),
                        ),
                        const SizedBox(width: 12),
                        Text('AgroMonitor Admin', style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.white)),
                      ],
                    ),
                    IconButton(
                      icon: AnimatedIcon(icon: AnimatedIcons.menu_close, progress: _menuAnimController, color: Colors.white),
                      onPressed: _toggleMenu,
                    )
                  ],
                ),
              ),

              // Stack for Dropdown Menu & Main Content
              Expanded(
                child: Stack(
                  children: [
                    // Main Content
                    Positioned.fill(
                      child: GestureDetector(
                        onTap: _isMenuOpen ? _toggleMenu : null,
                        child: _buildActiveView(),
                      ),
                    ),
                    
                    // Semi-transparent overlay
                    if (_isMenuOpen)
                      Positioned.fill(
                        child: GestureDetector(
                          onTap: _toggleMenu,
                          child: Container(color: Colors.black54),
                        ),
                      ),

                    // Dropdown Menu
                    SizeTransition(
                      sizeFactor: _menuAnim,
                      // SizeTransition default alignment used
                      child: Container(
                        color: const Color(0xFF0F172A),
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            _buildMenuItem('dashboard', 'Tablero Gerencial', Icons.bar_chart),
                            _buildMenuItem('fundos', 'Fundos y Lotes', Icons.location_on),
                            _buildMenuItem('capataces', 'Usuarios y Capataces', Icons.security),
                            _buildMenuItem('cuadrillas', 'Cuadrillas', Icons.people),
                            _buildMenuItem('jornaleros', 'Jornaleros (NFC)', Icons.credit_card),
                            const Divider(color: Color(0xFF1E293B), height: 32),
                            _buildMenuItem('lector-nfc', 'Terminal Escáner NFC', Icons.smartphone, isSpecial: true),
                            const SizedBox(height: 16),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text('Administrador', style: GoogleFonts.inter(fontSize: 12, color: Colors.grey.shade400)),
                                InkWell(
                                  onTap: _logout,
                                  child: Text('Cerrar Sesión', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.redAccent)),
                                )
                              ],
                            )
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              )
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMenuItem(String id, String label, IconData icon, {bool isSpecial = false}) {
    final isActive = _activeTab == id;
    return InkWell(
      onTap: () => _switchTab(id),
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        decoration: BoxDecoration(
          color: isActive ? (isSpecial ? const Color(0xFF2563EB) : const Color(0xFF059669)) : Colors.transparent,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          children: [
            Icon(icon, size: 20, color: isActive ? Colors.white : (isSpecial ? const Color(0xFF60A5FA) : Colors.grey.shade400)),
            const SizedBox(width: 12),
            Text(label, style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: isActive ? Colors.white : Colors.grey.shade300)),
          ],
        ),
      ),
    );
  }

  Widget _buildActiveView() {
    switch (_activeTab) {
      case 'dashboard':
        return const DashboardView();
      case 'fundos':
        return const FundosView();
      case 'capataces':
        return const CapatacesView();
      case 'cuadrillas':
        return const CuadrillasView();
      case 'jornaleros':
        return const JornalerosView();
      default:
        return const Center(child: Text('Vista no encontrada'));
    }
  }
}
