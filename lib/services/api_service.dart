import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  // Use http://10.0.2.2:5000/api for Android emulator, http://localhost:5000/api for iOS/Web/Desktop
  static const String baseUrl = "http://localhost:5000/api";

  static Future<Map<String, String>> _getHeaders() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('auth_token') ?? '';
    return {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    };
  }

  // Auth: Send OTP
  static Future<Map<String, dynamic>> sendOtp(String email) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/send-otp'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email}),
    );
    return jsonDecode(response.body);
  }

  // Auth: Verify OTP
  static Future<Map<String, dynamic>> verifyOtp({
    required String email,
    required String otp,
    String? name,
    String? password,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/verify-otp'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'email': email,
        'otp': otp,
        if (name != null) 'name': name,
        if (password != null) 'password': password,
      }),
    );
    
    final data = jsonDecode(response.body);
    if (response.statusCode == 200 || response.statusCode == 201) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('auth_token', data['token'] ?? '');
      await prefs.setString('user_name', data['name'] ?? '');
      await prefs.setString('user_email', data['email'] ?? '');
    }
    return data;
  }

  // Auth: Login
  static Future<Map<String, dynamic>> login(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'email': email, 'password': password}),
    );
    
    final data = jsonDecode(response.body);
    if (response.statusCode == 200) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('auth_token', data['token'] ?? '');
      await prefs.setString('user_name', data['name'] ?? '');
      await prefs.setString('user_email', data['email'] ?? '');
    }
    return data;
  }

  // Auth: Register
  static Future<Map<String, dynamic>> register(String name, String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/register'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'name': name, 'email': email, 'password': password}),
    );
    
    final data = jsonDecode(response.body);
    if (response.statusCode == 201) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('auth_token', data['token'] ?? '');
      await prefs.setString('user_name', data['name'] ?? '');
      await prefs.setString('user_email', data['email'] ?? '');
    }
    return data;
  }

  // Auth: Logout
  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('auth_token');
    await prefs.remove('user_name');
    await prefs.remove('user_email');
  }

  // Profile: Get user profile details
  static Future<Map<String, dynamic>> getProfile() async {
    final response = await http.get(
      Uri.parse('$baseUrl/profile'),
      headers: await _getHeaders(),
    );
    return jsonDecode(response.body);
  }

  // Profile: Update user profile
  static Future<Map<String, dynamic>> updateProfile(Map<String, dynamic> body) async {
    final response = await http.put(
      Uri.parse('$baseUrl/profile'),
      headers: await _getHeaders(),
      body: jsonEncode(body),
    );
    return jsonDecode(response.body);
  }

  // Jobs: Fetch all job listings
  static Future<List<dynamic>> getJobs() async {
    final response = await http.get(Uri.parse('$baseUrl/jobs'));
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    }
    return [];
  }

  // Jobs: Fetch details
  static Future<Map<String, dynamic>> getJobDetails(int jobId) async {
    final response = await http.get(Uri.parse('$baseUrl/jobs/$jobId'));
    return jsonDecode(response.body);
  }

  // Applications: Submit
  static Future<Map<String, dynamic>> submitApplication(int jobId, String coverLetter) async {
    final response = await http.post(
      Uri.parse('$baseUrl/applications'),
      headers: await _getHeaders(),
      body: jsonEncode({'jobId': jobId, 'coverLetter': coverLetter}),
    );
    return jsonDecode(response.body);
  }

  // Applications: Fetch list
  static Future<List<dynamic>> getApplications() async {
    final response = await http.get(
      Uri.parse('$baseUrl/applications'),
      headers: await _getHeaders(),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    }
    return [];
  }

  // Applications: Move pipeline status
  static Future<Map<String, dynamic>> updateApplicationStatus(int appID, String status) async {
    final response = await http.put(
      Uri.parse('$baseUrl/applications/$appID'),
      headers: await _getHeaders(),
      body: jsonEncode({'status': status}),
    );
    return jsonDecode(response.body);
  }

  // Bookmarks: Get saved jobs list
  static Future<List<dynamic>> getSavedJobs() async {
    final response = await http.get(
      Uri.parse('$baseUrl/saved-jobs'),
      headers: await _getHeaders(),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    }
    return [];
  }

  // Bookmarks: Save
  static Future<Map<String, dynamic>> saveJob(int jobId, String notes) async {
    final response = await http.post(
      Uri.parse('$baseUrl/saved-jobs'),
      headers: await _getHeaders(),
      body: jsonEncode({'jobId': jobId, 'notes': notes}),
    );
    return jsonDecode(response.body);
  }

  // Bookmarks: Delete
  static Future<Map<String, dynamic>> deleteSavedJob(int jobId) async {
    final response = await http.delete(
      Uri.parse('$baseUrl/saved-jobs/$jobId'),
      headers: await _getHeaders(),
    );
    return jsonDecode(response.body);
  }

  // Chats: Get conversations
  static Future<List<dynamic>> getMessages(String company) async {
    final response = await http.get(
      Uri.parse('$baseUrl/messages/$company'),
      headers: await _getHeaders(),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    }
    return [];
  }

  // Chats: Send message
  static Future<Map<String, dynamic>> sendMessage(String company, String text) async {
    final response = await http.post(
      Uri.parse('$baseUrl/messages/$company'),
      headers: await _getHeaders(),
      body: jsonEncode({'text': text}),
    );
    return jsonDecode(response.body);
  }

  // Support: Submit Ticket
  static Future<Map<String, dynamic>> submitTicket(String subject, String category, String message) async {
    final response = await http.post(
      Uri.parse('$baseUrl/tickets'),
      headers: await _getHeaders(),
      body: jsonEncode({'subject': subject, 'category': category, 'message': message}),
    );
    return jsonDecode(response.body);
  }

  // Support: Fetch tickets logs
  static Future<List<dynamic>> getTickets() async {
    final response = await http.get(
      Uri.parse('$baseUrl/tickets'),
      headers: await _getHeaders(),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    }
    return [];
  }
}
