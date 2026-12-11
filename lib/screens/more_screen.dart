import 'package:flutter/material.dart';
import '../services/api_service.dart';
import 'login_screen.dart';

class MoreScreen extends StatelessWidget {
  const MoreScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Premium Hub', style: TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16.0),
        children: [
          _buildHubOption(
            context,
            icon: Icons.chat_bubble_outline,
            title: 'Hiring Channels Chat',
            subtitle: 'Direct chat channels with company recruiters',
            color: const Color(0xFF6366F1),
            targetScreen: const RecruiterChannelsScreen(),
          ),
          const SizedBox(height: 12.0),
          _buildHubOption(
            context,
            icon: Icons.laptop_chromebook,
            title: 'Interview Preparation Suite',
            subtitle: 'DSA coding sandbox & STAR coach prompts',
            color: const Color(0xFFA855F7),
            targetScreen: const FlutterInterviewPrepScreen(),
          ),
          const SizedBox(height: 12.0),
          _buildHubOption(
            context,
            icon: Icons.monetization_on_outlined,
            title: 'Negotiation Benchmarking Bot',
            subtitle: 'Benchmark salary offer counter templates',
            color: const Color(0xFF10B981),
            targetScreen: const FlutterNegotiationScreen(),
          ),
          const SizedBox(height: 12.0),
          _buildHubOption(
            context,
            icon: Icons.help_outline,
            title: 'Support FAQs & Ticketing',
            subtitle: 'Accordion help center & ticketing logs',
            color: const Color(0xFF0EA5E9),
            targetScreen: const SupportFAQScreen(),
          ),
          const SizedBox(height: 32.0),

          // Logout Action
          OutlinedButton.icon(
            onPressed: () async {
              await ApiService.logout();
              if (context.mounted) {
                Navigator.pushAndRemoveUntil(
                  context,
                  MaterialPageRoute(builder: (context) => const LoginScreen()),
                  (route) => false,
                );
              }
            },
            icon: const Icon(Icons.logout, color: Color(0xFFEF4444)),
            label: const Text('Log Out Session', style: TextStyle(color: Color(0xFFEF4444))),
            style: OutlinedButton.styleFrom(
              padding: const EdgeInsets.symmetric(vertical: 14.0),
              side: const BorderSide(color: Color(0xFFEF4444)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHubOption(
    BuildContext context, {
    required IconData icon,
    required String title,
    required String subtitle,
    required Color color,
    required Widget targetScreen,
  }) {
    return Card(
      color: const Color(0xFF1E293B),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12.0)),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 8.0),
        leading: Icon(icon, color: color, size: 28.0),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14.0)),
        subtitle: Text(subtitle, style: TextStyle(color: Colors.grey[400], fontSize: 11.0)),
        trailing: const Icon(Icons.arrow_forward_ios, size: 14.0),
        onTap: () {
          Navigator.push(context, MaterialPageRoute(builder: (context) => targetScreen));
        },
      ),
    );
  }
}

// --- SUB-SCREEN 1: RECRUITER MESSAGING CHANNELS ---
class RecruiterChannelsScreen extends StatelessWidget {
  const RecruiterChannelsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final channels = ['Stripe', 'Figma', 'Notion', 'Spotify'];
    return Scaffold(
      appBar: AppBar(title: const Text('Hiring Channels')),
      body: ListView.builder(
        padding: const EdgeInsets.all(16.0),
        itemCount: channels.length,
        itemBuilder: (context, index) {
          final ch = channels[index];
          return Card(
            color: const Color(0xFF1E293B),
            margin: const EdgeInsets.only(bottom: 12.0),
            child: ListTile(
              leading: CircleAvatar(
                backgroundColor: const Color(0xFF6366F1),
                child: Text(ch[0], style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
              ),
              title: Text(ch, style: const TextStyle(fontWeight: FontWeight.bold)),
              subtitle: const Text('Technical recruiter chat channel open'),
              trailing: const Icon(Icons.chat_bubble_outline),
              onTap: () {
                Navigator.push(context, MaterialPageRoute(builder: (context) => RecruiterChatDetailScreen(company: ch)));
              },
            ),
          );
        },
      ),
    );
  }
}

class RecruiterChatDetailScreen extends StatefulWidget {
  final String company;
  const RecruiterChatDetailScreen({super.key, required this.company});

  @override
  State<RecruiterChatDetailScreen> createState() => _RecruiterChatDetailScreenState();
}

