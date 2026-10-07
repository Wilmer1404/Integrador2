import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:nfc_manager/nfc_manager.dart';
import '../../services/api_service.dart';
import 'dart:io';

class JornalerosView extends StatefulWidget {
  const JornalerosView({super.key});

  @override
  State<JornalerosView> createState() => _JornalerosViewState();
}

class _JornalerosViewState extends State<JornalerosView> {
  List<dynamic> _jornaleros = [];
  List<dynamic> _cuadrillas = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  Future<void> _fetchData() async {
    if (mounted) setState(() => _loading = true);
    try {
      final resJornaleros = await ApiService.getJornaleros();
      final resCuadrillas = await ApiService.getCuadrillas();
      if (mounted) {
        setState(() {
          _jornaleros = resJornaleros;
          _cuadrillas = resCuadrillas;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
        setState(() => _loading = false);
      }
    }
  }

  void _openJornaleroDialog([Map<String, dynamic>? jornalero]) {
    final isEditing = jornalero != null;
    final dniCtrl = TextEditingController(text: isEditing ? jornalero['dni'] : '');
    final nombresCtrl = TextEditingController(text: isEditing ? jornalero['nombres'] : '');
    final apellidosCtrl = TextEditingController(text: isEditing ? jornalero['apellidos'] : '');
    final uidCtrl = TextEditingController(text: isEditing ? jornalero['nfcUid'] : '');
    String? selectedCuadrillaId = isEditing && jornalero['cuadrillaId'] != null ? jornalero['cuadrillaId'] : null;
    
    // Ensure selectedCuadrillaId exists in _cuadrillas list, otherwise set to null
    if (selectedCuadrillaId != null && !_cuadrillas.any((c) => c['id'] == selectedCuadrillaId)) {
      selectedCuadrillaId = null;
    }

    bool isSaving = false;
    bool isScanning = false;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Text(isEditing ? 'Editar Jornalero' : 'Nuevo Jornalero', style: GoogleFonts.inter(fontWeight: FontWeight.bold)),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildLabel('DNI / DOCUMENTO'),
                _buildTextField(dniCtrl, 'Ej. 74839212'),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [_buildLabel('NOMBRES'), _buildTextField(nombresCtrl, 'Juan')])),
                    const SizedBox(width: 8),
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [_buildLabel('APELLIDOS'), _buildTextField(apellidosCtrl, 'Pérez')])),
                  ],
                ),
                const SizedBox(height: 12),
                _buildLabel('CUADRILLA ASIGNADA (Opcional)'),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(color: Colors.grey.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.grey.shade200)),
                  child: DropdownButtonHideUnderline(
                    child: DropdownButton<String>(
                      isExpanded: true,
                      value: selectedCuadrillaId,
                      hint: const Text('Seleccionar cuadrilla'),
                      items: [
                        const DropdownMenuItem<String>(value: null, child: Text('Sin cuadrilla')),
                        ..._cuadrillas.map((c) => DropdownMenuItem<String>(value: c['id'], child: Text(c['nombre']))),
                      ],
                      onChanged: (val) => setDialogState(() => selectedCuadrillaId = val),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                _buildLabel('UID FÍSICO (NFC)'),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: uidCtrl,
                        decoration: InputDecoration(
                          hintText: 'Ej. 04:A1:B2...',
                          filled: true,
                          fillColor: Colors.grey.shade50,
                          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade200)),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton(
                      icon: Icon(isScanning ? Icons.stop_circle : Icons.nfc, color: isScanning ? Colors.red : Colors.blue),
                      tooltip: 'Escanear Tarjeta NFC',
                      onPressed: () async {
                        if (Platform.isLinux || Platform.isWindows || Platform.isMacOS) {
                           // Simulador para desktop
                           uidCtrl.text = 'SIM:04:A1:B2:C3';
                           ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('NFC simulado en PC')));
                           return;
                        }
                        
                        if (isScanning) {
                          NfcManager.instance.stopSession();
                          setDialogState(() => isScanning = false);
                          return;
                        }

                        bool isAvailable = await NfcManager.instance.checkAvailability();
                        if (!isAvailable) {
                          if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('NFC no disponible en este dispositivo')));
                          return;
                        }

                        setDialogState(() => isScanning = true);
                        NfcManager.instance.startSession(
                          pollingOptions: {NfcPollingOption.iso14443, NfcPollingOption.iso15693, NfcPollingOption.iso18092},
                          onDiscovered: (NfcTag tag) async {
                          String uidStr = 'DESCONOCIDO';
                          try {
                            final dynamic dynamicTag = tag;
                            final Map<String, dynamic> data = dynamicTag.data;
                            
                            if (data.containsKey('nfca') && data['nfca']['identifier'] != null) {
                              List<int> bytes = List<int>.from(data['nfca']['identifier']);
                              uidStr = bytes.map((b) => b.toRadixString(16).padLeft(2, '0').toUpperCase()).join(':');
                            } else if (data.containsKey('mifareclassic') && data['mifareclassic']['identifier'] != null) {
                              List<int> bytes = List<int>.from(data['mifareclassic']['identifier']);
                              uidStr = bytes.map((b) => b.toRadixString(16).padLeft(2, '0').toUpperCase()).join(':');
                            }
                          } catch (_) {}

                          setDialogState(() {
                            uidCtrl.text = uidStr;
                            isScanning = false;
                          });
                          NfcManager.instance.stopSession();
                        });
                      },
                    )
                  ],
                ),
                if (isScanning)
                  const Padding(
                    padding: EdgeInsets.only(top: 8.0),
                    child: Text('Acerca una tarjeta NFC...', style: TextStyle(color: Colors.blue, fontSize: 12, fontWeight: FontWeight.bold)),
                  )
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: isSaving ? null : () {
                if (isScanning) NfcManager.instance.stopSession();
                Navigator.pop(ctx);
              },
              child: Text('Cancelar', style: GoogleFonts.inter(color: Colors.grey.shade600)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF10B981), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
              onPressed: isSaving ? null : () async {
                final dni = dniCtrl.text.trim();
                final nom = nombresCtrl.text.trim();
                final ape = apellidosCtrl.text.trim();
                final uid = uidCtrl.text.trim();
                
                if (nom.isEmpty || ape.isEmpty || uid.isEmpty) {
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Nombres, Apellidos y UID son obligatorios')));
                  return;
                }
                
                setDialogState(() => isSaving = true);
                try {
                  final payload = {
                    'dni': dni,
                    'nombres': nom,
                    'apellidos': ape,
                    'nfcUid': uid,
                    'cuadrillaId': selectedCuadrillaId,
                    'activo': true
                  };
                  if (isEditing) await ApiService.updateJornalero(jornalero['id'], payload);
                  else await ApiService.createJornalero(payload);
                  
                  if (mounted) {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(isEditing ? 'Jornalero actualizado' : 'Jornalero registrado')));
                    _fetchData();
                  }
                } catch (e) {
                  if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: \$e'), backgroundColor: Colors.red));
                } finally {
                  if (mounted) setDialogState(() => isSaving = false);
                }
              },
              child: isSaving ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2)) : Text(isEditing ? 'Guardar' : 'Crear', style: GoogleFonts.inter(color: Colors.white, fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      ),
    );
  }

  void _deleteJornalero(Map<String, dynamic> jor) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Eliminar Jornalero'),
        content: Text('¿Seguro que desea eliminar al jornalero ${jor['nombres']}?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancelar')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Eliminar', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;
    
    try {
      await ApiService.deleteJornalero(jor['id']);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Jornalero eliminado')));
        _fetchData();
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: \$e'), backgroundColor: Colors.red));
    }
  }

  Widget _buildLabel(String text) => Padding(
    padding: const EdgeInsets.only(bottom: 4),
    child: Text(text, style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600)),
  );

  Widget _buildTextField(TextEditingController ctrl, String hint) => TextField(
    controller: ctrl,
    decoration: InputDecoration(
      hintText: hint,
      filled: true,
      fillColor: Colors.grey.shade50,
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade200)),
    ),
  );

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Encabezado
          Row(
            children: [
              const Icon(Icons.credit_card, color: Color(0xFFF59E0B), size: 28),
              const SizedBox(width: 8),
              Expanded(child: Text('Jornaleros (NFC)', style: GoogleFonts.inter(fontSize: 24, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B)))),
            ],
          ),
          const SizedBox(height: 4),
          Text('Administre su personal de cosecha y asigne tarjetas NFC físicas.', style: GoogleFonts.inter(fontSize: 13, color: Colors.grey.shade600)),
          const SizedBox(height: 16),
          Align(
            alignment: Alignment.centerLeft,
            child: ElevatedButton.icon(
              icon: const Icon(Icons.add, size: 18, color: Colors.white),
              label: Text('Enrolar Jornalero', style: GoogleFonts.inter(fontWeight: FontWeight.bold, color: Colors.white)),
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFF59E0B), padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
              onPressed: () => _openJornaleroDialog(),
            ),
          ),
          const SizedBox(height: 24),

          // Lista
          if (_loading)
            const Center(child: Padding(padding: EdgeInsets.all(32.0), child: CircularProgressIndicator(color: Color(0xFFF59E0B))))
          else if (_jornaleros.isEmpty)
            Center(
              child: Padding(
                padding: const EdgeInsets.all(32.0),
                child: Column(
                  children: [
                    const Icon(Icons.credit_card, size: 48, color: Colors.grey),
                    const SizedBox(height: 16),
                    Text('No hay jornaleros registrados', style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.grey.shade700)),
                  ],
                ),
              ),
            )
          else
            Container(
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: Colors.grey.shade200)),
              child: ListView.separated(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: _jornaleros.length,
                separatorBuilder: (_, __) => Divider(height: 1, color: Colors.grey.shade100),
                itemBuilder: (ctx, i) {
                  final j = _jornaleros[i];
                  return Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        Container(
                          width: 40, height: 40,
                          decoration: BoxDecoration(color: const Color(0xFFFFFBEB), borderRadius: BorderRadius.circular(10)),
                          child: Center(child: Text(j['apellidos'].toString().substring(0, 1), style: GoogleFonts.inter(fontWeight: FontWeight.bold, color: const Color(0xFFF59E0B), fontSize: 18))),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${j['nombres']} ${j['apellidos']}', style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 15, color: const Color(0xFF1E293B))),
                              Text('DNI: ${j['dni']} • UID: ${j['nfcUid']}', style: GoogleFonts.inter(fontSize: 12, color: Colors.grey.shade500)),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: j['activo'] == true ? const Color(0xFFD1FAE5) : const Color(0xFFFEE2E2),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(j['activo'] == true ? 'ACTIVO' : 'INACTIVO', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: j['activo'] == true ? const Color(0xFF059669) : Colors.red)),
                        ),
                        const SizedBox(width: 8),
                        IconButton(
                          icon: const Icon(Icons.edit, size: 20, color: Colors.blueAccent),
                          onPressed: () => _openJornaleroDialog(j),
                          constraints: const BoxConstraints(),
                          padding: const EdgeInsets.all(4),
                        ),
                        IconButton(
                          icon: const Icon(Icons.delete, size: 20, color: Colors.redAccent),
                          onPressed: () => _deleteJornalero(j),
                          constraints: const BoxConstraints(),
                          padding: const EdgeInsets.all(4),
                        ),
                      ],
                    ),
                  );
                },
              ),
            )
        ],
      ),
    );
  }
}
