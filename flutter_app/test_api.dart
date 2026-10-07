import 'dart:io';
import 'package:http/http.dart' as http;
import 'dart:convert';

void main() async {
  const baseUrl = 'https://agromonitor-backend-i07f.onrender.com/api';
  
  // Test Jornaleros
  try {
    final res = await http.get(Uri.parse('\$baseUrl/jornaleros'));
    final json = jsonDecode(res.body);
    print('Jornaleros isList: \${json is List}');
  } catch (e) {
    print('Error jornaleros: \$e');
  }

  // Test Dashboard
  try {
    final res = await http.get(Uri.parse('\$baseUrl/cosecha/dashboard'));
    final json = jsonDecode(res.body);
    print('Dashboard isMap: \${json is Map}');
    print(json);
  } catch (e) {
    print('Error dashboard: \$e');
  }
}
