import 'dart:convert';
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
    throw Exception('Error en login: ${res.body}');
  }

  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('jwt_token');
  }

  // Dashboard
  static Future<Map<String, dynamic>> getDashboardStats() async {
    final res = await http.get(Uri.parse('$baseUrl/cosecha/dashboard'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is Map<String, dynamic>) ? json : (json['data'] ?? json);
    }
    throw Exception('Error cargando estadísticas');
  }

  // Usuarios (Capataces)
  static Future<List<dynamic>> getUsuarios() async {
    final res = await http.get(Uri.parse('$baseUrl/usuarios'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception('Error cargando usuarios');
  }

  static Future<dynamic> createUsuario(Map<String, dynamic> data) async {
    final res = await http.post(Uri.parse('$baseUrl/auth/register'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200 || res.statusCode == 201) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al crear usuario');
  }

  static Future<dynamic> updateUsuario(String id, Map<String, dynamic> data) async {
    final res = await http.put(Uri.parse('$baseUrl/usuarios/$id'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al actualizar usuario');
  }

  static Future<dynamic> deleteUsuario(String id) async {
    final res = await http.delete(Uri.parse('$baseUrl/usuarios/$id'), headers: await _getHeaders());
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al eliminar usuario');
  }

  // Fundos
  static Future<List<dynamic>> getFundos() async {
    final res = await http.get(Uri.parse('$baseUrl/fundos'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception('Error cargando fundos');
  }

  static Future<dynamic> createFundo(Map<String, dynamic> data) async {
    final res = await http.post(Uri.parse('$baseUrl/fundos'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200 || res.statusCode == 201) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al crear fundo');
  }

  static Future<dynamic> updateFundo(String id, Map<String, dynamic> data) async {
    final res = await http.put(Uri.parse('$baseUrl/fundos/$id'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al actualizar fundo');
  }

  static Future<dynamic> deleteFundo(String id) async {
    final res = await http.delete(Uri.parse('$baseUrl/fundos/$id'), headers: await _getHeaders());
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al eliminar fundo');
  }

  // Lotes
  static Future<dynamic> createLote(String fundoId, Map<String, dynamic> data) async {
    final res = await http.post(Uri.parse('$baseUrl/fundos/$fundoId/lotes'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200 || res.statusCode == 201) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al crear lote');
  }

  static Future<dynamic> updateLote(String fundoId, String loteId, Map<String, dynamic> data) async {
    final res = await http.put(Uri.parse('$baseUrl/fundos/$fundoId/lotes/$loteId'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al actualizar lote');
  }

  static Future<dynamic> deleteLote(String fundoId, String loteId) async {
    final res = await http.delete(Uri.parse('$baseUrl/fundos/$fundoId/lotes/$loteId'), headers: await _getHeaders());
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al eliminar lote');
  }

  // Cuadrillas
  static Future<List<dynamic>> getCuadrillas() async {
    final res = await http.get(Uri.parse('$baseUrl/cuadrillas'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception('Error cargando cuadrillas');
  }

  static Future<dynamic> createCuadrilla(Map<String, dynamic> data) async {
    final res = await http.post(Uri.parse('$baseUrl/cuadrillas'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200 || res.statusCode == 201) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al crear cuadrilla');
  }

  static Future<dynamic> updateCuadrilla(String id, Map<String, dynamic> data) async {
    final res = await http.put(Uri.parse('$baseUrl/cuadrillas/$id'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al actualizar cuadrilla');
  }

  static Future<dynamic> deleteCuadrilla(String id) async {
    final res = await http.delete(Uri.parse('$baseUrl/cuadrillas/$id'), headers: await _getHeaders());
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al eliminar cuadrilla');
  }

  static Future<List<dynamic>> getCapatacesDisponibles() async {
    final res = await http.get(Uri.parse('$baseUrl/cuadrillas/capataces'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception('Error al obtener capataces');
  }

  // Jornaleros
  static Future<List<dynamic>> getJornaleros() async {
    final res = await http.get(Uri.parse('$baseUrl/jornaleros'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception('Error cargando jornaleros');
  }

  static Future<dynamic> createJornalero(Map<String, dynamic> data) async {
    final res = await http.post(Uri.parse('$baseUrl/jornaleros'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200 || res.statusCode == 201) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al crear jornalero');
  }

  static Future<dynamic> updateJornalero(String id, Map<String, dynamic> data) async {
    final res = await http.put(Uri.parse('$baseUrl/jornaleros/$id'), headers: await _getHeaders(), body: jsonEncode(data));
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al actualizar jornalero');
  }

  static Future<dynamic> deleteJornalero(String id) async {
    final res = await http.delete(Uri.parse('$baseUrl/jornaleros/$id'), headers: await _getHeaders());
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al eliminar jornalero');
  }

  // Sincronización
  static Future<dynamic> syncCosecha(List<Map<String, dynamic>> registros) async {
    final res = await http.post(
      Uri.parse('$baseUrl/cosecha/sync'),
      headers: await _getHeaders(),
      body: jsonEncode({'registros': registros}),
    );
    if (res.statusCode == 200) return jsonDecode(res.body);
    throw Exception(jsonDecode(res.body)['error'] ?? 'Error al sincronizar');
  }
}
