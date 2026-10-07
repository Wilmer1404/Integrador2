import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'login_screen.dart';
import 'package:google_fonts/google_fonts.dart';

class AdminDashboardScreen extends StatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen> {
  Map<String, dynamic>? _stats;
  bool _isLoading = true;
  String _error = '';

  @override
  void initState() {
    super.initState();
    _loadStats();
  }

  Future<void> _loadStats() async {
    try {
      final stats = await ApiService.getDashboardStats();
      if (mounted) {
        setState(() {
          _stats = stats;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Panel Administrador', style: GoogleFonts.inter(fontWeight: FontWeight.bold)),
        backgroundColor: const Color(0xFF0F172A),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              setState(() => _isLoading = true);
              _loadStats();
            },
          ),
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await ApiService.logout();
              if (context.mounted) {
                Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
              }
            },
          ),
        ],
      ),
      body: _isLoading 
        ? const Center(child: CircularProgressIndicator(color: Color(0xFF34D399)))
        : _error.isNotEmpty 
          ? Center(child: Text('Error: $_error', style: const TextStyle(color: Colors.red)))
          : RefreshIndicator(
              onRefresh: _loadStats,
              color: const Color(0xFF34D399),
              child: ListView(
                padding: const EdgeInsets.all(24.0),
                children: [
                  const Icon(Icons.dashboard_customize, size: 60, color: Color(0xFF34D399)),
                  const SizedBox(height: 16),
                  Text(
                    'Tablero Gerencial',
                    style: GoogleFonts.inter(fontSize: 24, fontWeight: FontWeight.bold, color: Colors.white),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Resumen en tiempo real conectado al backend',
                    style: GoogleFonts.inter(fontSize: 14, color: Colors.white60),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 40),
                  
                  // KPI Grid
                  GridView.count(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    crossAxisCount: 2,
                    crossAxisSpacing: 16,
                    mainAxisSpacing: 16,
                    childAspectRatio: 1.2,
                    children: [
                      _buildKpiCard('Total Jabas', _stats?['totalJabas']?.toString() ?? '0', Icons.inventory_2, const Color(0xFF10B981)),
                      _buildKpiCard('Jornaleros Activos', _stats?['jornalerosActivos']?.toString() ?? '0', Icons.people, const Color(0xFF3B82F6)),
                      _buildKpiCard('Capataces', _stats?['capatacesActivos']?.toString() ?? '0', Icons.admin_panel_settings, const Color(0xFF8B5CF6)),
                      _buildKpiCard('Eficiencia', '${_stats?['eficienciaGlobal']?.toString() ?? '0'}%', Icons.trending_up, const Color(0xFFF59E0B)),
                    ],
                  ),
                  
                  const SizedBox(height: 32),
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.05),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: Colors.white.withOpacity(0.1)),
                    ),
                    child: Column(
                      children: [
                        const Icon(Icons.info_outline, color: Colors.white54),
                        const SizedBox(height: 8),
                        Text('Para reportes avanzados y gráficos dinámicos, utiliza la plataforma Web.',
                          style: GoogleFonts.inter(fontSize: 12, color: Colors.white54),
                          textAlign: TextAlign.center,
                        )
                      ],
                    ),
                  )
                ],
              ),
            ),
    );
  }

  Widget _buildKpiCard(String title, String value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.05),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color.withOpacity(0.3)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Row(
            children: [
              Icon(icon, size: 20, color: color),
              const Spacer(),
              Text(value, style: GoogleFonts.inter(fontSize: 24, fontWeight: FontWeight.w900, color: Colors.white)),
            ],
          ),
          const SizedBox(height: 12),
          Text(title, style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white70)),
        ],
      ),
    );
  }
}
