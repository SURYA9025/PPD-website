import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'home_screen.dart'; // import to reuse Extension

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  List<dynamic> _jobs = [];
  bool _isLoading = true;
  String _selectedCategory = 'All';
  bool _remoteOnly = false;
  String _searchVal = '';

  @override
  void initState() {
    super.initState();
    _fetchJobs();
  }

  Future<void> _fetchJobs() async {
    final jobs = await ApiService.getJobs();
    setState(() {
      _jobs = jobs;
      _isLoading = false;
    });
  }

  void _showJobDetails(Map<String, dynamic> job) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF1E293B),
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20.0))),
      builder: (context) {
        return FractionallySizedBox(
          heightFactor: 0.85,
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 40, height: 4,
                    decoration: BoxDecoration(color: Colors.grey[700], borderRadius: BorderRadius.circular(2)),
                  ),
                ),
                const SizedBox(height: 18.0),
                Row(
                  children: [
                    CircleAvatar(
                      backgroundColor: const Color(0xFF6366F1),
                      child: Text(job['logoLetter'] ?? job['company'][0], style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
                    ),
                    const SizedBox(width: 12.0),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(job['role'], style: const TextStyle(fontSize: 18.0, fontWeight: FontWeight.bold)),
                          Text(job['company'], style: TextStyle(color: Colors.grey[400], fontSize: 13.0)),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 24.0),
                Expanded(
                  child: SingleChildScrollView(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('About the Role', style: TextStyle(fontSize: 15.0, fontWeight: FontWeight.bold)),
                        const SizedBox(height: 8.0),
                        Text(job['about'], style: TextStyle(color: Colors.grey[300], fontSize: 13.0, height: 1.4)),
                        const SizedBox(height: 20.0),
                        const Text('Requirements', style: TextStyle(fontSize: 15.0, fontWeight: FontWeight.bold)),
                        const SizedBox(height: 8.0),
                        ...List<String>.from(job['requirements'] ?? []).map((req) => Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4.0),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('• ', style: TextStyle(fontWeight: FontWeight.bold)),
                              Expanded(child: Text(req, style: TextStyle(color: Colors.grey[300], fontSize: 13.0, height: 1.3))),
                            ],
                          ),
                        )),
                      ],
                    ),
                  ),
                ),
                ElevatedButton(
                  onPressed: () {
                    Navigator.pop(context);
                    // Reuses apply triggers logic
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Submission launched. Please apply via dashboard wizard.')),
                    );
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF6366F1),
                    padding: const EdgeInsets.symmetric(vertical: 14.0),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8.0)),
                  ),
                  child: const Text('Apply Now', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    final filtered = _jobs.filter((j) {
      if (_selectedCategory != 'All' && j['category'] != _selectedCategory) return false;
      if (_remoteOnly && j['is_remote'] != true) return false;
      if (_searchVal.isNotEmpty) {
        final q = _searchVal.toLowerCase();
        final text = (j['company'] + ' ' + j['role']).toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    final categories = ['All', 'Engineering', 'Design', 'Data', 'Marketing', 'Finance'];

    return Scaffold(
      appBar: AppBar(
        title: const Text('Explore Roles', style: TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: Column(
        children: [
          // Search box
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: TextField(
              onChanged: (val) {
                setState(() {
                  _searchVal = val;
                });
              },
              decoration: InputDecoration(
                hintText: 'Search roles or companies...',
                prefixIcon: const Icon(Icons.search),
                filled: true,
                fillColor: const Color(0xFF1E293B),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(10.0), borderSide: BorderSide.none),
              ),
            ),
          ),

          // Discipline category scrollable tags
          SizedBox(
            height: 38.0,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16.0),
              itemCount: categories.length,
              itemBuilder: (context, index) {
                final cat = categories[index];
                final isSelected = _selectedCategory == cat;
                return Padding(
                  padding: const EdgeInsets.only(right: 8.0),
                  child: ChoiceChip(
                    label: Text(cat),
                    selected: isSelected,
                    selectedColor: const Color(0xFF6366F1),
                    onSelected: (selected) {
                      setState(() {
                        _selectedCategory = cat;
                      });
                    },
                  ),
                );
              },
            ),
          ),

          // Remote Switch row
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Row(
                  children: [
                    Icon(Icons.wifi, size: 16, color: Color(0xFF0EA5E9)),
                    SizedBox(width: 8),
                    Text('Remote Only', style: TextStyle(fontSize: 13.0)),
                  ],
                ),
                Switch(
                  value: _remoteOnly,
                  activeColor: const Color(0xFF0EA5E9),
                  onChanged: (val) {
                    setState(() {
                      _remoteOnly = val;
                    });
                  },
                ),
              ],
            ),
          ),
          const Divider(),

          // Results list
          Expanded(
            child: filtered.isEmpty
                ? const Center(child: Text('No matching roles found.'))
                : ListView.builder(
                    padding: const EdgeInsets.all(16.0),
                    itemCount: filtered.length,
                    itemBuilder: (context, index) {
                      final job = filtered[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 12.0),
                        color: const Color(0xFF1E293B),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.0)),
                        child: ListTile(
                          title: Text(job['role'], style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14.0)),
                          subtitle: Text('${job['company']} • ${job['location']}', style: const TextStyle(fontSize: 12.0)),
                          trailing: const Icon(Icons.arrow_forward_ios, size: 14.0),
                          onTap: () => _showJobDetails(job),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
