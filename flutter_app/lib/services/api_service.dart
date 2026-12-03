import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  static const String baseUrl = 'https://agromonitor-backend-i07f.onrender.com/api';

  static Future<Map<String, String>> _getHeaders() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('jwt_token');
    return {
      'Content-Type': 'application/json',
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }

  static String _extractErrorMessage(http.Response res, String fallback) {
    try {
      final decoded = jsonDecode(res.body);
      if (decoded is Map<String, dynamic>) {
        final error = decoded['error'];
        if (error is String && error.trim().isNotEmpty) {
          return error;
        }
      }
    } catch (_) {
      // El cuerpo de la respuesta no es JSON válido (ej. 502/503 de Render)
    }
    return '$fallback (HTTP ${res.statusCode})';
  }

  // Auth
  static Future<Map<String, dynamic>> login(String identificador, String password) async {
    final res = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'identificador': identificador, 'password': password}),
    );
    if (res.statusCode == 200) {
      final data = jsonDecode(res.body);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('jwt_token', data['token']);
      if (data['usuario'] != null && data['usuario']['rol'] != null) {
        await prefs.setString('user_rol', data['usuario']['rol']);
      }
      return data;
    }
    throw Exception(_extractErrorMessage(res, 'Error en login'));
  }

  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('jwt_token');
    await prefs.remove('user_rol');
  }

  // Dashboard
  static Future<Map<String, dynamic>> getDashboardStats() async {
    final res = await http.get(Uri.parse('$baseUrl/cosecha/dashboard'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is Map<String, dynamic>) ? json : (json['data'] ?? json);
    }
    throw Exception(_extractErrorMessage(res, 'Error cargando estadísticas'));
  }

  // Usuarios (Capataces)
  static Future<List<dynamic>> getUsuarios() async {
    final res = await http.get(Uri.parse('$baseUrl/usuarios'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception(_extractErrorMessage(res, 'Error cargando usuarios'));
  }

  static Future<dynamic> createUsuario(Map<String, dynamic> data) async {
    final res = await http.post(Uri.parse('$baseUrl/auth/register'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200 || res.statusCode == 201) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al crear usuario'));
  }

  static Future<dynamic> updateUsuario(String id, Map<String, dynamic> data) async {
    final res = await http.put(Uri.parse('$baseUrl/usuarios/$id'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al actualizar usuario'));
  }

  static Future<dynamic> deleteUsuario(String id) async {
    final res = await http.delete(Uri.parse('$baseUrl/usuarios/$id'), headers: await _getHeaders());
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al eliminar usuario'));
  }

  // Fundos
  static Future<List<dynamic>> getFundos() async {
    final res = await http.get(Uri.parse('$baseUrl/fundos'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception(_extractErrorMessage(res, 'Error cargando fundos'));
  }

  static Future<dynamic> createFundo(Map<String, dynamic> data) async {
    final res = await http.post(Uri.parse('$baseUrl/fundos'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200 || res.statusCode == 201) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al crear fundo'));
  }

  static Future<dynamic> updateFundo(String id, Map<String, dynamic> data) async {
    final res = await http.put(Uri.parse('$baseUrl/fundos/$id'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al actualizar fundo'));
  }

  static Future<dynamic> deleteFundo(String id) async {
    final res = await http.delete(Uri.parse('$baseUrl/fundos/$id'), headers: await _getHeaders());
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al eliminar fundo'));
  }

  // Lotes
  static Future<dynamic> createLote(String fundoId, Map<String, dynamic> data) async {
    final res = await http.post(Uri.parse('$baseUrl/fundos/$fundoId/lotes'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200 || res.statusCode == 201) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al crear lote'));
  }

  static Future<dynamic> updateLote(String fundoId, String loteId, Map<String, dynamic> data) async {
    final res = await http.put(Uri.parse('$baseUrl/fundos/$fundoId/lotes/$loteId'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al actualizar lote'));
  }

  static Future<dynamic> deleteLote(String fundoId, String loteId) async {
    final res = await http.delete(Uri.parse('$baseUrl/fundos/$fundoId/lotes/$loteId'), headers: await _getHeaders());
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al eliminar lote'));
  }

  // Cuadrillas
  static Future<List<dynamic>> getCuadrillas() async {
    final res = await http.get(Uri.parse('$baseUrl/cuadrillas'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception(_extractErrorMessage(res, 'Error cargando cuadrillas'));
  }

  static Future<dynamic> createCuadrilla(Map<String, dynamic> data) async {
    final res = await http.post(Uri.parse('$baseUrl/cuadrillas'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200 || res.statusCode == 201) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al crear cuadrilla'));
  }

  static Future<dynamic> updateCuadrilla(String id, Map<String, dynamic> data) async {
    final res = await http.put(Uri.parse('$baseUrl/cuadrillas/$id'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al actualizar cuadrilla'));
  }

  static Future<dynamic> deleteCuadrilla(String id) async {
    final res = await http.delete(Uri.parse('$baseUrl/cuadrillas/$id'), headers: await _getHeaders());
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al eliminar cuadrilla'));
  }

  static Future<List<dynamic>> getCapatacesDisponibles() async {
    final res = await http.get(Uri.parse('$baseUrl/cuadrillas/capataces'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception(_extractErrorMessage(res, 'Error al obtener capataces'));
  }

  // Jornaleros
  static Future<List<dynamic>> getJornaleros() async {
    final res = await http.get(Uri.parse('$baseUrl/jornaleros'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception(_extractErrorMessage(res, 'Error cargando jornaleros'));
  }

  static Future<dynamic> createJornalero(Map<String, dynamic> data) async {
    final res = await http.post(Uri.parse('$baseUrl/jornaleros'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200 || res.statusCode == 201) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al crear jornalero'));
  }

  static Future<dynamic> updateJornalero(String id, Map<String, dynamic> data) async {
    final res = await http.put(Uri.parse('$baseUrl/jornaleros/$id'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al actualizar jornalero'));
  }

  static Future<dynamic> deleteJornalero(String id) async {
    final res = await http.delete(Uri.parse('$baseUrl/jornaleros/$id'), headers: await _getHeaders());
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(_extractErrorMessage(res, 'Error al eliminar jornalero'));
  }

  // Sincronización
  static Future<dynamic> syncCosecha(List<Map<String, dynamic>> registros) async {
    try {
      final res = await http
          .post(
            Uri.parse('$baseUrl/cosecha/sync'),
            headers: await _getHeaders(),
            body: jsonEncode({'registros': registros}),
          )
          .timeout(const Duration(seconds: 25));
      if (res.statusCode == 200) return jsonDecode(res.body);
      throw Exception(_extractErrorMessage(res, 'Error al sincronizar'));
    } on TimeoutException {
      throw Exception(
        'Tiempo de espera agotado al conectar con el servidor. Intenta nuevamente en unos segundos.',
      );
    } on SocketException {
      throw Exception(
        'Sin conexión a internet. Los registros permanecen guardados localmente.',
      );
    }
  }
}
