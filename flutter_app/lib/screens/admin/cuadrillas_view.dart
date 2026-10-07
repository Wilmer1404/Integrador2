import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../services/api_service.dart';

class CuadrillasView extends StatefulWidget {
  const CuadrillasView({super.key});

  @override
  State<CuadrillasView> createState() => _CuadrillasViewState();
}

class _CuadrillasViewState extends State<CuadrillasView> {
  List<dynamic> _cuadrillas = [];
  List<dynamic> _capataces = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  Future<void> _fetchData() async {
    if (mounted) setState(() => _loading = true);
    try {
      final resCuadrillas = await ApiService.getCuadrillas();
      final resCapataces = await ApiService.getCapatacesDisponibles();
      if (mounted) {
        setState(() {
          _cuadrillas = resCuadrillas;
          _capataces = resCapataces;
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

  void _openCuadrillaDialog([Map<String, dynamic>? cuadrilla]) {
    final isEditing = cuadrilla != null;
    final nombreCtrl = TextEditingController(text: isEditing ? cuadrilla['nombre'] : '');
    String? selectedCapatazId = isEditing && cuadrilla['capatazId'] != null ? cuadrilla['capatazId'] : null;

    if (selectedCapatazId != null && !_capataces.any((c) => c['id'] == selectedCapatazId)) {
      selectedCapatazId = null;
    }

    bool isSaving = false;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Text(isEditing ? 'Editar Cuadrilla' : 'Nueva Cuadrilla', style: GoogleFonts.inter(fontWeight: FontWeight.bold)),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('NOMBRE DE LA CUADRILLA', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600)),
              const SizedBox(height: 4),
              TextField(
                controller: nombreCtrl,
                decoration: InputDecoration(
                  hintText: 'Ej. Equipo Cosecha 1',
                  filled: true,
                  fillColor: Colors.grey.shade50,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade200)),
                ),
              ),
              const SizedBox(height: 12),
              Text('CAPATAZ ASIGNADO', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600)),
              const SizedBox(height: 4),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(color: Colors.grey.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.grey.shade200)),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    isExpanded: true,
                    value: selectedCapatazId,
                    hint: const Text('Seleccionar capataz'),
                    items: [
                      const DropdownMenuItem<String>(value: null, child: Text('Sin asignar')),
                      ..._capataces.map((c) => DropdownMenuItem<String>(value: c['id'], child: Text('${c['nombre']} ${c['apellidos']}'))),
                    ],
                    onChanged: (val) => setDialogState(() => selectedCapatazId = val),
                  ),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: isSaving ? null : () => Navigator.pop(ctx),
              child: Text('Cancelar', style: GoogleFonts.inter(color: Colors.grey.shade600)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF10B981), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
              onPressed: isSaving ? null : () async {
                final nombre = nombreCtrl.text.trim();
                if (nombre.isEmpty) return;
                setDialogState(() => isSaving = true);
                try {
                  final payload = {'nombre': nombre, 'capatazId': selectedCapatazId};
                  if (isEditing) await ApiService.updateCuadrilla(cuadrilla['id'], payload);
                  else await ApiService.createCuadrilla(payload);
                  
                  if (mounted) {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(isEditing ? 'Cuadrilla actualizada' : 'Cuadrilla creada')));
                    _fetchData();
                  }
                } catch (e) {
                  if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e'), backgroundColor: Colors.red));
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

  void _deleteCuadrilla(Map<String, dynamic> cua) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Eliminar Cuadrilla'),
        content: Text('¿Seguro que desea eliminar la cuadrilla ${cua['nombre']}?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancelar')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Eliminar', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;
    
    try {
      await ApiService.deleteCuadrilla(cua['id']);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Cuadrilla eliminada')));
        _fetchData();
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e'), backgroundColor: Colors.red));
    }
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(Icons.people, color: Color(0xFF9333EA), size: 28),
              const SizedBox(width: 8),
              Expanded(child: Text('Cuadrillas', style: GoogleFonts.inter(fontSize: 24, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B)))),
            ],
          ),
          const SizedBox(height: 4),
          Text('Organice grupos de trabajo y asigne capataces para liderar la cosecha.', style: GoogleFonts.inter(fontSize: 13, color: Colors.grey.shade600)),
          const SizedBox(height: 16),
          Align(
            alignment: Alignment.centerLeft,
            child: ElevatedButton.icon(
              icon: const Icon(Icons.add, size: 18, color: Colors.white),
              label: Text('Nueva Cuadrilla', style: GoogleFonts.inter(fontWeight: FontWeight.bold, color: Colors.white)),
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF9333EA), padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
              onPressed: () => _openCuadrillaDialog(),
            ),
          ),
          const SizedBox(height: 24),

          if (_loading)
            const Center(child: Padding(padding: EdgeInsets.all(32.0), child: CircularProgressIndicator(color: Color(0xFF9333EA))))
          else if (_cuadrillas.isEmpty)
            Center(
              child: Padding(
                padding: const EdgeInsets.all(32.0),
                child: Column(
                  children: [
                    const Icon(Icons.people, size: 48, color: Colors.grey),
                    const SizedBox(height: 16),
                    Text('No hay cuadrillas registradas', style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.grey.shade700)),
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
                itemCount: _cuadrillas.length,
                separatorBuilder: (_, __) => Divider(height: 1, color: Colors.grey.shade100),
                itemBuilder: (ctx, i) {
                  final c = _cuadrillas[i];
                  return Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(color: const Color(0xFFFAF5FF), borderRadius: BorderRadius.circular(8)),
                          child: const Icon(Icons.group_work, color: Color(0xFF9333EA), size: 24),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(c['nombre'], style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 15, color: const Color(0xFF1E293B))),
                              Text(c['capataz'] != null ? 'Líder: ${c['capataz']['nombre']} ${c['capataz']['apellidos']}' : 'Sin capataz', style: GoogleFonts.inter(fontSize: 12, color: Colors.grey.shade500)),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: c['activo'] == true ? const Color(0xFFD1FAE5) : const Color(0xFFFEE2E2),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(c['activo'] == true ? 'ACTIVA' : 'INACTIVA', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: c['activo'] == true ? const Color(0xFF059669) : Colors.red)),
                        ),
                        const SizedBox(width: 8),
                        IconButton(
                          icon: const Icon(Icons.edit, size: 20, color: Colors.blueAccent),
                          onPressed: () => _openCuadrillaDialog(c),
                          constraints: const BoxConstraints(),
                          padding: const EdgeInsets.all(4),
                        ),
                        IconButton(
                          icon: const Icon(Icons.delete, size: 20, color: Colors.redAccent),
                          onPressed: () => _deleteCuadrilla(c),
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
