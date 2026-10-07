import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:fl_chart/fl_chart.dart';
import '../services/api_service.dart';
import 'login_screen.dart';
import 'nfc_terminal_screen.dart';

class AdminDashboardScreen extends StatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen> {
  String _activeTab = 'dashboard';

  // Dashboard State
  Map<String, dynamic>? _dashboardData;
  bool _isLoadingDashboard = true;
  String _dashboardError = '';

  // Data States
  List<dynamic> _fundos = [];
  List<dynamic> _cuadrillas = [];
  List<dynamic> _jornaleros = [];
  bool _isLoadingData = false;

  @override
  void initState() {
    super.initState();
    _loadDashboardStats();
  }

  Future<void> _loadDashboardStats() async {
    setState(() => _isLoadingDashboard = true);
    try {
      final data = await ApiService.getDashboardStats();
      if (mounted) {
        setState(() {
          _dashboardData = data;
          _isLoadingDashboard = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _dashboardError = e.toString();
          _isLoadingDashboard = false;
        });
      }
    }
  }

  Future<void> _loadTab(String tab) async {
    setState(() {
      _activeTab = tab;
      _isLoadingData = true;
    });
    
    try {
      if (tab == 'dashboard') {
        await _loadDashboardStats();
      } else if (tab == 'fundos') {
        _fundos = await ApiService.getFundos();
      } else if (tab == 'cuadrillas') {
        _cuadrillas = await ApiService.getCuadrillas();
      } else if (tab == 'jornaleros') {
        _jornaleros = await ApiService.getJornaleros();
      } else if (tab == 'lector-nfc') {
        if (mounted) {
          Navigator.of(context).push(MaterialPageRoute(builder: (_) => const NFCTerminalScreen()));
          setState(() => _activeTab = 'dashboard'); // revert selection
        }
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: \$e')));
      }
    } finally {
      if (mounted) setState(() => _isLoadingData = false);
    }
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
        appBar: _buildAppBar(),
        drawer: _buildDrawer(),
        body: _buildBody(),
      ),
    );
  }

  PreferredSizeWidget _buildAppBar() {
    String title = 'AgroMonitor Admin';
    if (_activeTab == 'dashboard') title = 'Tablero Gerencial';
    else if (_activeTab == 'fundos') title = 'Fundos y Lotes';
    else if (_activeTab == 'capataces') title = 'Usuarios y Capataces';
    else if (_activeTab == 'cuadrillas') title = 'Cuadrillas';
    else if (_activeTab == 'jornaleros') title = 'Jornaleros (NFC)';

    return AppBar(
      backgroundColor: const Color(0xFF0F172A),
      elevation: 0,
      iconTheme: const IconThemeData(color: Colors.white),
      title: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [Color(0xFF34D399), Color(0xFF059669)]),
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Icon(Icons.eco, color: Colors.white, size: 16),
          ),
          const SizedBox(width: 12),
          Text(title, style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.white)),
        ],
      ),
      actions: [
        IconButton(
          icon: Icon(_activeTab == 'dashboard' && _isLoadingDashboard ? Icons.hourglass_empty : Icons.refresh, color: Colors.white70),
          onPressed: () => _loadTab(_activeTab),
        ),
      ],
    );
  }

  Widget _buildDrawer() {
    return Drawer(
      backgroundColor: const Color(0xFF0F172A),
      child: Column(
        children: [
          // Branding
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 40).copyWith(bottom: 20),
            decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Color(0xFF1E293B)))),
            child: Row(
              children: [
                Container(
                  height: 44, width: 44,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(colors: [Color(0xFF34D399), Color(0xFF059669)]),
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [BoxShadow(color: const Color(0xFF10B981).withOpacity(0.25), blurRadius: 10)],
                  ),
                  child: const Icon(Icons.eco, color: Colors.white, size: 24),
                ),
                const SizedBox(width: 14),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text('Agro', style: GoogleFonts.inter(fontSize: 18, fontWeight: FontWeight.w900, color: Colors.white)),
                        Text('Monitor', style: GoogleFonts.inter(fontSize: 18, fontWeight: FontWeight.w900, color: const Color(0xFF34D399))),
                      ],
                    ),
                    Text('PANEL ADMINISTRATIVO', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade500, letterSpacing: 1)),
                  ],
                )
              ],
            ),
          ),

          // Menu Items
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Text('GESTIÓN DE OPERACIONES', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade500, letterSpacing: 1)),
                const SizedBox(height: 12),
                _buildDrawerItem('dashboard', 'Tablero Gerencial', Icons.bar_chart, badge: 'En vivo'),
                _buildDrawerItem('fundos', 'Fundos y Lotes', Icons.location_on),
                _buildDrawerItem('capataces', 'Usuarios y Capataces', Icons.security),
                _buildDrawerItem('cuadrillas', 'Cuadrillas', Icons.people),
                _buildDrawerItem('jornaleros', 'Jornaleros (NFC)', Icons.credit_card),
                
                const SizedBox(height: 24),
                Text('MÓDULOS DE CAMPO', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade500, letterSpacing: 1)),
                const SizedBox(height: 12),
                _buildDrawerItem('lector-nfc', 'Terminal Escáner NFC', Icons.smartphone, isSpecial: true),
              ],
            ),
          ),

          // Footer
          Container(
            padding: const EdgeInsets.all(16),
            decoration: const BoxDecoration(color: Color(0xFF0B1120), border: Border(top: BorderSide(color: Color(0xFF1E293B)))),
            child: Row(
              children: [
                Container(
                  height: 36, width: 36,
                  decoration: BoxDecoration(color: const Color(0xFF1E293B), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFF334155))),
                  child: Center(child: Text('A', style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.bold, color: const Color(0xFF34D399)))),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Administrador', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white)),
                      Row(
                        children: [
                          const Icon(Icons.security, size: 10, color: Color(0xFF34D399)),
                          const SizedBox(width: 4),
                          Text('ADMINISTRADOR', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: const Color(0xFF34D399))),
                        ],
                      )
                    ],
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.logout, color: Colors.grey),
                  onPressed: _logout,
                )
              ],
            ),
          )
        ],
      ),
    );
  }

  Widget _buildDrawerItem(String id, String label, IconData icon, {String? badge, bool isSpecial = false}) {
    final isActive = _activeTab == id;
    return Container(
      margin: const EdgeInsets.only(bottom: 6),
      child: InkWell(
        onTap: () {
          Navigator.pop(context); // Close drawer
          _loadTab(id);
        },
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            color: isActive ? (isSpecial ? const Color(0xFF2563EB) : const Color(0xFF059669)) : Colors.transparent,
            borderRadius: BorderRadius.circular(12),
            boxShadow: isActive ? [BoxShadow(color: (isSpecial ? const Color(0xFF2563EB) : const Color(0xFF059669)).withOpacity(0.3), blurRadius: 8)] : null,
          ),
          child: Row(
            children: [
              Icon(icon, size: 20, color: isActive ? Colors.white : (isSpecial ? const Color(0xFF60A5FA) : Colors.grey.shade400)),
              const SizedBox(width: 12),
              Expanded(child: Text(label, style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: isActive ? Colors.white : Colors.grey.shade300))),
              if (badge != null)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: isActive ? Colors.white.withOpacity(0.2) : const Color(0xFF1E293B),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(badge, style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: isActive ? Colors.white : const Color(0xFF34D399))),
                ),
              if (isSpecial && !isActive)
                const Icon(Icons.chevron_right, size: 16, color: Colors.grey),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBody() {
    if (_isLoadingData && _activeTab != 'dashboard') {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF10B981)));
    }
    
    switch (_activeTab) {
      case 'dashboard':
        return _buildDashboard();
      case 'fundos':
        return _buildFundosList();
      case 'cuadrillas':
        return _buildCuadrillasList();
      case 'jornaleros':
        return _buildJornalerosList();
      case 'capataces':
      default:
        return Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.construction, size: 64, color: Colors.grey.shade300),
              const SizedBox(height: 16),
              Text('Módulo en construcción', style: GoogleFonts.inter(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.grey.shade700)),
              Text('Este módulo estará disponible pronto.', style: GoogleFonts.inter(fontSize: 14, color: Colors.grey.shade500)),
            ],
          ),
        );
    }
  }

  Widget _buildFundosList() {
    if (_fundos.isEmpty) return const Center(child: Text('No hay fundos registrados'));
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _fundos.length,
      itemBuilder: (c, i) {
        final f = _fundos[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: ExpansionTile(
            leading: Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: const Color(0xFFEEF2FF), borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.location_on, color: Color(0xFF6366F1)),
            ),
            title: Text(f['nombre'], style: GoogleFonts.inter(fontWeight: FontWeight.bold)),
            subtitle: Text('${(f['lotes'] as List?)?.length ?? 0} Lotes activos', style: const TextStyle(fontSize: 12)),
            children: (f['lotes'] as List?)?.map<Widget>((l) => ListTile(
              title: Text(l['nombre'], style: const TextStyle(fontSize: 14)),
              trailing: const Icon(Icons.layers, size: 16, color: Colors.grey),
            )).toList() ?? [],
          ),
        );
      },
    );
  }

  Widget _buildCuadrillasList() {
    if (_cuadrillas.isEmpty) return const Center(child: Text('No hay cuadrillas registradas'));
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _cuadrillas.length,
      itemBuilder: (c, i) {
        final cu = _cuadrillas[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: ListTile(
            leading: Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: const Color(0xFFFAF5FF), borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.people, color: Color(0xFF9333EA)),
            ),
            title: Text(cu['nombre'], style: GoogleFonts.inter(fontWeight: FontWeight.bold)),
            subtitle: Text(cu['capataz'] != null ? 'Capataz: ${cu['capataz']['nombre']}' : 'Sin capataz asignado', style: const TextStyle(fontSize: 12)),
          ),
        );
      },
    );
  }

  Widget _buildJornalerosList() {
    if (_jornaleros.isEmpty) return const Center(child: Text('No hay jornaleros registrados'));
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _jornaleros.length,
      itemBuilder: (c, i) {
        final j = _jornaleros[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          child: ListTile(
            leading: Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: const Color(0xFFFFFBEB), borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.credit_card, color: Color(0xFFF59E0B)),
            ),
            title: Text('${j['nombres']} ${j['apellidos']}', style: GoogleFonts.inter(fontWeight: FontWeight.bold)),
            subtitle: Text('DNI: ${j['dni']}  •  UID: ${j['nfcUid'] ?? 'Sin tarjeta'}', style: const TextStyle(fontSize: 11)),
            trailing: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: j['activo'] == true ? const Color(0xFFD1FAE5) : const Color(0xFFFEE2E2),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(j['activo'] == true ? 'ACTIVO' : 'INACTIVO', style: GoogleFonts.inter(fontSize: 9, fontWeight: FontWeight.bold, color: j['activo'] == true ? const Color(0xFF059669) : Colors.red)),
            ),
          ),
        );
      },
    );
  }

  Widget _buildDashboard() {
    if (_isLoadingDashboard && _dashboardData == null) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF10B981)));
    }
    if (_dashboardError.isNotEmpty && _dashboardData == null) {
      return Center(child: Text('Error: \$_dashboardError', style: const TextStyle(color: Colors.red)));
    }

    return RefreshIndicator(
      onRefresh: _loadDashboardStats,
      color: const Color(0xFF10B981),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Encabezado
            Text('Supervisión integral de rendimiento por día, sector y cuadrilla de cosecha de uva.', style: GoogleFonts.inter(fontSize: 14, color: Colors.grey.shade600)),
            const SizedBox(height: 16),
            
            // KPIs
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              crossAxisSpacing: 12,
              mainAxisSpacing: 12,
              childAspectRatio: 1.1,
              children: [
                _buildKpiCard('Total Jabas de Uva', _dashboardData?['resumen']?['totalJabas']?.toString() ?? '0', Icons.trending_up, const Color(0xFF10B981), const Color(0xFFECFDF5), 'jabas registradas'),
                _buildKpiCard('Fundos Activos', _dashboardData?['resumen']?['totalSectores']?.toString() ?? '0', Icons.location_on, const Color(0xFF6366F1), const Color(0xFFEEF2FF), 'campos de uva'),
                _buildKpiCard('Cuadrillas', _dashboardData?['resumen']?['totalCuadrillas']?.toString() ?? '0', Icons.people, const Color(0xFF9333EA), const Color(0xFFFAF5FF), 'grupos activos'),
                _buildKpiCard('Jornaleros Enrolados', _dashboardData?['resumen']?['totalJornaleros']?.toString() ?? '0', Icons.badge, const Color(0xFFF59E0B), const Color(0xFFFFFBEB), 'con tarjeta NFC'),
              ],
            ),
            const SizedBox(height: 24),
            
            // Gráficos Principales
            _buildChartSection(
              title: 'Jabas de Uva Producidas por Día',
              subtitle: 'Evolución de cosecha diaria registrada en campo',
              icon: Icons.calendar_today,
              iconColor: const Color(0xFF10B981),
              iconBg: const Color(0xFFECFDF5),
              child: _buildLineChart(),
            ),
            const SizedBox(height: 16),
            
            _buildChartSection(
              title: 'Jabas por Lugar (Fundo/Lote)',
              subtitle: 'Distribución por campo de cultivo',
              icon: Icons.layers,
              iconColor: const Color(0xFF6366F1),
              iconBg: const Color(0xFFEEF2FF),
              child: _buildBarChartSector(),
            ),
            const SizedBox(height: 16),
            
            _buildChartSection(
              title: 'Rendimiento por Cuadrilla',
              subtitle: 'Volumen total cosechado por equipo',
              icon: Icons.people,
              iconColor: const Color(0xFF9333EA),
              iconBg: const Color(0xFFFAF5FF),
              child: _buildBarChartCuadrilla(),
            ),
            const SizedBox(height: 16),
            
            // Ultimas Lecturas
            _buildChartSection(
              title: 'Últimas Lecturas de Cosecha',
              subtitle: 'Transacciones de escaneo NFC recibidas en tiempo real',
              icon: Icons.list_alt,
              iconColor: const Color(0xFF3B82F6),
              iconBg: const Color(0xFFEFF6FF),
              child: _buildUltimasLecturasTable(),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildKpiCard(String title, String value, IconData icon, Color color, Color bgColor, String subtext) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.02), blurRadius: 4, offset: const Offset(0, 2))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(child: Text(title, style: GoogleFonts.inter(fontSize: 9, fontWeight: FontWeight.bold, color: Colors.grey.shade500, letterSpacing: 0.5), maxLines: 2)),
              Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(color: bgColor, borderRadius: BorderRadius.circular(8)),
                child: Icon(icon, size: 16, color: color),
              )
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(value, style: GoogleFonts.inter(fontSize: 24, fontWeight: FontWeight.w900, color: const Color(0xFF1E293B))),
              Text(subtext, style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w500, color: color)),
            ],
          )
        ],
      ),
    );
  }

  Widget _buildChartSection({required String title, required String subtitle, required IconData icon, required Color iconColor, required Color iconBg, required Widget child}) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(8)),
                child: Icon(icon, size: 20, color: iconColor),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B))),
                    Text(subtitle, style: GoogleFonts.inter(fontSize: 11, color: Colors.grey.shade500)),
                  ],
                ),
              )
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(height: 250, child: child),
        ],
      ),
    );
  }

  Widget _buildLineChart() {
    final List<dynamic>? dias = _dashboardData?['jabasPorDia'];
    if (dias == null || dias.isEmpty) return const Center(child: Text('No hay registros de cosecha para graficar aún.'));

    List<FlSpot> spots = [];
    double maxY = 0;
    for (int i = 0; i < dias.length; i++) {
      double val = (dias[i]['jabas'] as num).toDouble();
      if (val > maxY) maxY = val;
      spots.add(FlSpot(i.toDouble(), val));
    }

    return LineChart(
      LineChartData(
        gridData: const FlGridData(show: false),
        titlesData: FlTitlesData(
          bottomTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, getTitlesWidget: (v, meta) {
            int idx = v.toInt();
            if (idx >= 0 && idx < dias.length) {
              return Text(dias[idx]['fecha'].toString().substring(5), style: const TextStyle(fontSize: 9, color: Colors.grey));
            }
            return const Text('');
          })),
          leftTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
        ),
        borderData: FlBorderData(show: false),
        lineBarsData: [
          LineChartBarData(
            spots: spots,
            isCurved: true,
            color: const Color(0xFF10B981),
            barWidth: 3,
            isStrokeCapRound: true,
            dotData: const FlDotData(show: true),
            belowBarData: BarAreaData(show: true, color: const Color(0xFF10B981).withOpacity(0.15)),
          ),
        ],
      ),
    );
  }

  Widget _buildBarChartSector() {
    final List<dynamic>? sectores = _dashboardData?['jabasPorSector'];
    if (sectores == null || sectores.isEmpty) return const Center(child: Text('Sin datos por sector.'));

    List<BarChartGroupData> groups = [];
    final colors = [const Color(0xFF6366F1), const Color(0xFF3B82F6), const Color(0xFF06B6D4), const Color(0xFF10B981), const Color(0xFFF59E0B)];
    for (int i = 0; i < sectores.length; i++) {
      double val = (sectores[i]['jabas'] as num).toDouble();
      groups.add(BarChartGroupData(x: i, barRods: [
        BarChartRodData(toY: val, color: colors[i % colors.length], width: 16, borderRadius: BorderRadius.circular(4))
      ]));
    }

    return BarChart(
      BarChartData(
        gridData: const FlGridData(show: false),
        titlesData: FlTitlesData(
          bottomTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, getTitlesWidget: (v, meta) {
            int idx = v.toInt();
            if (idx >= 0 && idx < sectores.length) {
              String name = sectores[idx]['sector'].toString();
              return Padding(padding: const EdgeInsets.only(top: 8.0), child: Text(name.length > 10 ? name.substring(0, 10) : name, style: const TextStyle(fontSize: 9, color: Colors.grey)));
            }
            return const Text('');
          })),
          leftTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
        ),
        borderData: FlBorderData(show: false),
        barGroups: groups,
      ),
    );
  }

  Widget _buildBarChartCuadrilla() {
    final List<dynamic>? cuadrillas = _dashboardData?['jabasPorCuadrilla'];
    if (cuadrillas == null || cuadrillas.isEmpty) return const Center(child: Text('Sin datos por cuadrilla.'));

    List<BarChartGroupData> groups = [];
    for (int i = 0; i < cuadrillas.length; i++) {
      double val = (cuadrillas[i]['jabas'] as num).toDouble();
      groups.add(BarChartGroupData(x: i, barRods: [
        BarChartRodData(toY: val, color: const Color(0xFF8B5CF6), width: 16, borderRadius: BorderRadius.circular(4))
      ]));
    }

    return BarChart(
      BarChartData(
        gridData: const FlGridData(show: false),
        titlesData: FlTitlesData(
          bottomTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, getTitlesWidget: (v, meta) {
            int idx = v.toInt();
            if (idx >= 0 && idx < cuadrillas.length) {
              String name = cuadrillas[idx]['cuadrilla'].toString();
              return Padding(padding: const EdgeInsets.only(top: 8.0), child: Text(name.length > 8 ? name.substring(0, 8) : name, style: const TextStyle(fontSize: 9, color: Colors.grey)));
            }
            return const Text('');
          })),
          leftTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
          rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
        ),
        borderData: FlBorderData(show: false),
        barGroups: groups,
      ),
    );
  }

  Widget _buildUltimasLecturasTable() {
    final List<dynamic>? regs = _dashboardData?['ultimosRegistros'];
    if (regs == null || regs.isEmpty) return const Center(child: Text('No hay registros recientes de cosecha.'));

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: DataTable(
        headingRowColor: WidgetStateProperty.all(const Color(0xFFF8FAFC)),
        dataRowMaxHeight: 50,
        columnSpacing: 16,
        columns: [
          DataColumn(label: Text('Fecha y Hora', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600))),
          DataColumn(label: Text('Jornalero', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600))),
          DataColumn(label: Text('Cuadrilla', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600))),
          DataColumn(label: Text('Jabas', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600))),
        ],
        rows: regs.take(10).map((r) {
          final String fecha = r['fechaHoraLectura'] != null ? r['fechaHoraLectura'].toString().substring(0, 16).replaceFirst('T', ' ') : 'N/A';
          final j = r['jornalero'];
          final String jNombre = j != null ? '${j['nombres']} ${j['apellidos']}' : 'Desconocido';
          final c = j != null ? j['cuadrilla'] : null;
          final String cNombre = c != null ? c['nombre'] : 'Sin cuadrilla';
          
          return DataRow(cells: [
            DataCell(Text(fecha, style: const TextStyle(fontSize: 10, color: Colors.grey))),
            DataCell(Text(jNombre, style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.black87))),
            DataCell(Text(cNombre, style: const TextStyle(fontSize: 10, color: Colors.black54))),
            DataCell(Text('+${r['cantidadJabas']}', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.bold, color: const Color(0xFF10B981)))),
          ]);
        }).toList(),
      ),
    );
  }
}
