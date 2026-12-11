import 'package:flutter/material.dart';
import '../services/api_service.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  Map<String, dynamic> _profile = {};
  List<dynamic> _jobs = [];
  bool _isLoading = true;
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    _fetchDashboardData();
  }

  Future<void> _fetchDashboardData() async {
    try {
      final profile = await ApiService.getProfile();
      final jobs = await ApiService.getJobs();
      setState(() {
        _profile = profile;
        _jobs = jobs;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _isLoading = false;
      });
    }
  }

  // Calculate matching scores dynamically based on candidate profile's skills
  int _calculateMatchScore(List<dynamic> jobSkills) {
    if (jobSkills.isEmpty || _profile['skills'] == null) return 80;
    
    final userSkills = List<String>.from(_profile['skills']);
    int matches = 0;
    for (var skill in jobSkills) {
      if (userSkills.contains(skill.toString())) {
        matches++;
      }
    }
    
    final double ratio = matches / jobSkills.length;
    final int score = 65 + (ratio * 30).round();
    return score > 99 ? 99 : score;
  }

  void _showJobDetails(Map<String, dynamic> job) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF1E293B),
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20.0))),
      builder: (context) {
        final matchScore = _calculateMatchScore(job['skills'] ?? []);
        return FractionallySizedBox(
          heightFactor: 0.85,
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Header details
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
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(color: const Color(0xFF0EA5E9).withOpacity(0.15), borderRadius: BorderRadius.circular(20)),
                      child: Text('$matchScore% Match', style: const TextStyle(color: Color(0xFF38BDF8), fontWeight: FontWeight.bold, fontSize: 11)),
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
                        const SizedBox(height: 24.0),
                      ],
                    ),
                  ),
                ),

                // Apply trigger button
                ElevatedButton(
                  onPressed: () {
                    Navigator.pop(context);
                    _showApplyWizard(job);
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

  void _showApplyWizard(Map<String, dynamic> job) {
    int currentStep = 1;
    final coverLetterController = TextEditingController();
    final questionControllers = List.generate(
      (job['screening_questions'] as List).length,
      (index) => TextEditingController(),
    );

    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return AlertDialog(
              backgroundColor: const Color(0xFF1E293B),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16.0)),
              title: Text('Apply to ${job['company']}'),
              content: SizedBox(
                width: double.maxFinite,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Step indicators
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text('Step $currentStep of 3', style: TextStyle(color: Colors.grey[400], fontSize: 12.0)),
                        Container(
                          width: 100, height: 4,
                          decoration: BoxDecoration(color: Colors.grey[700], borderRadius: BorderRadius.circular(2)),
                          child: FractionallySizedBox(
                            alignment: Alignment.centerLeft,
                            widthFactor: currentStep / 3,
                            child: Container(decoration: BoxDecoration(color: const Color(0xFF6366F1), borderRadius: BorderRadius.circular(2))),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 18.0),

                    // Content based on step
                    if (currentStep == 1) ...[
                      const Text('1. Confirm Resume', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15.0)),
                      const SizedBox(height: 8.0),
                      Container(
                        padding: const EdgeInsets.all(12.0),
                        decoration: BoxDecoration(color: Colors.black12, borderRadius: BorderRadius.circular(8.0)),
                        child: Row(
                          children: [
                            const Icon(Icons.description, color: Color(0xFF818CF8)),
                            const SizedBox(width: 12.0),
                            Expanded(
                              child: Text(
                                _profile['resume_filename']?.isNotEmpty == true ? _profile['resume_filename'] : 'resume_alex_kim.pdf',
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.0),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ] else if (currentStep == 2) ...[
                      const Text('2. Screening Questions', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15.0)),
                      const SizedBox(height: 8.0),
                      ...List<dynamic>.from(job['screening_questions'] ?? []).asMap().entries.map((entry) {
                        return Padding(
                          padding: const EdgeInsets.symmetric(vertical: 8.0),
                          child: TextField(
                            controller: questionControllers[entry.key],
                            decoration: InputDecoration(
                              labelText: entry.value.toString(),
                              border: const OutlineInputBorder(),
                            ),
                          ),
                        );
                      }),
                    ] else if (currentStep == 3) ...[
                      const Text('3. Cover Letter', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15.0)),
                      const SizedBox(height: 8.0),
                      TextField(
                        controller: coverLetterController,
                        maxLines: 4,
                        decoration: const InputDecoration(
                          hintText: 'Dear Hiring Manager, I am writing to...',
                          border: OutlineInputBorder(),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              actions: [
                if (currentStep > 1)
                  TextButton(
                    onPressed: () => setDialogState(() => currentStep--),
                    child: const Text('Back'),
                  ),
                ElevatedButton(
                  onPressed: () async {
                    if (currentStep < 3) {
                      setDialogState(() => currentStep++);
                    } else {
                      // Submit
                      Navigator.pop(context);
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Submitting application...')),
                      );
                      await ApiService.submitApplication(job['id'], coverLetterController.text);
                      _fetchDashboardData();
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            backgroundColor: const Color(0xFF10B981),
                            content: Text('Applied to ${job['company']} successfully!'),
                          ),
                        );
                      }
                    }
                  },
                  child: Text(currentStep == 3 ? 'Submit' : 'Next'),
                ),
              ],
            );
          };
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    final filteredJobs = _jobs.filter((j) {
      if (_searchQuery.isEmpty) return true;
      return j['role'].toLowerCase().contains(_searchQuery.toLowerCase()) ||
          j['company'].toLowerCase().contains(_searchQuery.toLowerCase());
    });

    return Scaffold(
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // User header greeting
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('FIND YOUR NEXT ROLE', style: TextStyle(fontSize: 10.0, color: Colors.grey, fontWeight: FontWeight.bold, letterSpacing: 1.0)),
                    Text(
                      'Hi, ${_profile['name'] ?? 'Surya'} 👋',
                      style: const TextStyle(fontSize: 22.0, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
                IconButton(
                  icon: const Icon(Icons.notifications_none_outlined),
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Stripe recruiter Sarah Chen viewed your bio.')),
                    );
                  },
                ),
              ],
            ),
            const SizedBox(height: 24.0),

            // Search bar
            TextField(
              onChanged: (val) {
                setState(() {
                  _searchQuery = val;
                });
              },
              decoration: InputDecoration(
                hintText: 'Search roles, companies, or skills...',
                prefixIcon: const Icon(Icons.search),
                filled: true,
                fillColor: const Color(0xFF1E293B),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(10.0), borderSide: BorderSide.none),
              ),
            ),
            const SizedBox(height: 28.0),

            // Best Matches recommendations lists
            const Text('Best Matches for You', style: TextStyle(fontSize: 16.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12.0),
            SizedBox(
              height: 130.0,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                itemCount: _jobs.length > 3 ? 3 : _jobs.length,
                itemBuilder: (context, index) {
                  final job = _jobs[index];
                  final matchScore = _calculateMatchScore(job['skills'] ?? []);
                  return GestureDetector(
                    onTap: () => _showJobDetails(job),
                    child: Container(
                      width: 250.0,
                      margin: const EdgeInsets.only(right: 16.0),
                      padding: const EdgeInsets.all(14.0),
                      decoration: BoxDecoration(
                        color: const Color(0xFF1E293B),
                        borderRadius: BorderRadius.circular(12.0),
                        border: Border.all(color: Colors.white10),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(job['company'], style: const TextStyle(color: Color(0xFF38BDF8), fontWeight: FontWeight.bold, fontSize: 11)),
                              Text('$matchScore% Match', style: const TextStyle(color: Color(0xFF10B981), fontSize: 11, fontWeight: FontWeight.bold)),
                            ],
                          ),
                          const SizedBox(height: 8.0),
                          Text(job['role'], style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.0)),
                          const SizedBox(height: 4.0),
                          Text(job['compensation'], style: const TextStyle(color: Colors.grey, fontSize: 11.0)),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 28.0),

            // All listings
            const Text('All Active Listings', style: TextStyle(fontSize: 16.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12.0),
            ListView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: filteredJobs.length,
              itemBuilder: (context, index) {
                final job = filteredJobs[index];
                return Card(
                  margin: const EdgeInsets.only(bottom: 12.0),
                  color: const Color(0xFF1E293B),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10.0)),
                  child: ListTile(
                    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                    title: Text(job['role'], style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14.0)),
                    subtitle: Text('${job['company']} • ${job['location']}', style: TextStyle(color: Colors.grey[400], fontSize: 12.0)),
                    trailing: Text(job['compensation'], style: const TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF38BDF8), fontSize: 12.0)),
                    onTap: () => _showJobDetails(job),
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

// Helper filter extension
extension FilterExtension<E> on List<E> {
  List<E> filter(bool Function(E) test) {
    final List<E> result = [];
    for (var element in this) {
      if (test(element)) {
        result.add(element);
      }
    }
    return result;
  }
}