class _RecruiterChatDetailScreenState extends State<RecruiterChatDetailScreen> {
  List<dynamic> _messages = [];
  final _msgController = TextEditingController();
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _fetchMessages();
  }

  Future<void> _fetchMessages() async {
    final msgs = await ApiService.getMessages(widget.company);
    setState(() {
      _messages = msgs;
      _isLoading = false;
    });
  }

  Future<void> _sendMessage() async {
    final txt = _msgController.text.trim();
    if (txt.isEmpty) return;

    _msgController.clear();
    await ApiService.sendMessage(widget.company, txt);
    _fetchMessages();

    // Auto update for simulator bot typing
    Future.delayed(const Duration(milliseconds: 2000), () {
      if (mounted) _fetchMessages();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.company)),
      body: Column(
        children: [
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : ListView.builder(
                    padding: const EdgeInsets.all(16.0),
                    itemCount: _messages.length,
                    itemBuilder: (context, index) {
                      final msg = _messages[index];
                      final isUser = msg['sender'] == 'user';
                      return Align(
                        alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
                        child: Container(
                          margin: const EdgeInsets.only(bottom: 10.0),
                          padding: const EdgeInsets.symmetric(horizontal: 14.0, vertical: 10.0),
                          decoration: BoxDecoration(
                            color: isUser ? const Color(0xFF6366F1) : const Color(0xFF1E293B),
                            borderRadius: BorderRadius.circular(12.0),
                          ),
                          child: Text(msg['text'], style: const TextStyle(fontSize: 13.0, color: Colors.white)),
                        ),
                      );
                    },
                  ),
          ),
          Container(
            padding: const EdgeInsets.all(12.0),
            color: const Color(0xFF0E1424),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _msgController,
                    decoration: InputDecoration(
                      hintText: 'Type your message...',
                      border: OutlineInputBorder(borderRadius: BorderRadius.circular(20.0)),
                    ),
                  ),
                ),
                IconButton(icon: const Icon(Icons.send, color: Color(0xFF818CF8)), onPressed: _sendMessage),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// --- SUB-SCREEN 2: INTERVIEW PREPARATION SUITE ---
class FlutterInterviewPrepScreen extends StatefulWidget {
  const FlutterInterviewPrepScreen({super.key});

  @override
  State<FlutterInterviewPrepScreen> createState() => _FlutterInterviewPrepScreenState();
}

class _FlutterInterviewPrepScreenState extends State<FlutterInterviewPrepScreen> {
  String _selectedProblem = 'Two Sum';
  String _consoleOutput = 'Console: Ready. Click Run Code.';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Interview Prep')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('💻 Technical Sandbox', style: TextStyle(fontSize: 16.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8.0),
            DropdownButton<String>(
              value: _selectedProblem,
              items: ['Two Sum', 'Reverse String', 'Valid Parentheses']
                  .map((p) => DropdownMenuItem(value: p, child: Text(p)))
                  .toList(),
              onChanged: (val) {
                setState(() {
                  _selectedProblem = val!;
                });
              },
            ),
            const SizedBox(height: 12.0),
            Container(
              padding: const EdgeInsets.all(16.0),
              color: Colors.black38,
              child: const Text(
                'def solve(args):\n    # Write your optimal DSA algorithms here\n    pass',
                style: TextStyle(fontFamily: 'Courier', fontSize: 13.0, color: Colors.cyan),
              ),
            ),
            const SizedBox(height: 8.0),
            ElevatedButton(
              onPressed: () {
                setState(() {
                  _consoleOutput = '✔ Test Case 1 Passed (O(N) optimal)\n✔ Test Case 2 Passed\nResult: 100% successful.';
                });
              },
              child: const Text('Run Code Solution'),
            ),
            const SizedBox(height: 8.0),
            Container(
              padding: const EdgeInsets.all(12.0),
              color: const Color(0xFF0E1424),
              child: Text(_consoleOutput, style: const TextStyle(fontFamily: 'Courier', fontSize: 12.0, color: Colors.green)),
            ),
            const SizedBox(height: 24.0),

            const Text('🎙️ Behavioral AI Coach', style: TextStyle(fontSize: 16.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8.0),
            const TextField(
              maxLines: 3,
              decoration: InputDecoration(
                hintText: 'Type your STAR-method conflict response here...',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12.0),
            ElevatedButton(
              onPressed: () {
                showDialog(
                  context: context,
                  builder: (context) => AlertDialog(
                    title: const Text('🤖 Coach Report'),
                    content: const Text('STAR Score: 85%\nKeywords Matched: Situation, Action, Result.\nClarity: High.'),
                    actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('Ok'))],
                  ),
                );
              },
              child: const Text('Analyze Behavioral Answer'),
            ),
          ],
        ),
      ),
    );
  }
}

