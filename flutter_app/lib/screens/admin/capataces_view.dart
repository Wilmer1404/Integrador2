import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../services/api_service.dart';

class CapatacesView extends StatefulWidget {
  const CapatacesView({super.key});

  @override
  State<CapatacesView> createState() => _CapatacesViewState();
}

class _CapatacesViewState extends State<CapatacesView> {
  List<dynamic> _usuarios = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  Future<void> _fetchData() async {
    if (mounted) setState(() => _loading = true);
    try {
      final res = await ApiService.getUsuarios();
      if (mounted) {
        setState(() {
          _usuarios = res.where((u) => u['rol'] == 'CAPATAZ' || u['rol'] == 'ADMINISTRADOR').toList();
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

  void _openUsuarioDialog([Map<String, dynamic>? usuario]) {
    final isEditing = usuario != null;
    final emailCtrl = TextEditingController(text: isEditing ? usuario['email'] : '');
    final nombreCtrl = TextEditingController(text: isEditing ? usuario['nombre'] : '');
    final apellidosCtrl = TextEditingController(text: isEditing ? usuario['apellidos'] : '');
    final passCtrl = TextEditingController();
    String selectedRol = isEditing ? usuario['rol'] : 'CAPATAZ';
    bool isSaving = false;

    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: Text(isEditing ? 'Editar Usuario' : 'Nuevo Usuario', style: GoogleFonts.inter(fontWeight: FontWeight.bold)),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildLabel('EMAIL (INICIO DE SESIÓN)'),
                _buildTextField(emailCtrl, 'Ej. juan@agromonitor.com'),
                const SizedBox(height: 12),
                if (!isEditing) ...[
                  _buildLabel('CONTRASEÑA TEMPORAL'),
                  _buildTextField(passCtrl, 'Mínimo 6 caracteres', obscure: true),
                  const SizedBox(height: 12),
                ],
                Row(
                  children: [
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [_buildLabel('NOMBRES'), _buildTextField(nombreCtrl, 'Juan')])),
                    const SizedBox(width: 8),
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [_buildLabel('APELLIDOS'), _buildTextField(apellidosCtrl, 'Pérez')])),
                  ],
                ),
                const SizedBox(height: 12),
                _buildLabel('ROL DEL SISTEMA'),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  decoration: BoxDecoration(color: Colors.grey.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.grey.shade200)),
                  child: DropdownButtonHideUnderline(
                    child: DropdownButton<String>(
                      isExpanded: true,
                      value: selectedRol,
                      items: const [
                        DropdownMenuItem(value: 'CAPATAZ', child: Text('Capataz de Campo')),
                        DropdownMenuItem(value: 'ADMINISTRADOR', child: Text('Administrador')),
                      ],
                      onChanged: (val) => setDialogState(() => selectedRol = val!),
                    ),
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: isSaving ? null : () => Navigator.pop(ctx),
              child: Text('Cancelar', style: GoogleFonts.inter(color: Colors.grey.shade600)),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF10B981), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
              onPressed: isSaving ? null : () async {
                final em = emailCtrl.text.trim();
                final nom = nombreCtrl.text.trim();
                final ape = apellidosCtrl.text.trim();
                final pass = passCtrl.text.trim();
                
                if (em.isEmpty || nom.isEmpty || ape.isEmpty || (!isEditing && pass.isEmpty)) {
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Por favor complete todos los campos requeridos')));
                  return;
                }
                
                setDialogState(() => isSaving = true);
                try {
                  final payload = {
                    'email': em,
                    'nombre': nom,
                    'apellidos': ape,
                    'rol': selectedRol,
                    'activo': true
                  };
                  if (!isEditing) payload['password'] = pass;

                  if (isEditing) await ApiService.updateUsuario(usuario['id'], payload);
                  else await ApiService.createUsuario(payload);
                  
                  if (mounted) {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(isEditing ? 'Usuario actualizado' : 'Usuario registrado')));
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

  void _deleteUsuario(Map<String, dynamic> u) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Eliminar Usuario'),
        content: Text('¿Seguro que desea eliminar al usuario ${u['nombre']}?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancelar')),
          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Eliminar', style: TextStyle(color: Colors.red))),
        ],
      ),
    );
    if (confirm != true) return;
    
    try {
      await ApiService.deleteUsuario(u['id']);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Usuario eliminado')));
        _fetchData();
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e'), backgroundColor: Colors.red));
    }
  }

  Widget _buildLabel(String text) => Padding(
    padding: const EdgeInsets.only(bottom: 4),
    child: Text(text, style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey.shade600)),
  );

  Widget _buildTextField(TextEditingController ctrl, String hint, {bool obscure = false}) => TextField(
    controller: ctrl,
    obscureText: obscure,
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
          Row(
            children: [
              const Icon(Icons.security, color: Color(0xFF3B82F6), size: 28),
              const SizedBox(width: 8),
              Expanded(child: Text('Usuarios y Capataces', style: GoogleFonts.inter(fontSize: 24, fontWeight: FontWeight.bold, color: const Color(0xFF1E293B)))),
            ],
          ),
          const SizedBox(height: 4),
          Text('Gestione los accesos al sistema administrativo y terminales móviles.', style: GoogleFonts.inter(fontSize: 13, color: Colors.grey.shade600)),
          const SizedBox(height: 16),
          Align(
            alignment: Alignment.centerLeft,
            child: ElevatedButton.icon(
              icon: const Icon(Icons.add, size: 18, color: Colors.white),
              label: Text('Crear Usuario', style: GoogleFonts.inter(fontWeight: FontWeight.bold, color: Colors.white)),
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF3B82F6), padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
              onPressed: () => _openUsuarioDialog(),
            ),
          ),
          const SizedBox(height: 24),

          if (_loading)
            const Center(child: Padding(padding: EdgeInsets.all(32.0), child: CircularProgressIndicator(color: Color(0xFF3B82F6))))
          else if (_usuarios.isEmpty)
            Center(
              child: Padding(
                padding: const EdgeInsets.all(32.0),
                child: Column(
                  children: [
                    const Icon(Icons.security, size: 48, color: Colors.grey),
                    const SizedBox(height: 16),
                    Text('No hay usuarios registrados', style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.grey.shade700)),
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
                itemCount: _usuarios.length,
                separatorBuilder: (_, __) => Divider(height: 1, color: Colors.grey.shade100),
                itemBuilder: (ctx, i) {
                  final u = _usuarios[i];
                  return Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        Container(
                          width: 40, height: 40,
                          decoration: BoxDecoration(color: const Color(0xFFEFF6FF), borderRadius: BorderRadius.circular(10)),
                          child: Center(child: Text(u['nombre'].toString().substring(0, 1), style: GoogleFonts.inter(fontWeight: FontWeight.bold, color: const Color(0xFF3B82F6), fontSize: 18))),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('${u['nombre']} ${u['apellidos']}', style: GoogleFonts.inter(fontWeight: FontWeight.bold, fontSize: 15, color: const Color(0xFF1E293B))),
                              Text(u['email'], style: GoogleFonts.inter(fontSize: 12, color: Colors.grey.shade500)),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: u['rol'] == 'ADMINISTRADOR' ? const Color(0xFFEFF6FF) : const Color(0xFFF3F4F6),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(u['rol'], style: GoogleFonts.inter(fontSize: 10, fontWeight: FontWeight.bold, color: u['rol'] == 'ADMINISTRADOR' ? const Color(0xFF2563EB) : Colors.grey.shade700)),
                        ),
                        const SizedBox(width: 8),
                        IconButton(
                          icon: const Icon(Icons.edit, size: 20, color: Colors.blueAccent),
                          onPressed: () => _openUsuarioDialog(u),
                          constraints: const BoxConstraints(),
                          padding: const EdgeInsets.all(4),
                        ),
                        IconButton(
                          icon: const Icon(Icons.delete, size: 20, color: Colors.redAccent),
                          onPressed: () => _deleteUsuario(u),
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
