import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../main.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _nameController = TextEditingController();
  final _otpController = TextEditingController();
  
  bool _isSignUp = false;
  bool _isLoading = false;
  bool _otpSent = false;
  String _errorMessage = '';
  String _infoMessage = '';

  Future<void> _submit() async {
    setState(() {
      _isLoading = true;
      _errorMessage = '';
      _infoMessage = '';
    });

    final email = _emailController.text.trim();
    final password = _passwordController.text;
    final name = _nameController.text.trim();
    final otp = _otpController.text.trim();

    if (email.isEmpty || password.isEmpty || (_isSignUp && name.isEmpty)) {
      setState(() {
        _errorMessage = 'Please fill out all required fields.';
        _isLoading = false;
      });
      return;
    }

    try {
      if (!_otpSent) {
        // Stage 1: Send OTP code
        final result = await ApiService.sendOtp(email);
        if (result.containsKey('error')) {
          setState(() {
            _errorMessage = result['error'] ?? 'Failed to send OTP code.';
          });
        } else {
          setState(() {
            _otpSent = true;
            _infoMessage = 'Verification code sent! Please check your email or server console.';
          });
        }
      } else {
        // Stage 2: Verify OTP code
        if (otp.isEmpty) {
          setState(() {
            _errorMessage = 'Please enter the 6-digit OTP code.';
            _isLoading = false;
          });
          return;
        }

        final result = await ApiService.verifyOtp(
          email: email,
          otp: otp,
          name: _isSignUp ? name : null,
          password: password,
        );

        if (result.containsKey('token')) {
          if (mounted) {
            Navigator.pushReplacement(
              context,
              MaterialPageRoute(builder: (context) => const MainNavigationContainer()),
            );
          }
        } else {
          setState(() {
            _errorMessage = result['error'] ?? 'Invalid verification code.';
          });
        }
      }
    } catch (e) {
      setState(() {
        _errorMessage = 'Connection refused. Please start the backend server.';
      });
    } finally {
      setState(() {
        _isLoading = false;
      });
    }
  }

  Future<void> _loginDemo() async {
    setState(() {
      _isLoading = true;
      _errorMessage = '';
      _infoMessage = '';
    });
    try {
      final result = await ApiService.login('alex@hiredup.io', 'password');
      if (result.containsKey('token')) {
        if (mounted) {
          Navigator.pushReplacement(
            context,
            MaterialPageRoute(builder: (context) => const MainNavigationContainer()),
          );
        }
      } else {
        setState(() {
          _errorMessage = result['error'] ?? 'Demo login failed.';
        });
      }
    } catch (e) {
      setState(() {
        _errorMessage = 'Connection refused. Please start the server.';
      });
    } finally {
      setState(() {
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(28.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Logo Area
              const Icon(Icons.change_history, size: 72.0, color: Color(0xFF818CF8)),
              const SizedBox(height: 12.0),
              const Text(
                'HiredUp.io',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 28.0, fontWeight: FontWeight.extrabold, letterSpacing: -1.0),
              ),
              const SizedBox(height: 8.0),
              Text(
                _isSignUp ? 'Create an account to start applying' : 'Sign in to access your dashboard',
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.grey[500], fontSize: 13.0),
              ),
              const SizedBox(height: 32.0),

              // Validation errors
              if (_errorMessage.isNotEmpty)
                Container(
                  padding: const EdgeInsets.all(12.0),
                  decoration: BoxDecoration(
                    color: Colors.red[900]?.withOpacity(0.2),
                    border: Border.all(color: Colors.red),
                    borderRadius: BorderRadius.circular(8.0),
                  ),
                  child: Text(
                    _errorMessage,
                    style: const TextStyle(color: Colors.red, fontSize: 13.0),
                  ),
                ),
              const SizedBox(height: 16.0),

              // Info notification messages
              if (_infoMessage.isNotEmpty)
                Container(
                  padding: const EdgeInsets.all(12.0),
                  decoration: BoxDecoration(
                    color: Colors.cyan[900]?.withOpacity(0.2),
                    border: Border.all(color: Colors.cyan),
                    borderRadius: BorderRadius.circular(8.0),
                  ),
                  child: Text(
                    _infoMessage,
                    style: const TextStyle(color: Colors.cyanAccent, fontSize: 13.0),
                  ),
                ),
              const SizedBox(height: 16.0),

              // Inputs list
              if (!_otpSent) ...[
                if (_isSignUp) ...[
                  TextField(
                    controller: _nameController,
                    decoration: InputDecoration(
                      labelText: 'Full Name',
                      prefixIcon: const Icon(Icons.person_outline),
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(8.0)),
                    ),
                  ),
                  const SizedBox(height: 16.0),
                ],
                TextField(
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  decoration: InputDecoration(
                    labelText: 'Email Address',
                    prefixIcon: const Icon(Icons.email_outlined),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(8.0)),
                  ),
                ),
                const SizedBox(height: 16.0),
                TextField(
                  controller: _passwordController,
                  obscureText: true,
                  decoration: InputDecoration(
                    labelText: 'Password',
                    prefixIcon: const Icon(Icons.lock_outline),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(8.0)),
                  ),
                ),
              ] else ...[
                TextField(
                  controller: _otpController,
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  decoration: InputDecoration(
                    labelText: '6-Digit Verification Code (OTP)',
                    prefixIcon: const Icon(Icons.vpn_key_outlined),
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(8.0)),
                  ),
                ),
              ],
              const SizedBox(height: 24.0),

              // Submit button
              ElevatedButton(
                onPressed: _isLoading ? null : _submit,
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF6366F1),
                  padding: const EdgeInsets.symmetric(vertical: 16.0),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.0)),
                ),
                child: _isLoading
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : Text(_otpSent ? 'Verify & Login' : 'Send Verification Code', style: const TextStyle(fontSize: 16.0, fontWeight: FontWeight.bold, color: Colors.white)),
              ),
              const SizedBox(height: 16.0),

              const Row(
                children: [
                  Expanded(child: Divider()),
                  Padding(padding: EdgeInsets.symmetric(horizontal: 16.0), child: Text('or', style: TextStyle(color: Colors.grey))),
                  Expanded(child: Divider()),
                ],
              ),
              const SizedBox(height: 16.0),

              // Demo shortcut button
              OutlinedButton.icon(
                onPressed: _isLoading ? null : _loginDemo,
                icon: const Text('⚡'),
                label: const Text('Sign In as Alex Kim (Demo)'),
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(vertical: 14.0),
                  side: const BorderSide(color: Color(0xFF818CF8)),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.0)),
                ),
              ),
              const SizedBox(height: 24.0),

              // Toggle trigger
              TextButton(
                onPressed: () {
                  setState(() {
                    _isSignUp = !_isSignUp;
                    _errorMessage = '';
                    _infoMessage = '';
                    _otpSent = false;
                    _otpController.clear();
                  });
                },
                child: Text(
                  _isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up",
                  style: const TextStyle(color: Color(0xFF818CF8)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
