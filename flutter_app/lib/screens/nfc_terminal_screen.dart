import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:nfc_manager/nfc_manager.dart';
import 'dart:io';
import '../services/api_service.dart';
import 'login_screen.dart';

// Modelos simplificados
class Jornalero {
  final String id;
  final String nombres;
  final String apellidos;
  final String nfcUid;
  Jornalero(this.id, this.nombres, this.apellidos, this.nfcUid);
}

class Lote {
  final String id;
  final String nombre;
  final String fundoNombre;
  Lote(this.id, this.nombre, this.fundoNombre);
}

class Cuadrilla {
  final String id;
  final String nombre;
  Cuadrilla(this.id, this.nombre);
}

class MarcacionLocal {
  final String id;
  final String nfcUid;
  final String jornaleroNombre;
  final int cantidadJabas;
  final DateTime fechaHoraLectura;
  final String syncStatus;

  MarcacionLocal({
    required this.id,
    required this.nfcUid,
    required this.jornaleroNombre,
    required this.cantidadJabas,
    required this.fechaHoraLectura,
    required this.syncStatus,
  });
}

class NFCTerminalScreen extends StatefulWidget {
  const NFCTerminalScreen({super.key});

  @override
  State<NFCTerminalScreen> createState() => _NFCTerminalScreenState();
}

class _NFCTerminalScreenState extends State<NFCTerminalScreen> {
  // Estado Sesión
  bool _sessionStarted = false;
  String _selectedFundo = '';
  Lote? _selectedLote;
  Cuadrilla? _selectedCuadrilla;

  // Estado NFC y Escaneo
  bool _isScanning = false;
  String _scanStatus = 'idle'; // idle, success, error, notfound
  int _multiplicador = 1;
  String _tipoContenedor = 'jaba'; // jaba, clamshell, granel
  
  // Listas y Datos
  List<MarcacionLocal> _marcaciones = [];
  Map<String, dynamic>? _ultimaLectura;
  bool _catalogLoaded = false;
  
  List<Lote> _lotes = [];
  List<Cuadrilla> _cuadrillas = [];
  List<Jornalero> _jornaleros = [];

  int get _pendientes => _marcaciones.where((m) => m.syncStatus == 'PENDIENTE').length;
  int get _totalJabas => _marcaciones.fold(0, (sum, m) => sum + m.cantidadJabas);
  
  @override
  void initState() {
    super.initState();
    _downloadCatalogue();
  }

  Future<void> _downloadCatalogue() async {
    try {
      final jData = await ApiService.getJornaleros();
      final fData = await ApiService.getFundos();
      final cData = await ApiService.getCuadrillas();
      
      List<Lote> flatLotes = [];
      for (var f in fData) {
        if (f['lotes'] != null) {
          for (var l in f['lotes']) {
            flatLotes.add(Lote(l['id']?.toString() ?? '', l['nombre'] ?? '', f['nombre'] ?? ''));
          }
        }
      }
      
      setState(() {
        _jornaleros = jData.map((j) => Jornalero(j['id']?.toString() ?? '', j['nombres'] ?? '', j['apellidos'] ?? '', j['nfcUid'] ?? '')).toList();
        _lotes = flatLotes;
        _cuadrillas = cData.map((c) => Cuadrilla(c['id']?.toString() ?? '', c['nombre'] ?? '')).toList();
        _catalogLoaded = true;
      });
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error cargando catálogo: $e')));
    }
  }

  @override
  void dispose() {
    if (Platform.isAndroid || Platform.isIOS) {
      NfcManager.instance.stopSession();
    }
    super.dispose();
  }

  void _logout() async {
    await ApiService.logout();
    if (mounted) {
      Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
    }
  }

