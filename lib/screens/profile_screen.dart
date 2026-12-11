import 'package:flutter/material.dart';
import '../services/api_service.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  Map<String, dynamic> _profile = {};
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _fetchProfile();
  }

  Future<void> _fetchProfile() async {
    try {
      final profile = await ApiService.getProfile();
      setState(() {
        _profile = profile;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
      });
    }
  }

  void _showEditProfileDialog() {
    final bioController = TextEditingController(text: _profile['bio'] ?? '');
    final schoolController = TextEditingController(text: _profile['school'] ?? '');
    final degreeController = TextEditingController(text: _profile['degree'] ?? '');
    final yearController = TextEditingController(text: _profile['grad_year'] ?? '');
    final gpaController = TextEditingController(text: _profile['gpa']?.toString() ?? '');

    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          backgroundColor: const Color(0xFF1E293B),
          title: const Text('Edit Profile Details'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: bioController, maxLines: 2, decoration: const InputDecoration(labelText: 'Biography')),
                const SizedBox(height: 12.0),
                TextField(controller: schoolController, decoration: const InputDecoration(labelText: 'School / University')),
                const SizedBox(height: 12.0),
                TextField(controller: degreeController, decoration: const InputDecoration(labelText: 'Degree & Major')),
                const SizedBox(height: 12.0),
                Row(
                  children: [
                    Expanded(child: TextField(controller: yearController, decoration: const InputDecoration(labelText: 'Grad Year'))),
                    const SizedBox(width: 12.0),
                    Expanded(child: TextField(controller: gpaController, decoration: const InputDecoration(labelText: 'GPA (e.g. 3.8)'))),
                  ],
                ),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
            ElevatedButton(
              onPressed: () async {
                Navigator.pop(context);
                final updatedGpa = double.tryParse(gpaController.text) ?? 0.0;
                await ApiService.updateProfile({
                  'bio': bioController.text.trim(),
                  'school': schoolController.text.trim(),
                  'degree': degreeController.text.trim(),
                  'grad_year': yearController.text.trim(),
                  'gpa': updatedGpa
                });
                _fetchProfile();
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Profile details updated!')));
                }
              },
              child: const Text('Save'),
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    final name = _profile['name'] ?? 'Alex Kim';
    final initials = name.split(" ").map((w) => w[0]).join("").toUpperCase();
    final skills = List<String>.from(_profile['skills'] ?? []);

    return Scaffold(
      appBar: AppBar(
        title: const Text('My Profile', style: TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        actions: [
          IconButton(icon: const Icon(Icons.edit_outlined), onPressed: _showEditProfileDialog),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Profile top summary
            Card(
              color: const Color(0xFF1E293B),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16.0)),
              child: Padding(
                padding: const EdgeInsets.all(20.0),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 32.0,
                      backgroundColor: const Color(0xFF6366F1),
                      child: Text(initials, style: const TextStyle(fontSize: 22.0, fontWeight: FontWeight.bold, color: Colors.white)),
                    ),
                    const SizedBox(width: 16.0),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(name, style: const TextStyle(fontSize: 18.0, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 4.0),
                          Text(_profile['email'] ?? 'alex@hiredup.io', style: TextStyle(color: Colors.grey[400], fontSize: 13.0)),
                          const SizedBox(height: 8.0),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 2),
                            decoration: BoxDecoration(color: const Color(0xFF10B981).withOpacity(0.15), borderRadius: BorderRadius.circular(20)),
                            child: Text('Strength ${_profile['strength'] ?? 82}%', style: const TextStyle(color: Color(0xFF34D399), fontSize: 10, fontWeight: FontWeight.bold)),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 20.0),

            // About Bio
            const Text('About Me', style: TextStyle(fontSize: 15.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8.0),
            Text(
              _profile['bio']?.isNotEmpty == true ? _profile['bio'] : 'Describe yourself by clicking edit above.',
              style: TextStyle(color: Colors.grey[300], fontSize: 13.0, height: 1.4),
            ),
            const SizedBox(height: 24.0),

            // Education credentials
            const Text('Education', style: TextStyle(fontSize: 15.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8.0),
            Card(
              color: const Color(0xFF1E293B),
              child: ListTile(
                leading: const Icon(Icons.school, color: Color(0xFF818CF8)),
                title: Text(_profile['school']?.isNotEmpty == true ? _profile['school'] : 'Add School', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14.0)),
                subtitle: Text(
                  _profile['degree']?.isNotEmpty == true ? '${_profile['degree']} • Class of ${_profile['grad_year']}' : 'Click edit button above to set details.',
                  style: const TextStyle(fontSize: 12.0),
                ),
                trailing: Text('GPA: ${_profile['gpa'] ?? '0.0'}', style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF38BDF8))),
              ),
            ),
            const SizedBox(height: 24.0),

            // Skills grid
            const Text('Skills & Capabilities', style: TextStyle(fontSize: 15.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 10.0),
            skills.isEmpty
                ? const Text('Add skills from the dashboard.', style: TextStyle(color: Colors.grey))
                : Wrap(
                    spacing: 8.0,
                    runSpacing: 8.0,
                    children: skills.map((skill) => Chip(
                      label: Text(skill, style: const TextStyle(fontSize: 12.0)),
                      backgroundColor: const Color(0xFF1E293B),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20.0)),
                    )).toList(),
                  ),
          ],
        ),
      ),
    );
  }
}
