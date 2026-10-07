import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:nfc_manager/nfc_manager.dart';
import '../services/api_service.dart';
import 'login_screen.dart';
import 'dart:typed_data';


class NFCTerminalScreen extends StatefulWidget {
  const NFCTerminalScreen({super.key});

  @override
  State<NFCTerminalScreen> createState() => _NFCTerminalScreenState();
}

class _NFCTerminalScreenState extends State<NFCTerminalScreen> {
  bool _isScanning = false;
  List<String> _lecturas = [];

  @override
  void dispose() {
    NfcManager.instance.stopSession();
    super.dispose();
  }

  void _startNFC() async {
    bool isAvailable = await NfcManager.instance.isAvailable();
    if (!isAvailable) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('NFC no disponible en este dispositivo (o estás en el emulador de Linux)'), backgroundColor: Colors.red),
      );
      return;
    }

    setState(() {
      _isScanning = true;
    });

    NfcManager.instance.startSession(
      pollingOptions: {NfcPollingOption.iso14443, NfcPollingOption.iso15693, NfcPollingOption.iso18092},
      onDiscovered: (NfcTag tag) async {
      // Extraer el UID (identificador único de la pulsera) desde los datos raw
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

      String uid = 'DESCONOCIDO';
      if (identifier != null) {
        uid = identifier.map((e) => e.toRadixString(16).padLeft(2, '0').toUpperCase()).join(':');
      }

      setState(() {
        _lecturas.insert(0, "$uid - ${TimeOfDay.now().format(context)}");
        _isScanning = false;
      });

      NfcManager.instance.stopSession();
      
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Jaba registrada: $uid'), backgroundColor: const Color(0xFF34D399)),
      );
    });
  }

  void _stopNFC() {
    NfcManager.instance.stopSession();
    setState(() {
      _isScanning = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF060D12),
      appBar: AppBar(
        title: Text('Terminal NFC', style: GoogleFonts.inter(fontWeight: FontWeight.bold)),
        backgroundColor: const Color(0xFF0F172A),
        actions: [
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
      body: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Status bar
            Container(
              padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 16),
              decoration: BoxDecoration(
                color: _isScanning ? const Color(0xFF34D399).withValues(alpha: 0.2) : Colors.white.withValues(alpha: 0.05),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: _isScanning ? const Color(0xFF34D399) : Colors.transparent),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    _isScanning ? Icons.sensors : Icons.sensors_off,
                    color: _isScanning ? const Color(0xFF34D399) : Colors.white54,
                    size: 16,
                  ),
                  const SizedBox(width: 8),
                  Text(
                    _isScanning ? 'ESPERANDO PULSERA NFC...' : 'ANTENA INACTIVA',
                    style: GoogleFonts.inter(
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                      color: _isScanning ? const Color(0xFF34D399) : Colors.white54,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 32),

            // Big NFC Button
            GestureDetector(
              onTap: _isScanning ? _stopNFC : _startNFC,
              child: Container(
                height: 200,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: _isScanning ? const Color(0xFF10B981) : const Color(0xFF1E293B),
                  boxShadow: [
                    if (_isScanning)
                      BoxShadow(color: const Color(0xFF10B981).withValues(alpha: 0.4), blurRadius: 40, spreadRadius: 10)
                  ],
                ),
                child: Center(
                  child: Icon(
                    Icons.nfc,
                    size: 80,
                    color: _isScanning ? Colors.white : Colors.white54,
                  ),
                ),
              ),
            ),
            
            const SizedBox(height: 16),
            Text(
              _isScanning ? 'ACERCA LA PULSERA AL CELULAR' : 'TOCA PARA INICIAR LECTURA',
              textAlign: TextAlign.center,
              style: GoogleFonts.inter(
                fontSize: 14,
                fontWeight: FontWeight.bold,
                color: Colors.white,
              ),
            ),

            const SizedBox(height: 48),
            Text(
              'JABAS REGISTRADAS HOY',
              style: GoogleFonts.inter(
                fontSize: 12,
                fontWeight: FontWeight.bold,
                color: Colors.white54,
              ),
            ),
            const SizedBox(height: 12),
            
            Expanded(
              child: _lecturas.isEmpty 
                ? Center(
                    child: Text(
                      'No hay registros aún.',
                      style: GoogleFonts.inter(color: Colors.white38),
                    ),
                  )
                : ListView.builder(
                    itemCount: _lecturas.length,
                    itemBuilder: (context, index) {
                      return Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.05),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: Colors.white.withValues(alpha: 0.05)),
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.check_circle, color: Color(0xFF34D399), size: 20),
                            const SizedBox(width: 12),
                            Text(
                              _lecturas[index],
                              style: GoogleFonts.inter(
                                fontSize: 14,
                                color: Colors.white,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
            )
          ],
        ),
      ),
    );
  }
}