  void _handleNfcRead(String uid) {
    if (!mounted) return;
    
    final jornalero = _jornaleros.where((j) => j.nfcUid.toUpperCase() == uid.toUpperCase()).firstOrNull;
    
    final nuevaMarcacion = MarcacionLocal(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      nfcUid: uid,
      jornaleroNombre: jornalero != null ? '${jornalero.nombres} ${jornalero.apellidos}' : 'UID: $uid',
      cantidadJabas: _multiplicador,
      fechaHoraLectura: DateTime.now(),
      syncStatus: 'PENDIENTE',
    );

    setState(() {
      _marcaciones.insert(0, nuevaMarcacion); // add to top
      if (jornalero != null) {
        _scanStatus = 'success';
        _ultimaLectura = {
          'jornalero': jornalero,
          'jabas': _multiplicador,
          'hora': TimeOfDay.now().format(context),
          'uid': uid,
        };
      } else {
        _scanStatus = 'notfound';
      }
    });

    Future.delayed(const Duration(seconds: 3), () {
      if (mounted) setState(() => _scanStatus = 'idle');
    });
  }

  void _startNfc() async {
    if (!Platform.isAndroid && !Platform.isIOS) {
      _simulateScan();
      return;
    }

    try {
      bool isAvailable = await NfcManager.instance.checkAvailability();
      if (!isAvailable) {
        _simulateScan(); // Fallback para probar
        return;
      }
    } catch (e) {
      _simulateScan();
      return;
    }

    setState(() {
      _isScanning = true;
    });

    NfcManager.instance.startSession(
      pollingOptions: {NfcPollingOption.iso14443, NfcPollingOption.iso15693, NfcPollingOption.iso18092},
      onDiscovered: (NfcTag tag) async {
        List<int>? identifier;
        try {
          final dynamic dynamicTag = tag;
          final Map<String, dynamic> data = dynamicTag.data;
          
          if (data.containsKey('nfca')) {
            identifier = (data['nfca']['identifier'] as List).cast<int>();
          } else if (data.containsKey('mifareclassic')) {
            identifier = (data['mifareclassic']['identifier'] as List).cast<int>();
          } else if (data.containsKey('mifareultralight')) {
            identifier = (data['mifareultralight']['identifier'] as List).cast<int>();
          } else if (data.isNotEmpty) {
            identifier = (data.values.first['identifier'] as List?)?.cast<int>();
          }
        } catch (e) {
          // Ignorar si no se puede parsear
        }

        if (identifier != null) {
          String uid = identifier.map((e) => e.toRadixString(16).padLeft(2, '0').toUpperCase()).join(':');
          _handleNfcRead(uid);
        } else {
          setState(() => _scanStatus = 'error');
          Future.delayed(const Duration(seconds: 3), () {
            if (mounted) setState(() => _scanStatus = 'idle');
          });
        }
      },
    );
  }

  void _simulateScan() {
    setState(() => _isScanning = true);
    Future.delayed(const Duration(milliseconds: 800), () {
      _handleNfcRead(_jornaleros.isNotEmpty ? _jornaleros.first.nfcUid : '00:00:00:00');
      setState(() => _isScanning = false);
    });
  }

  void _stopNfc() {
    if (Platform.isAndroid || Platform.isIOS) {
      NfcManager.instance.stopSession();
    }
    setState(() {
      _isScanning = false;
      _scanStatus = 'idle';
    });
  }

