import 'package:flutter/material.dart';
import '../services/api_service.dart';

class AppliedScreen extends StatefulWidget {
  const AppliedScreen({super.key});

  @override
  State<AppliedScreen> createState() => _AppliedScreenState();
}

class _AppliedScreenState extends State<AppliedScreen> {
  List<dynamic> _applications = [];
  bool _isLoading = true;
  String _activeTab = 'Applied';

  @override
  void initState() {
    super.initState();
    _fetchApplications();
  }

  Future<void> _fetchApplications() async {
    try {
      final apps = await ApiService.getApplications();
      setState(() {
        _applications = apps;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
      });
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'Applied': return const Color(0xFF6366F1);
      case 'In Review': return const Color(0xFF0EA5E9);
      case 'Interview': return const Color(0xFFA855F7);
      case 'Offer': return const Color(0xFF10B981);
      case 'Rejected': return const Color(0xFFEF4444);
      default: return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    final tabs = ['Applied', 'In Review', 'Interview', 'Offer', 'Rejected'];
    final filteredApps = _applications.where((app) => app['status'] == _activeTab).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Application Pipeline', style: TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: Column(
        children: [
          // Segment selector scroll row
          SizedBox(
            height: 48.0,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16.0),
              itemCount: tabs.length,
              itemBuilder: (context, index) {
                final tab = tabs[index];
                final count = _applications.where((app) => app['status'] == tab).length;
                final isSelected = _activeTab == tab;
                return Padding(
                  padding: const EdgeInsets.only(right: 8.0),
                  child: InputChip(
                    label: Text('$tab ($count)'),
                    selected: isSelected,
                    selectedColor: _getStatusColor(tab).withOpacity(0.25),
                    onSelected: (selected) {
                      setState(() {
                        _activeTab = tab;
                      });
                    },
                  ),
                );
              },
            ),
          ),
          const Divider(),

          // Applications cards
          Expanded(
            child: filteredApps.isEmpty
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Text('📂', style: TextStyle(fontSize: 44)),
                        const SizedBox(height: 12.0),
                        Text(
                          'No applications in $_activeTab stage.',
                          style: const TextStyle(color: Colors.grey),
                        ),
                      ],
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(16.0),
                    itemCount: filteredApps.length,
                    itemBuilder: (context, index) {
                      final app = filteredApps[index];
                      final statusColor = _getStatusColor(app['status']);
                      return Card(
                        margin: const EdgeInsets.only(bottom: 12.0),
                        color: const Color(0xFF1E293B),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12.0),
                          side: BorderSide(color: statusColor.withOpacity(0.3), width: 1.5),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(16.0),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(app['company'], style: const TextStyle(color: Color(0xFF38BDF8), fontWeight: FontWeight.bold)),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                    decoration: BoxDecoration(color: statusColor.withOpacity(0.15), borderRadius: BorderRadius.circular(4)),
                                    child: Text(
                                      app['status'],
                                      style: TextStyle(color: statusColor, fontSize: 10, fontWeight: FontWeight.bold),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6.0),
                              Text(app['role'], style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15.0)),
                              const SizedBox(height: 12.0),
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(app['type'], style: const TextStyle(color: Colors.grey, fontSize: 11.0)),
                                  Text('Applied ${app['date_applied']}', style: const TextStyle(color: Colors.grey, fontSize: 11.0)),
                                ],
                              ),
                            ],
                          ),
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
