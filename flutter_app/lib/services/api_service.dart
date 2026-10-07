import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  static const String baseUrl = 'https://agromonitor-backend-i07f.onrender.com/api';

  static Future<Map<String, dynamic>> login(String identificador, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'identificador': identificador,
        'password': password,
      }),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      final token = data['token'];
      final user = data['usuario'];
      
      // Guardar sesión localmente para mantener abierta
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('jwt_token', token);
      await prefs.setString('user_rol', user['rol']);
      await prefs.setString('user_nombre', user['nombre']);
      
      return data;
    } else {
      final error = jsonDecode(response.body);
      throw Exception(error['error'] ?? 'Error al iniciar sesión');
    }
  }

  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('jwt_token');
    await prefs.remove('user_rol');
    await prefs.remove('user_nombre');
  }

  static Future<bool> isLoggedIn() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.containsKey('jwt_token');
  }

  static Future<Map<String, String>> _getHeaders() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('jwt_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    };
  }

  static Future<List<dynamic>> getJornaleros() async {
    final res = await http.get(Uri.parse('$baseUrl/jornaleros'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception('Error cargando jornaleros');
  }

  static Future<List<dynamic>> getFundos() async {
    final res = await http.get(Uri.parse('$baseUrl/fundos'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception('Error cargando fundos');
  }

  static Future<List<dynamic>> getCuadrillas() async {
    final res = await http.get(Uri.parse('$baseUrl/cuadrillas'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is List) ? json : (json['data'] ?? []);
    }
    throw Exception('Error cargando cuadrillas');
  }

  static Future<void> syncCosecha(List<Map<String, dynamic>> registros) async {
    final res = await http.post(
      Uri.parse('$baseUrl/cosecha/sync'),
      headers: await _getHeaders(),
      body: jsonEncode({'registros': registros}),
    );
    if (res.statusCode != 200 && res.statusCode != 201) {
      throw Exception('Error sincronizando cosecha');
    }
  }

  static Future<Map<String, dynamic>> getDashboardStats() async {
    final res = await http.get(Uri.parse('$baseUrl/cosecha/dashboard'), headers: await _getHeaders());
    if (res.statusCode == 200) {
      final json = jsonDecode(res.body);
      return (json is Map<String, dynamic>) ? json : (json['data'] ?? json);
    }
    throw Exception('Error cargando estadísticas');
  }
}
