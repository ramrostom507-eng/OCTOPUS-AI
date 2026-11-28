// The current stable Flutter SDK marks this library deprecated; its replacement is not yet a compatible drop-in.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';

void main() {
  runApp(const TelekhatbootApp());
}

class TelekhatbootApp extends StatefulWidget {
  const TelekhatbootApp({super.key});

  @override
  State<TelekhatbootApp> createState() => _TelekhatbootAppState();
}

class _TelekhatbootAppState extends State<TelekhatbootApp> {
  Locale _locale = const Locale('ar');

  void _setLocale(Locale locale) => setState(() => _locale = locale);

  @override
  Widget build(BuildContext context) {
    final isArabic = _locale.languageCode == 'ar';
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'TELEKHATBOOT',
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF2457D6),
          brightness: Brightness.light,
        ),
        scaffoldBackgroundColor: const Color(0xFFF7F8FC),
      ),
      home: Directionality(
        textDirection: isArabic ? TextDirection.rtl : TextDirection.ltr,
        child: InboxScreen(
          locale: _locale,
          onLocaleChanged: _setLocale,
        ),
      ),
    );
  }
}

class InboxScreen extends StatelessWidget {
  const InboxScreen({
    required this.locale,
    required this.onLocaleChanged,
    super.key,
  });

  final Locale locale;
  final ValueChanged<Locale> onLocaleChanged;

  String t(String ar, String en, String fr) {
    switch (locale.languageCode) {
      case 'en':
        return en;
      case 'fr':
        return fr;
      default:
        return ar;
    }
  }

  @override
  Widget build(BuildContext context) {
    final chats = [
      _ChatPreview(
        name: t('ليلى', 'Layla', 'Leïla'),
        message: t('مرحباً! كيف حالك؟', 'Hello! How are you?', 'Bonjour ! Ça va ?'),
        time: '10:42',
        initials: 'L',
        unread: 2,
      ),
      _ChatPreview(
        name: t('فريق العمل', 'Project team', 'Équipe projet'),
        message: t('تم إرسال الملف', 'The file was sent', 'Le fichier a été envoyé'),
        time: '09:18',
        initials: 'T',
      ),
      _ChatPreview(
        name: t('أحمد', 'Ahmed', 'Ahmed'),
        message: t('شكراً لك', 'Thank you', 'Merci'),
        time: 'أمس',
        initials: 'A',
      ),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'TELEKHATBOOT',
          style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: 0.3),
        ),
        actions: [
          PopupMenuButton<String>(
            tooltip: t('اللغة', 'Language', 'Langue'),
            icon: const Icon(Icons.language),
            onSelected: (value) => onLocaleChanged(Locale(value)),
            itemBuilder: (context) => const [
              PopupMenuItem(value: 'ar', child: Text('العربية')),
              PopupMenuItem(value: 'en', child: Text('English')),
              PopupMenuItem(value: 'fr', child: Text('Français')),
            ],
          ),
          IconButton(
            tooltip: t('بحث', 'Search', 'Rechercher'),
            onPressed: () {},
            icon: const Icon(Icons.search),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFF2457D6), Color(0xFF5938B8)],
                ),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    t('تواصل مع العالم بلغتك', 'Connect with the world',
                        'Connectez-vous au monde'),
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 19,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    t('المراسلة العالمية تبدأ من هنا', 'Global messaging starts here',
                        'La messagerie mondiale commence ici'),
                    style: const TextStyle(color: Colors.white70),
                  ),
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    t('المحادثات', 'Chats', 'Messages'),
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w800,
                        ),
                  ),
                ),
                Text(
                  t('نموذج أولي', 'Prototype', 'Prototype'),
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: Theme.of(context).colorScheme.primary,
                      ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView.separated(
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 100),
              itemCount: chats.length,
              separatorBuilder: (_, __) => const Divider(height: 1, indent: 76),
              itemBuilder: (context, index) {
                final chat = chats[index];
                return ListTile(
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                  leading: CircleAvatar(
                    radius: 25,
                    backgroundColor: const Color(0xFFE2E9FF),
                    child: Text(
                      chat.initials,
                      style: const TextStyle(
                        color: Color(0xFF2457D6),
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  title: Text(
                    chat.name,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  subtitle: Text(
                    chat.message,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                  trailing: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(chat.time,
                          style: Theme.of(context).textTheme.labelSmall),
                      if (chat.unread > 0) ...[
                        const SizedBox(height: 5),
                        CircleAvatar(
                          radius: 9,
                          backgroundColor:
                              Theme.of(context).colorScheme.primary,
                          child: Text(
                            '${chat.unread}',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 10,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                  onTap: () => showDialog<void>(
                    context: context,
                    builder: (context) => AlertDialog(
                      title: Text(chat.name),
                      content: Text(t(
                        'ستتوفر المحادثات الحقيقية بعد ربط الخادم.',
                        'Live conversations will be available after the backend is connected.',
                        'Les conversations réelles seront disponibles après la connexion du serveur.',
                      )),
                      actions: [
                        TextButton(
                          onPressed: () => Navigator.pop(context),
                          child: Text(t('حسناً', 'OK', 'OK')),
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
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => showDialog<void>(
          context: context,
          builder: (context) => AlertDialog(
            title: Text(t('محادثة جديدة', 'New chat', 'Nouveau message')),
            content: Text(t(
              'سيتم تفعيل البحث عن المستخدمين بعد بناء خدمة الحسابات.',
              'User search will be enabled after the account service is built.',
              'La recherche des utilisateurs sera activée après la création du service de comptes.',
            )),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: Text(t('إغلاق', 'Close', 'Fermer')),
              ),
            ],
          ),
        ),
        icon: const Icon(Icons.edit),
        label: Text(t('محادثة جديدة', 'New chat', 'Nouveau')),
      ),
    );
  }
}

class _ChatPreview {
  const _ChatPreview({
    required this.name,
    required this.message,
    required this.time,
    required this.initials,
    this.unread = 0,
  });

  final String name;
  final String message;
  final String time;
  final String initials;
  final int unread;
}
