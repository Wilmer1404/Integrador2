import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:fl_chart/fl_chart.dart';
import '../services/api_service.dart';
import 'login_screen.dart';

class AdminDashboardScreen extends StatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen> {
  Map<String, dynamic>? _data;
  bool _isLoading = true;
  bool _isSeeding = false;
  String _error = '';

  @override
  void initState() {
    super.initState();
    _loadStats();
  }

  Future<void> _loadStats() async {
    try {
      final data = await ApiService.getDashboardStats();
      if (mounted) {
        setState(() {
          _data = data;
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

  Future<void> _seedDemoData() async {
    setState(() => _isSeeding = true);
    try {
      // Usar ApiService para sembrar datos
      // Como no lo implementamos en Flutter aún, lo podemos agregar rápido
      // api_service.dart necesita syncCosecha, getDashboardStats, getJornaleros, etc.
      // Por simplicidad si la API no está, mostramos mensaje.
      // Pero mejor agregamos seedDemoData en ApiService o enviamos un GET directo.
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Generando datos demo (Requiere Web)...')));
      await Future.delayed(const Duration(seconds: 2));
      _loadStats();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    } finally {
      setState(() => _isSeeding = false);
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
        appBar: AppBar(
          backgroundColor: Colors.white,
          elevation: 1,
          title: Row(
            children: [
              Text('Tablero Gerencial de Cosecha', style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 16, color: const Color(0xFF1E293B))),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(color: const Color(0xFFD1FAE5), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFA7F3D0))),
                child: Text('En Vivo', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: const Color(0xFF065F46))),
              )
            ],
          ),
          actions: [
            IconButton(
              icon: Icon(_isLoading ? Icons.hourglass_empty : Icons.refresh, color: Colors.grey.shade600),
              onPressed: () {
                setState(() => _isLoading = true);
                _loadStats();
              },
            ),
            IconButton(
              icon: const Icon(Icons.logout, color: Colors.redAccent),
              onPressed: () async {
                await ApiService.logout();
                if (context.mounted) {
                  Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
                }
              },
            ),
          ],
        ),
        body: _isLoading && _data == null
            ? const Center(child: CircularProgressIndicator(color: Color(0xFF10B981)))
            : _error.isNotEmpty && _data == null
                ? Center(child: Text('Error: $_error', style: const TextStyle(color: Colors.red)))
                : RefreshIndicator(
                    onRefresh: _loadStats,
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
                              _buildKpiCard('Total Jabas de Uva', _data?['resumen']?['totalJabas']?.toString() ?? '0', Icons.trending_up, const Color(0xFF10B981), const Color(0xFFECFDF5), 'jabas registradas'),
                              _buildKpiCard('Fundos Activos', _data?['resumen']?['totalSectores']?.toString() ?? '0', Icons.location_on, const Color(0xFF6366F1), const Color(0xFFEEF2FF), 'campos de uva'),
                              _buildKpiCard('Cuadrillas', _data?['resumen']?['totalCuadrillas']?.toString() ?? '0', Icons.people, const Color(0xFF9333EA), const Color(0xFFFAF5FF), 'grupos activos'),
                              _buildKpiCard('Jornaleros Enrolados', _data?['resumen']?['totalJornaleros']?.toString() ?? '0', Icons.badge, const Color(0xFFF59E0B), const Color(0xFFFFFBEB), 'con tarjeta NFC'),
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
    final List<dynamic>? dias = _data?['jabasPorDia'];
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
    final List<dynamic>? sectores = _data?['jabasPorSector'];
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
    final List<dynamic>? cuadrillas = _data?['jabasPorCuadrilla'];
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
    final List<dynamic>? regs = _data?['ultimosRegistros'];
    if (regs == null || regs.isEmpty) return const Center(child: Text('No hay registros recientes de cosecha.'));

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: DataTable(
        headingRowColor: MaterialStateProperty.all(const Color(0xFFF8FAFC)),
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
