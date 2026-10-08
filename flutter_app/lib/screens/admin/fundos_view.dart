import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../services/api_service.dart';

class FundosView extends StatefulWidget {
  const FundosView({super.key});

  @override
  State<FundosView> createState() => _FundosViewState();
}

class _FundosViewState extends State<FundosView> {
  List<dynamic> _fundos = [];
  bool _loading = true;
  String _expandedFundoId = '';

  @override
  void initState() {
    super.initState();
    _fetchFundos();
  }

  Future<void> _fetchFundos() async {
    if (mounted) setState(() => _loading = true);
    try {
      final data = await ApiService.getFundos();
      if (mounted) setState(() => _fundos = data);
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _openFundoDialog([Map<String, dynamic>? fundo]) {
    final isEditing = fundo != null;
    final nombreCtrl = TextEditingController(text: isEditing ? fundo['nombre'] : '');
    bool isSaving = false;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Text(isEditing ? 'Editar Fundo' : 'Nuevo Fundo', style: GoogleFonts.inter(fontWeight: FontWeight.bold)),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('NOMBRE DEL FUNDO', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600)),
              const SizedBox(height: 4),
              TextField(
                controller: nombreCtrl,
                decoration: InputDecoration(
                  hintText: 'Ej. Fundo Sur',
                  filled: true,
                  fillColor: Colors.grey.shade50,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade200)),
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
                  if (isEditing) await ApiService.updateFundo(fundo['id'], {'nombre': nombre});
                  else await ApiService.createFundo({'nombre': nombre});
                  if (mounted) {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(isEditing ? 'Fundo actualizado' : 'Fundo creado')));
                    _fetchFundos();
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

  void _openLoteDialog(String fundoId, [Map<String, dynamic>? lote]) {
    final isEditing = lote != null;
    final nombreCtrl = TextEditingController(text: isEditing ? lote['nombre'] : '');
    final haCtrl = TextEditingController(text: isEditing && lote['hectareas'] != null ? lote['hectareas'].toString() : '');
    bool isSaving = false;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Text(isEditing ? 'Editar Lote' : 'Nuevo Lote', style: GoogleFonts.inter(fontWeight: FontWeight.bold)),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('NOMBRE DEL LOTE', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600)),
              const SizedBox(height: 4),
              TextField(
                controller: nombreCtrl,
                decoration: InputDecoration(
                  hintText: 'Ej. Lote 1',
                  filled: true,
                  fillColor: Colors.grey.shade50,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade200)),
                ),
              ),
              const SizedBox(height: 12),
              Text('HECTÁREAS (Opcional)', style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600)),
              const SizedBox(height: 4),
              TextField(
                controller: haCtrl,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                decoration: InputDecoration(
                  hintText: 'Ej. 12.5',
                  filled: true,
                  fillColor: Colors.grey.shade50,
                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade200)),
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
                final ha = double.tryParse(haCtrl.text.trim());
                if (nombre.isEmpty) return;
                setDialogState(() => isSaving = true);
                try {
                  final payload = {'nombre': nombre, 'hectareas': ha};
                  if (isEditing) await ApiService.updateLote(fundoId, lote['id'], payload);
                  else await ApiService.createLote(fundoId, payload);
                  if (mounted) {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(isEditing ? 'Lote actualizado' : 'Lote creado')));
                    _fetchFundos();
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

  void _deleteFundo(Map<String, dynamic> fundo) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Eliminar Fundo'),
        content: Text('¿Seguro que desea eliminar el fundo ${fundo['nombre']}?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancelar')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Eliminar', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;
    
    try {
      await ApiService.deleteFundo(fundo['id']);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Fundo eliminado')));
        _fetchFundos();
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: \$e'), backgroundColor: Colors.red));
    }
  }

  void _deleteLote(String fundoId, Map<String, dynamic> lote) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Eliminar Lote'),
        content: Text('¿Seguro que desea eliminar el lote ${lote['nombre']}?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancelar')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Eliminar', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;
    
    try {
      await ApiService.deleteLote(fundoId, lote['id']);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Lote eliminado')));
        _fetchFundos();
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: \$e'), backgroundColor: Colors.red));
    }
  }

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
              const Icon(Icons.location_on, color: Color(0xFF10B981), size: 28),
              const SizedBox(width: 8),
              Expanded(child: Text('Fundos y Lotes', style: GoogleFonts.inter(fontSize: 24, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B)))),
            ],
          ),
          const SizedBox(height: 4),
          Text('Gestione sus fundos (sectores principales) y divídalos en lotes para la cosecha.', style: GoogleFonts.inter(fontSize: 13, color: Colors.grey.shade600)),
          const SizedBox(height: 16),
          Align(
            alignment: Alignment.centerLeft,
            child: ElevatedButton.icon(
              icon: const Icon(Icons.add, size: 18, color: Colors.white),
              label: Text('Dar de Alta Fundo', style: GoogleFonts.inter(fontWeight: FontWeight.bold, color: Colors.white)),
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF10B981), padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
              onPressed: () => _openFundoDialog(),
            ),
          ),
          const SizedBox(height: 24),

          // Lista de fundos
          if (_loading)
            const Center(child: Padding(padding: EdgeInsets.all(32.0), child: CircularProgressIndicator(color: Color(0xFF10B981))))
          else if (_fundos.isEmpty)
            Center(
              child: Padding(
                padding: const EdgeInsets.all(32.0),
                child: Column(
                  children: [
                    const Icon(Icons.location_on, size: 48, color: Colors.grey),
                    const SizedBox(height: 16),
                    Text('No hay fundos registrados', style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.grey.shade700)),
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
                itemCount: _fundos.length,
                separatorBuilder: (_, __) => Divider(height: 1, color: Colors.grey.shade100),
                itemBuilder: (ctx, i) {
                  final fundo = _fundos[i];
                  final isExpanded = _expandedFundoId == fundo['id'];
                  final List lotes = fundo['lotes'] ?? [];

                  return Column(
                    children: [
                      InkWell(
                        onTap: () => setState(() => _expandedFundoId = isExpanded ? '' : fundo['id']),
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(color: const Color(0xFFECFDF5), borderRadius: BorderRadius.circular(8)),
                                child: const Icon(Icons.location_on, color: Color(0xFF10B981), size: 20),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(fundo['nombre'], style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 15, color: const Color(0xFF1E293B))),
                                    Text('${lotes.length} lotes registrados', style: GoogleFonts.inter(fontSize: 12, color: Colors.grey.shade500)),
                                  ],
                                ),
                              ),
                              IconButton(
                                icon: const Icon(Icons.edit, size: 20, color: Colors.blueAccent),
                                onPressed: () => _openFundoDialog(fundo),
                                constraints: const BoxConstraints(),
                                padding: const EdgeInsets.all(8),
                              ),
                              IconButton(
                                icon: const Icon(Icons.delete, size: 20, color: Colors.redAccent),
                                onPressed: () => _deleteFundo(fundo),
                                constraints: const BoxConstraints(),
                                padding: const EdgeInsets.all(8),
                              ),
                              Icon(isExpanded ? Icons.keyboard_arrow_up : Icons.keyboard_arrow_down, color: Colors.grey.shade400),
                            ],
                          ),
                        ),
                      ),
                      if (isExpanded)
                        Container(
                          color: Colors.grey.shade50,
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Expanded(
                                    child: Row(
                                      children: [
                                        const Icon(Icons.layers, size: 16, color: Color(0xFF10B981)),
                                        const SizedBox(width: 8),
                                        Expanded(
                                          child: Text(
                                            'Lotes en ${fundo['nombre']}', 
                                            style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.grey.shade700),
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  TextButton.icon(
                                    onPressed: () => _openLoteDialog(fundo['id']),
                                    icon: const Icon(Icons.add, size: 16),
                                    label: const Text('Añadir Lote'),
                                    style: TextButton.styleFrom(foregroundColor: const Color(0xFF10B981), padding: EdgeInsets.zero, minimumSize: const Size(0, 0)),
                                  )
                                ],
                              ),
                              const SizedBox(height: 12),
                              if (lotes.isEmpty)
                                Text('No hay lotes en este fundo.', style: GoogleFonts.inter(fontSize: 12, color: Colors.grey.shade400, fontStyle: FontStyle.italic))
                              else
                                ...lotes.map((lote) => Container(
                                      margin: const EdgeInsets.only(bottom: 8),
                                      padding: const EdgeInsets.all(12),
                                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.grey.shade200)),
                                      child: Row(
                                        children: [
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Text(lote['nombre'], style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 14)),
                                                Text(lote['hectareas'] != null ? '${lote['hectareas']} hectáreas' : 'Superficie no definida', style: GoogleFonts.inter(fontSize: 11, color: Colors.grey.shade500)),
                                              ],
                                            ),
                                          ),
                                          IconButton(
                                            icon: const Icon(Icons.edit, size: 16, color: Colors.blueAccent),
                                            onPressed: () => _openLoteDialog(fundo['id'], lote),
                                            constraints: const BoxConstraints(),
                                            padding: const EdgeInsets.all(4),
                                          ),
                                          IconButton(
                                            icon: const Icon(Icons.delete, size: 16, color: Colors.redAccent),
                                            onPressed: () => _deleteLote(fundo['id'], lote),
                                            constraints: const BoxConstraints(),
                                            padding: const EdgeInsets.all(4),
                                          ),
                                        ],
                                      ),
                                    )),
                            ],
                          ),
                        )
                    ],
                  );
                },
              ),
            )
        ],
      ),
    );
  }
}