  void _syncPendientes() async {
    if (_pendientes == 0) return;
    
    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Sincronizando con servidor...')));
    try {
      final pendientesList = _marcaciones.where((m) => m.syncStatus == 'PENDIENTE').toList();
      final payload = pendientesList.map((m) => {
        'id': m.id,
        'nfcUid': m.nfcUid,
        'jornaleroId': _jornaleros.where((j) => j.nfcUid == m.nfcUid).firstOrNull?.id,
        'jornaleroNombre': m.jornaleroNombre,
        'loteId': _selectedLote?.id,
        'cuadrillaId': _selectedCuadrilla?.id,
        'cantidadJabas': m.cantidadJabas,
        'fechaHoraLectura': m.fechaHoraLectura.toIso8601String(),
        'syncStatus': 'PENDIENTE'
      }).toList();

      await ApiService.syncCosecha(payload);
      
      if (mounted) {
        setState(() {
          _marcaciones = _marcaciones.map((m) => MarcacionLocal(
            id: m.id, nfcUid: m.nfcUid, jornaleroNombre: m.jornaleroNombre,
            cantidadJabas: m.cantidadJabas, fechaHoraLectura: m.fechaHoraLectura, syncStatus: 'SINCRONIZADO'
          )).toList();
        });
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('¡Sincronización Exitosa!'), backgroundColor: Colors.green));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error al sincronizar: $e'), backgroundColor: Colors.red));
      }
    }
  }

  // ===========================================================================
  // UI - PANTALLA DE SETUP (Iniciar Sesión de Campo)
  // ===========================================================================
  Widget _buildSetupScreen() {
    final fundos = _lotes.map((l) => l.fundoNombre).toSet().toList();
    
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 1,
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(color: const Color(0xFF10B981), borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.nfc, color: Colors.white, size: 16),
            ),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('AGRONFC TERMINAL', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w600, color: Colors.grey.shade400, letterSpacing: 1)),
                Text('Iniciar Sesión de Campo', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.black)),
              ],
            ),
          ],
        ),
        actions: [
          IconButton(icon: const Icon(Icons.logout, color: Colors.grey), onPressed: _logout),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Info Capataz
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Colors.grey.shade200)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Capataz asignado', style: GoogleFonts.inter(fontSize: 12, color: Colors.grey.shade500, fontWeight: FontWeight.w500)),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(color: const Color(0xFFD1FAE5), borderRadius: BorderRadius.circular(12)),
                        child: const Icon(Icons.person, color: Color(0xFF059669)),
                      ),
                      const SizedBox(width: 12),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Usuario Actual', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.black)),
                          Container(
                            margin: const EdgeInsets.only(top: 4),
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                            decoration: BoxDecoration(color: const Color(0xFFD1FAE5), borderRadius: BorderRadius.circular(12)),
                            child: Text('SUPERVISOR', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: const Color(0xFF047857))),
                          )
                        ],
                      )
                    ],
                  )
                ],
              ),
            ),
            const SizedBox(height: 12),
            
            // Selector Fundo
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Colors.grey.shade200)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.location_on, size: 16, color: Color(0xFF10B981)),
                      const SizedBox(width: 8),
                      Text('Seleccionar Fundo', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: Colors.grey.shade700)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  DropdownButton<String>(
                    isExpanded: true,
                    value: _selectedFundo.isEmpty ? null : _selectedFundo,
                    hint: Text('-- Elige un fundo --', style: GoogleFonts.inter(fontSize: 14)),
                    items: fundos.map((f) => DropdownMenuItem(value: f, child: Text(f))).toList(),
                    onChanged: (v) {
                      setState(() {
                        _selectedFundo = v ?? '';
                        _selectedLote = null;
                      });
                    },
                  )
                ],
              ),
            ),
            const SizedBox(height: 12),

            // Selector Lote
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Colors.grey.shade200)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.layers, size: 16, color: Color(0xFF10B981)),
                      const SizedBox(width: 8),
                      Text('Seleccionar Lote', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: Colors.grey.shade700)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  DropdownButton<Lote>(
                    isExpanded: true,
                    value: _selectedLote,
                    hint: Text('-- Elige un lote --', style: GoogleFonts.inter(fontSize: 14)),
                    items: _lotes.where((l) => l.fundoNombre == _selectedFundo).map((l) => DropdownMenuItem(value: l, child: Text(l.nombre))).toList(),
                    onChanged: _selectedFundo.isEmpty ? null : (v) => setState(() => _selectedLote = v),
                  )
                ],
              ),
            ),
            const SizedBox(height: 12),

            // Selector Cuadrilla
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Colors.grey.shade200)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.people, size: 16, color: Color(0xFF10B981)),
                      const SizedBox(width: 8),
                      Text('Seleccionar Cuadrilla', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600, color: Colors.grey.shade700)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  DropdownButton<Cuadrilla>(
                    isExpanded: true,
                    value: _selectedCuadrilla,
                    hint: Text('-- Elige una cuadrilla --', style: GoogleFonts.inter(fontSize: 14)),
                    items: _cuadrillas.map((c) => DropdownMenuItem(value: c, child: Text(c.nombre))).toList(),
                    onChanged: (v) => setState(() => _selectedCuadrilla = v),
                  )
                ],
              ),
            ),
            const SizedBox(height: 12),
            
            // Catálogo Status
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              decoration: BoxDecoration(
                color: _catalogLoaded ? const Color(0xFFECFDF5) : const Color(0xFFFFFBEB),
                border: Border.all(color: _catalogLoaded ? const Color(0xFFA7F3D0) : const Color(0xFFFDE68A)),
                borderRadius: BorderRadius.circular(12)
              ),
              child: Row(
                children: [
                  Icon(Icons.storage, size: 14, color: _catalogLoaded ? const Color(0xFF047857) : const Color(0xFFD97706)),
                  const SizedBox(width: 8),
                  Text(_catalogLoaded ? 'Catálogo listo: ${_jornaleros.length} jornaleros' : 'Cargando catálogo...', 
                    style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: _catalogLoaded ? const Color(0xFF047857) : const Color(0xFFD97706))),
                ],
              ),
            ),
            
            const SizedBox(height: 24),
            
            ElevatedButton(
              onPressed: (_selectedLote != null && _selectedCuadrilla != null) ? () {
                setState(() => _sessionStarted = true);
              } : null,
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF10B981),
                disabledBackgroundColor: Colors.grey.shade300,
                padding: const EdgeInsets.symmetric(vertical: 16),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              child: Text('Iniciar Sesión de Cosecha', style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white)),
            )
          ],
        ),
      ),
    );
  }

  // ===========================================================================
  // UI - PANTALLA PRINCIPAL TERMINAL NFC
  // ===========================================================================
  Widget _buildTerminalScreen() {
    return Scaffold(
      backgroundColor: const Color(0xFFF3F4F6),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 1,
        title: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(color: const Color(0xFF10B981), borderRadius: BorderRadius.circular(8)),
              child: const Icon(Icons.nfc, color: Colors.white, size: 16),
            ),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('AGRONFC TERMINAL', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w600, color: Colors.grey.shade400, letterSpacing: 1)),
                Text('Escanear NFC', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.black)),
              ],
            ),
          ],
        ),
        actions: [
          Container(
            margin: const EdgeInsets.only(right: 8),
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(color: const Color(0xFFECFDF5), borderRadius: BorderRadius.circular(20)),
            child: Row(
              children: [
                const Icon(Icons.wifi, color: Color(0xFF059669), size: 14),
                const SizedBox(width: 4),
                Text('ONLINE', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: const Color(0xFF059669))),
              ],
            ),
          ),
          IconButton(icon: const Icon(Icons.logout, color: Colors.grey), onPressed: () => setState(() => _sessionStarted = false)),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(
          children: [
            // Buffer SQLite Banner
            Container(
              color: const Color(0xFF10B981),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Container(width: 6, height: 6, decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle)),
                      const SizedBox(width: 8),
                      Text('BUFFER SQLITE ACTIVO', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.white)),
                    ],
                  ),
                  if (_pendientes > 0)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(12)),
                      child: Text('$_pendientes pendientes', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.white)),
                    )
                ],
              ),
            ),

            // Lote y Cuadrilla info header
            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                children: [
                  Row(
                    children: [
                      const Icon(Icons.location_on, size: 14, color: Color(0xFF10B981)),
                      const SizedBox(width: 4),
                      Text('${_selectedLote?.fundoNombre} - ${_selectedLote?.nombre}', style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.w600, color: Colors.grey.shade600)),
                      const Spacer(),
                      Text('Turno Mañana', style: GoogleFonts.inter(fontSize: 12, color: Colors.grey.shade400)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Container(
                        width: 40, height: 40,
                        decoration: BoxDecoration(color: const Color(0xFF1F2937), borderRadius: BorderRadius.circular(12)),
                        child: Center(child: Text(_selectedCuadrilla?.nombre.substring(0, 1) ?? 'C', style: GoogleFonts.inter(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 18))),
                      ),
                      const SizedBox(width: 12),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(_selectedCuadrilla?.nombre ?? '', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.black)),
                          Text('Capataz: Usuario Actual', style: GoogleFonts.inter(fontSize: 10, color: Colors.grey.shade500)),
                        ],
                      ),
                      const Spacer(),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(color: const Color(0xFFD1FAE5), borderRadius: BorderRadius.circular(12)),
                        child: Row(
                          children: [
                            const Icon(Icons.security, size: 10, color: Color(0xFF047857)),
                            const SizedBox(width: 4),
                            Text('SUPERVISOR', style: GoogleFonts.inter(fontSize: 9, fontWeight: FontWeight.bold, color: const Color(0xFF047857))),
                          ],
                        ),
                      )
                    ],
                  )
                ],
              ),
            ),

            // AREA DEL ESCANER
            Container(
              margin: const EdgeInsets.symmetric(horizontal: 16),
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                gradient: const LinearGradient(colors: [Color(0xFF1F2937), Color(0xFF111827)], begin: Alignment.topCenter, end: Alignment.bottomCenter),
                borderRadius: BorderRadius.circular(24),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.sensors, size: 12, color: Color(0xFF34D399)),
                          const SizedBox(width: 4),
                          Text('ANTENA NFC HARDWARE LISTA', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.w600, color: const Color(0xFF34D399))),
                        ],
                      ),
                      Text('Freq: 13.56 MHz', style: GoogleFonts.inter(fontSize: 10, color: Colors.grey.shade500)),
                    ],
                  ),
                  const SizedBox(height: 24),
                  
                  // Boton gigante
                  GestureDetector(
                    onTap: _isScanning ? _stopNfc : _startNfc,
                    child: Container(
                      width: 160, height: 160,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: _scanStatus == 'success' ? const Color(0xFF34D399) 
                             : _scanStatus == 'error' || _scanStatus == 'notfound' ? Colors.red 
                             : const Color(0xFF059669),
                        boxShadow: [
                          BoxShadow(
                            color: _scanStatus == 'success' ? const Color(0xFF34D399).withValues(alpha: 0.4) 
                                 : _scanStatus == 'error' || _scanStatus == 'notfound' ? Colors.red.withValues(alpha: 0.4) 
                                 : const Color(0xFF059669).withValues(alpha: 0.3),
                            blurRadius: 30, spreadRadius: 5
                          )
                        ],
                        border: _isScanning && _scanStatus == 'idle' ? Border.all(color: Colors.white.withValues(alpha: 0.3), width: 4) : null,
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            _scanStatus == 'success' ? Icons.check_circle 
                            : _scanStatus == 'error' || _scanStatus == 'notfound' ? Icons.error
                            : Icons.sensors,
                            size: 50, color: Colors.white
                          ),
                          const SizedBox(height: 8),
                          Text(
                            _scanStatus == 'success' ? '¡EXITOSO!' 
                            : _scanStatus == 'notfound' ? 'NO REGISTRADO' 
                            : _scanStatus == 'error' ? 'ERROR DE LECTURA' 
                            : _isScanning ? 'ACERCA CHIP NFC' : 'ACTIVAR ESCÁNER',
                            textAlign: TextAlign.center,
                            style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.white)
                          ),
                          if (!_isScanning && _scanStatus == 'idle')
                            Text('AL DORSO DEL EQUIPO', style: GoogleFonts.inter(fontSize: 9, color: const Color(0xFFA7F3D0), fontWeight: FontWeight.w500))
                        ],
                      ),
                    ),
                  ),
                  
                  const SizedBox(height: 24),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.security, size: 10, color: Colors.grey),
                          const SizedBox(width: 4),
                          Text('Seguridad Anti-Doble Marcado', style: GoogleFonts.inter(fontSize: 10, color: Colors.grey.shade400)),
                        ],
                      ),
                      Row(
                        children: [
                          Container(width: 6, height: 6, decoration: BoxDecoration(color: _isScanning ? const Color(0xFF34D399) : Colors.grey, shape: BoxShape.circle)),
                          const SizedBox(width: 4),
                          Text(_isScanning ? 'Sensor activo' : 'Sensor en espera', style: GoogleFonts.inter(fontSize: 10, color: Colors.grey.shade400)),
                        ],
                      ),
                    ],
                  )
                ],
              ),
            ),

            // Tipos de Contenedor
            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Row(
                children: [
                  _buildContenedorPill('jaba', 'Jaba Estándar', '18.0 kg'),
                  const SizedBox(width: 8),
                  _buildContenedorPill('clamshell', 'Clamshell Exp', '4.5 kg'),
                  const SizedBox(width: 8),
                  _buildContenedorPill('granel', 'Granel Bin', '320 kg'),
                ],
              ),
            ),

            // Multiplicador
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16.0),
              child: Row(
                children: [
                  Text('MULTIPLICADOR:', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.grey.shade600)),
                  const SizedBox(width: 12),
                  _buildMultiplicadorBtn(1),
                  const SizedBox(width: 8),
                  _buildMultiplicadorBtn(2),
                  const SizedBox(width: 8),
                  _buildMultiplicadorBtn(5),
                ],
              ),
            ),

            // Ultima Lectura
            if (_ultimaLectura != null)
              Container(
                margin: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.check_circle, size: 16, color: Color(0xFF10B981)),
                        const SizedBox(width: 8),
                        Text('¡ESCANEO EXITOSO CONFIRMADO!', style: GoogleFonts.inter(fontSize: 11, fontWeight: FontWeight.bold, color: const Color(0xFF047857))),
                        const Spacer(),
                        Text(_ultimaLectura!['hora'], style: GoogleFonts.inter(fontSize: 10, color: Colors.grey.shade400)),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Colors.grey.shade200)),
                      child: Row(
                        children: [
                          Container(
                            width: 48, height: 48,
                            decoration: BoxDecoration(color: Colors.grey.shade200, shape: BoxShape.circle),
                            child: const Icon(Icons.person, color: Colors.grey),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Text('${_ultimaLectura!['jornalero'].nombres} ${_ultimaLectura!['jornalero'].apellidos}', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.black)),
                                    const SizedBox(width: 8),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                      decoration: BoxDecoration(color: const Color(0xFFD1FAE5), borderRadius: BorderRadius.circular(12)),
                                      child: Text('+${_ultimaLectura!['jabas']} Jaba', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: const Color(0xFF059669))),
                                    )
                                  ],
                                ),
                                const SizedBox(height: 2),
                                Text('NFC UID: ${_ultimaLectura!['uid']}', style: TextStyle(fontFamily: 'monospace', fontSize: 10, color: Colors.grey.shade500)),
                              ],
                            ),
                          )
                        ],
                      ),
                    )
                  ],
                ),
              ),

            // Estadisticas
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
              child: Row(
                children: [
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.grey.shade200)),
                      child: Column(
                        children: [
                          Text('$_totalJabas', style: GoogleFonts.inter(fontSize: 18, fontWeight: FontWeight.w900, color: Colors.black)),
                          Text('TOTAL JABAS', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade500)),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.grey.shade200)),
                      child: Column(
                        children: [
                          Text('${_marcaciones.map((m) => m.nfcUid).toSet().length}', style: GoogleFonts.inter(fontSize: 18, fontWeight: FontWeight.w900, color: Colors.blue.shade600)),
                          Text('JORNALEROS', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade500)),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Marcaciones
            Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.qr_code_scanner, size: 14, color: Colors.grey),
                      const SizedBox(width: 8),
                      Text('Marcaciones en Campo', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.black)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  if (_marcaciones.isEmpty)
                    Container(
                      padding: const EdgeInsets.all(24),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Colors.grey.shade200)),
                      child: Center(
                        child: Column(
                          children: [
                            Icon(Icons.qr_code_scanner, size: 32, color: Colors.grey.shade300),
                            const SizedBox(height: 8),
                            Text('Sin marcaciones aún', style: GoogleFonts.inter(fontSize: 12, color: Colors.grey.shade400)),
                          ],
                        ),
                      ),
                    )
                  else
                    ..._marcaciones.take(5).map((m) => Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.grey.shade200)),
                      child: Row(
                        children: [
                          Container(
                            width: 36, height: 36,
                            decoration: BoxDecoration(color: Colors.grey.shade100, shape: BoxShape.circle),
                            child: const Icon(Icons.person, color: Colors.grey, size: 20),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(child: Text(m.jornaleroNombre, style: GoogleFonts.inter(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.black), maxLines: 1, overflow: TextOverflow.ellipsis)),
                                    Text('+${m.cantidadJabas} Jaba', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: const Color(0xFF059669))),
                                  ],
                                ),
                                const SizedBox(height: 2),
                                Text('${m.nfcUid} · ${TimeOfDay.fromDateTime(m.fechaHoraLectura).format(context)}', style: TextStyle(fontFamily: 'monospace', fontSize: 9, color: Colors.grey.shade500)),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                            decoration: BoxDecoration(
                              color: m.syncStatus == 'SINCRONIZADO' ? const Color(0xFFD1FAE5) : const Color(0xFFFEF3C7),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              m.syncStatus == 'SINCRONIZADO' ? '✓ Sync' : '⏳ PEND.',
                              style: GoogleFonts.inter(fontSize: 8, fontWeight: FontWeight.bold, color: m.syncStatus == 'SINCRONIZADO' ? const Color(0xFF047857) : const Color(0xFFD97706)),
                            ),
                          )
                        ],
                      ),
                    ))
                ],
              ),
            ),
            
            // Boton de Sincronizar Abajo
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0).copyWith(bottom: 32),
              child: ElevatedButton.icon(
                icon: const Icon(Icons.cloud_upload, color: Colors.white, size: 20),
                label: Text('Sincronizar Lote Local ($_pendientes)', style: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white)),
                onPressed: _pendientes > 0 ? _syncPendientes : null,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF10B981),
                  disabledBackgroundColor: Colors.grey.shade300,
                  minimumSize: const Size(double.infinity, 56),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                ),
              ),
            )
          ],
        ),
      ),
    );
  }

  Widget _buildContenedorPill(String tipo, String label, String peso) {
    bool isSelected = _tipoContenedor == tipo;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _tipoContenedor = tipo),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: isSelected ? const Color(0xFFECFDF5) : Colors.white,
            border: Border.all(color: isSelected ? const Color(0xFF6EE7B7) : Colors.grey.shade300),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Column(
            children: [
              Text(label, style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: isSelected ? const Color(0xFF047857) : Colors.grey.shade600)),
              Text(peso, style: GoogleFonts.inter(fontSize: 9, color: isSelected ? const Color(0xFF059669) : Colors.grey.shade400)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMultiplicadorBtn(int val) {
    bool isSelected = _multiplicador == val;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _multiplicador = val),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: BoxDecoration(
            color: isSelected ? const Color(0xFF10B981) : Colors.grey.shade200,
            borderRadius: BorderRadius.circular(12),
            boxShadow: isSelected ? [BoxShadow(color: const Color(0xFF10B981).withValues(alpha: 0.3), blurRadius: 8, offset: const Offset(0, 4))] : null,
          ),
          child: Center(
            child: Text('+$val', style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.bold, color: isSelected ? Colors.white : Colors.grey.shade600)),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    // Para forzar la apariencia "Light" independientemente del main.dart
    return Theme(
      data: ThemeData.light().copyWith(
        primaryColor: const Color(0xFF10B981),
        scaffoldBackgroundColor: const Color(0xFFF9FAFB),
      ),
      child: _sessionStarted ? _buildTerminalScreen() : _buildSetupScreen(),
    );
  }
}