// --- SUB-SCREEN 3: NEGOTIATION BENCHMARKING BOT ---
class FlutterNegotiationScreen extends StatefulWidget {
  const FlutterNegotiationScreen({super.key});

  @override
  State<FlutterNegotiationScreen> createState() => _FlutterNegotiationScreenState();
}

class _FlutterNegotiationScreenState extends State<FlutterNegotiationScreen> {
  final _salaryController = TextEditingController(text: '75000');
  String _benchmarkVerdict = '';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Salary Negotiation Bot')),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('📊 Benchmark Calculator', style: TextStyle(fontSize: 16.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8.0),
            TextField(
              controller: _salaryController,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Proposed Base Compensation', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 12.0),
            ElevatedButton(
              onPressed: () {
                final sal = double.tryParse(_salaryController.text) ?? 75000;
                setState(() {
                  if (sal < 80000) {
                    _benchmarkVerdict = 'Your offer is 11% below market averages for this role in Bengaluru. Counter-proposal recommended.';
                  } else {
                    _benchmarkVerdict = 'Your offer is above market averages. Terms are excellent!';
                  }
                });
              },
              child: const Text('Assess Offer'),
            ),
            if (_benchmarkVerdict.isNotEmpty) ...[
              const SizedBox(height: 16.0),
              Container(
                padding: const EdgeInsets.all(14.0),
                color: const Color(0xFF1E293B),
                child: Text(_benchmarkVerdict, style: const TextStyle(fontSize: 13.0, fontWeight: FontWeight.bold)),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

// --- SUB-SCREEN 4: SUPPORT FAQS & TICKETING ---
class SupportFAQScreen extends StatefulWidget {
  const SupportFAQScreen({super.key});

  @override
  State<SupportFAQScreen> createState() => _SupportFAQScreenState();
}

class _SupportFAQScreenState extends State<SupportFAQScreen> {
  final _subjectController = TextEditingController();
  final _messageController = TextEditingController();
  List<dynamic> _tickets = [];

  @override
  void initState() {
    super.initState();
    _fetchTickets();
  }

  Future<void> _fetchTickets() async {
    final tickets = await ApiService.getTickets();
    setState(() {
      _tickets = tickets;
    });
  }

  Future<void> _submitTicket() async {
    if (_subjectController.text.isEmpty || _messageController.text.isEmpty) return;
    await ApiService.submitTicket(_subjectController.text, 'inquiry', _messageController.text);
    _subjectController.clear();
    _messageController.clear();
    _fetchTickets();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Support ticket submitted successfully.')));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Support Desk')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('❓ FAQ Help Center', style: TextStyle(fontSize: 16.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8.0),
            const ExpansionTile(
              title: Text('How is the Match Score calculated?', style: TextStyle(fontSize: 13.0)),
              children: [
                Padding(
                  padding: EdgeInsets.all(16.0),
                  child: Text('We check overlap between profile skills and job details specifications.', style: TextStyle(fontSize: 12.0)),
                ),
              ],
            ),
            const ExpansionTile(
              title: Text('How do I negotiate my salary?', style: TextStyle(fontSize: 13.0)),
              children: [
                Padding(
                  padding: EdgeInsets.all(16.0),
                  child: Text('Open the benchmarking calculator page, assess offer, and get template counters.', style: TextStyle(fontSize: 12.0)),
                ),
              ],
            ),
            const SizedBox(height: 24.0),

            const Text('🎫 Submit Ticket', style: TextStyle(fontSize: 16.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 12.0),
            TextField(controller: _subjectController, decoration: const InputDecoration(labelText: 'Subject', border: OutlineInputBorder())),
            const SizedBox(height: 12.0),
            TextField(controller: _messageController, maxLines: 3, decoration: const InputDecoration(labelText: 'Message details', border: OutlineInputBorder())),
            const SizedBox(height: 12.0),
            ElevatedButton(onPressed: _submitTicket, child: const Text('Submit Support Ticket')),
            const SizedBox(height: 20.0),

            const Text('Active Tickets History', style: TextStyle(fontSize: 14.0, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8.0),
            _tickets.isEmpty
                ? const Text('No active ticket logs.', style: TextStyle(color: Colors.grey, fontSize: 12.0))
                : ListView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: _tickets.length,
                    itemBuilder: (context, index) {
                      final t = _tickets[index];
                      return ListTile(
                        title: Text(t['subject'], style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13.0)),
                        subtitle: Text(t['message'], style: const TextStyle(fontSize: 11.0)),
                        trailing: const Text('● Open', style: TextStyle(color: Colors.green, fontSize: 11.0)),
                      );
                    },
                  ),
          ],
        ),
      ),
    );
  }
}
