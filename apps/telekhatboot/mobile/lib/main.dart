// The stable Flutter SDK currently marks this Material import deprecated.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:intl_phone_field/intl_phone_field.dart';

import 'telekhatboot_backend.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  TelekhatbootBackend? backend;
  try {
    final backendReady = await TelekhatbootBackendConfig.initialize();
    if (backendReady) backend = TelekhatbootBackend(Supabase.instance.client);
  } catch (error, stackTrace) {
    debugPrint('WATEELGRAM backend initialization failed: $error');
    debugPrintStack(stackTrace: stackTrace);
  }
  runApp(TelekhatbootApp(backend: backend));
}

class TelekhatbootApp extends StatefulWidget {
  const TelekhatbootApp({super.key, this.backend});
  final TelekhatbootBackend? backend;

  @override
  State<TelekhatbootApp> createState() => _TelekhatbootAppState();
}

class _TelekhatbootAppState extends State<TelekhatbootApp> {
  Locale _locale = _deviceLocale();

  static Locale _deviceLocale() {
    final device = WidgetsBinding.instance.platformDispatcher.locale;
    const supported = {'ar', 'en', 'fr'};
    return Locale(supported.contains(device.languageCode) ? device.languageCode : 'ar');
  }

  @override
  void initState() {
    super.initState();
    _restoreLocale();
  }

  Future<void> _restoreLocale() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString('telekhatboot.locale');
    if (!mounted || saved == null || saved.isEmpty) return;
    setState(() => _locale = Locale(saved));
  }

  Future<void> _setLocale(Locale locale) async {
    setState(() => _locale = locale);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('telekhatboot.locale', locale.languageCode);
  }

  @override
  Widget build(BuildContext context) {
    final isArabic = _locale.languageCode == 'ar';
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'WATEELGRAM',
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
        child: widget.backend == null
            ? BackendUnavailableScreen(locale: _locale, onLocaleChanged: _setLocale)
            : AuthGate(backend: widget.backend!, locale: _locale, onLocaleChanged: _setLocale),
      ),
    );
  }
}

class BackendUnavailableScreen extends StatelessWidget {
  const BackendUnavailableScreen({super.key, required this.locale, required this.onLocaleChanged});
  final Locale locale;
  final ValueChanged<Locale> onLocaleChanged;

  @override
  Widget build(BuildContext context) {
    final isArabic = locale.languageCode == 'ar';
    final isFrench = locale.languageCode == 'fr';
    final message = isArabic
        ? 'تعذر الاتصال بالخادم. تحقق من إعدادات Supabase والإنترنت ثم أعد المحاولة.'
        : isFrench
            ? 'Connexion au serveur impossible. Vérifiez Supabase et Internet, puis réessayez.'
            : 'Could not connect to the server. Check Supabase and your internet connection, then retry.';
    return Scaffold(
      appBar: AppBar(title: const Text('WATEELGRAM'),
        actions: [_LanguageMenu(locale: locale, onChanged: onLocaleChanged)]),
      body: Center(child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Icon(Icons.cloud_off_outlined, size: 60, color: Color(0xFF2457D6)),
          const SizedBox(height: 18),
          Text(message, textAlign: TextAlign.center),
        ]),
      )),
    );
  }
}

class AuthGate extends StatelessWidget {
  const AuthGate({super.key, required this.backend, required this.locale, required this.onLocaleChanged});
  final TelekhatbootBackend backend;
  final Locale locale;
  final ValueChanged<Locale> onLocaleChanged;

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<AuthState>(
      stream: backend.authChanges,
      builder: (context, snapshot) {
        if (backend.currentUser != null) {
          return LiveInbox(backend: backend, locale: locale, onLocaleChanged: onLocaleChanged);
        }
        return AuthScreen(backend: backend, locale: locale, onLocaleChanged: onLocaleChanged);
      },
    );
  }
}

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key, required this.backend, required this.locale, required this.onLocaleChanged});
  final TelekhatbootBackend backend;
  final Locale locale;
  final ValueChanged<Locale> onLocaleChanged;

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();
  bool _isRegistering = true;
  bool _busy = false;
  bool _obscurePassword = true;
  String? _error;
  String? _normalizedPhone;

  String t(String ar, String en, String fr) {
    switch (widget.locale.languageCode) {
      case 'en': return en;
      case 'fr': return fr;
      default: return ar;
    }
  }

  Future<void> _submit() async {
    setState(() { _busy = true; _error = null; });
    try {
      final phone = _normalizedPhone ?? _phone.text;
      if (_isRegistering) {
        await widget.backend.signUpWithPhonePassword(
          phone: phone,
          password: _password.text,
          displayName: _name.text,
        );
      } else {
        await widget.backend.signInWithPhonePassword(
          phone: phone,
          password: _password.text,
        );
      }
    } catch (e) {
      if (mounted) setState(() => _error = _friendlyError(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  String _friendlyError(Object error) {
    switch (classifyAuthError(error)) {
      case AuthErrorKind.invalidName:
        return t('أدخل اسماً من حرف واحد إلى 80 حرفاً.', 'Enter a name between 1 and 80 characters.', 'Saisissez un nom de 1 à 80 caractères.');
      case AuthErrorKind.invalidPhone:
        return t('تحقق من رقم الهاتف ورمز الدولة.', 'Check the phone number and country code.', 'Vérifiez le numéro et l’indicatif du pays.');
      case AuthErrorKind.weakPassword:
        return t('كلمة المرور يجب ألا تقل عن 8 أحرف.', 'Password must be at least 8 characters.', 'Le mot de passe doit contenir au moins 8 caractères.');
      case AuthErrorKind.accountExists:
        return t('هذا الرقم مسجل بالفعل. اختر تسجيل الدخول.', 'This phone number is already registered. Choose sign in.', 'Ce numéro est déjà inscrit. Connectez-vous.');
      case AuthErrorKind.invalidCredentials:
        return t('رقم الهاتف أو كلمة المرور غير صحيحة.', 'Phone number or password is incorrect.', 'Numéro ou mot de passe incorrect.');
      case AuthErrorKind.phoneConfirmationRequired:
        return t('أوقف تأكيد الهاتف عبر SMS مؤقتاً في إعدادات Supabase Auth؛ سنضيف التحقق لاحقاً.', 'Temporarily disable phone confirmation in Supabase Auth. SMS verification will be added later.', 'Désactivez temporairement la confirmation du téléphone dans Supabase Auth. La vérification SMS sera ajoutée plus tard.');
      case AuthErrorKind.rateLimited:
        return t('محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.', 'Too many attempts. Wait a moment and try again.', 'Trop de tentatives. Attendez puis réessayez.');
      case AuthErrorKind.network:
        return t('لا يوجد اتصال بالخادم. تحقق من الإنترنت وحاول مجدداً.', 'Cannot reach the server. Check your internet connection and try again.', 'Serveur injoignable. Vérifiez votre connexion Internet et réessayez.');
      case AuthErrorKind.unknown:
        return t('تعذر إكمال العملية. تحقق من إعدادات الحساب وحاول مجدداً.', 'Could not complete the request. Check account settings and try again.', 'Impossible de terminer. Vérifiez les paramètres et réessayez.');
    }
  }

  @override
  void dispose() { _name.dispose(); _phone.dispose(); _password.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('WATEELGRAM', style: TextStyle(fontWeight: FontWeight.w800)),
        actions: [_LanguageMenu(locale: widget.locale, onChanged: widget.onLocaleChanged)],
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Icon(Icons.public, size: 64, color: Color(0xFF2457D6)),
                const SizedBox(height: 12),
                Text(t('تواصل مع العالم بلغتك', 'Connect with the world', 'Connectez-vous au monde'),
                  textAlign: TextAlign.center, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold)),
                const SizedBox(height: 28),
                if (_isRegistering) ...[
                  TextField(
                    controller: _name,
                    textCapitalization: TextCapitalization.words,
                    decoration: InputDecoration(labelText: t('الاسم', 'Your name', 'Votre nom'), prefixIcon: const Icon(Icons.person_outline)),
                  ),
                  const SizedBox(height: 14),
                ],
                IntlPhoneField(
                  initialCountryCode: 'SY',
                  disableLengthCheck: true,
                  invalidNumberMessage: t('رقم الهاتف غير صحيح', 'Invalid phone number', 'Numéro de téléphone invalide'),
                  decoration: InputDecoration(
                    labelText: t('رقم الهاتف', 'Phone number', 'Numéro de téléphone'),
                    prefixIcon: const Icon(Icons.phone_outlined),
                  ),
                  onChanged: (phone) {
                    _normalizedPhone = joinCountryAndNational(phone.countryCode, phone.number);
                    _phone.text = _normalizedPhone!;
                  },
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _password,
                  obscureText: _obscurePassword,
                  autofillHints: [_isRegistering ? AutofillHints.newPassword : AutofillHints.password],
                  decoration: InputDecoration(
                    labelText: t('كلمة المرور', 'Password', 'Mot de passe'),
                    prefixIcon: const Icon(Icons.lock_outline),
                    suffixIcon: IconButton(
                      onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                      icon: Icon(_obscurePassword ? Icons.visibility : Icons.visibility_off),
                    ),
                  ),
                  onSubmitted: (_) => _busy ? null : _submit(),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
                ],
                const SizedBox(height: 20),
                FilledButton(
                  onPressed: _busy ? null : _submit,
                  child: Text(_busy ? t('يرجى الانتظار…', 'Please wait…', 'Veuillez patienter…') :
                    (_isRegistering ? t('إنشاء حساب', 'Create account', 'Créer un compte') :
                      t('تسجيل الدخول', 'Sign in', 'Se connecter'))),
                ),
                TextButton(
                  onPressed: _busy ? null : () => setState(() {
                    _isRegistering = !_isRegistering;
                    _error = null;
                  }),
                  child: Text(_isRegistering
                    ? t('لديك حساب؟ تسجيل الدخول', 'Already have an account? Sign in', 'Déjà inscrit ? Se connecter')
                    : t('ليس لديك حساب؟ إنشاء حساب', 'No account yet? Create one', 'Pas encore de compte ? Créer un compte')),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class LiveInbox extends StatefulWidget {
  const LiveInbox({super.key, required this.backend, required this.locale, required this.onLocaleChanged});
  final TelekhatbootBackend backend;
  final Locale locale;
  final ValueChanged<Locale> onLocaleChanged;

  @override
  State<LiveInbox> createState() => _LiveInboxState();
}

class _LiveInboxState extends State<LiveInbox> {
  late Future<List<Map<String, dynamic>>> _conversations;
  final Map<String, Future<Map<String, dynamic>>> _profileRequests = {};

  Future<Map<String, dynamic>> _profileFor(String userId) {
    return _profileRequests.putIfAbsent(userId, () async {
      final row = await widget.backend.client
          .from('profiles')
          .select('display_name, username')
          .eq('id', userId)
          .maybeSingle();
      return row == null ? <String, dynamic>{} : Map<String, dynamic>.from(row);
    });
  }

  String t(String ar, String en, String fr) {
    switch (widget.locale.languageCode) {
      case 'en': return en;
      case 'fr': return fr;
      default: return ar;
    }
  }

  @override
  void initState() { super.initState(); _reload(); }
  void _reload() => _conversations = widget.backend.listConversations();

  Future<void> _newChat() async {
    final controller = TextEditingController();
    final username = await showDialog<String>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(t('محادثة جديدة', 'New chat', 'Nouveau message')),
        content: TextField(controller: controller, decoration: InputDecoration(prefixText: '@', labelText: t('اسم المستخدم', 'Username', 'Nom d’utilisateur'))),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: Text(t('إلغاء', 'Cancel', 'Annuler'))),
          FilledButton(onPressed: () => Navigator.pop(context, controller.text.trim()), child: Text(t('متابعة', 'Continue', 'Continuer'))),
        ],
      ),
    );
    controller.dispose();
    if (username == null || username.isEmpty) return;
    try {
      final profile = await widget.backend.findUser(username);
      final conversation = await widget.backend.createDirectConversation(profile['id'] as String);
      if (!mounted) return;
      setState(_reload);
      Navigator.push(context, MaterialPageRoute(builder: (_) => ConversationScreen(
        conversationId: conversation['id'] as String,
        peerName: profile['display_name'] as String,
        locale: widget.locale,
      )));
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t('تعذر بدء المحادثة. تحقق من اسم المستخدم وحاول مجدداً.', 'Could not start the chat. Check the username and try again.', 'Impossible de démarrer la conversation. Vérifiez le nom et réessayez.'))));
    }
  }

  Future<void> _signOut() async {
    await widget.backend.signOut();
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.backend.currentUser;
    return Scaffold(
      appBar: AppBar(
        title: const Text('WATEELGRAM', style: TextStyle(fontWeight: FontWeight.w800)),
        actions: [
          _LanguageMenu(locale: widget.locale, onChanged: widget.onLocaleChanged),
          IconButton(tooltip: t('تسجيل الخروج', 'Sign out', 'Déconnexion'), onPressed: _signOut, icon: const Icon(Icons.logout)),
        ],
      ),
      body: Column(
        children: [
          Container(
            margin: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            padding: const EdgeInsets.all(16),
            width: double.infinity,
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [Color(0xFF2457D6), Color(0xFF5938B8)]),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(t('تواصل مع العالم بلغتك', 'Connect with the world', 'Connectez-vous au monde'),
                style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.bold)),
              const SizedBox(height: 5),
              Text(user?.phone ?? '', style: const TextStyle(color: Colors.white70)),
            ]),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
            child: Row(children: [
              Expanded(child: Text(t('المحادثات', 'Chats', 'Messages'), style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800))),
              IconButton(onPressed: () => setState(_reload), icon: const Icon(Icons.refresh)),
            ]),
          ),
          Expanded(
            child: FutureBuilder<List<Map<String, dynamic>>>(
              future: _conversations,
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) return const Center(child: CircularProgressIndicator());
                if (snapshot.hasError) return Center(child: Text(t('تعذر تحميل المحادثات. حاول التحديث.', 'Could not load chats. Please refresh.', 'Impossible de charger les messages. Actualisez.')));
                final rows = snapshot.data ?? [];
                if (rows.isEmpty) return Center(child: Text(t('لا توجد محادثات بعد. ابدأ محادثة جديدة.', 'No chats yet. Start a new conversation.', 'Aucune conversation. Commencez-en une.')));
                return ListView.separated(
                  itemCount: rows.length,
                  separatorBuilder: (_, __) => const Divider(height: 1, indent: 72),
                  itemBuilder: (context, index) {
                    final row = rows[index];
                    final me = user!.id;
                    final peerId = row['user_low'] == me ? row['user_high'] : row['user_low'];
                    return FutureBuilder<Map<String, dynamic>>(
                      future: _profileFor(peerId),
                      builder: (context, profileSnapshot) {
                        final name = profileSnapshot.data?['display_name'] as String? ?? t('مستخدم', 'User', 'Utilisateur');
                        final username = profileSnapshot.data?['username'] as String? ?? '';
                        return ListTile(
                          leading: const CircleAvatar(backgroundColor: Color(0xFFE2E9FF), child: Icon(Icons.person, color: Color(0xFF2457D6))),
                          title: Text(name, style: const TextStyle(fontWeight: FontWeight.w700)),
                          subtitle: Text(username),
                          trailing: const Icon(Icons.chevron_right),
                          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ConversationScreen(
                            conversationId: row['id'] as String, peerName: name, locale: widget.locale,
                          ))),
                        );
                      },
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _newChat,
        icon: const Icon(Icons.edit),
        label: Text(t('محادثة جديدة', 'New chat', 'Nouveau')),
      ),
    );
  }
}

class ConversationScreen extends StatelessWidget {
  const ConversationScreen({super.key, required this.conversationId, required this.peerName, required this.locale});
  final String conversationId;
  final String peerName;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    String t(String ar, String en, String fr) => locale.languageCode == 'en' ? en : locale.languageCode == 'fr' ? fr : ar;
    return Scaffold(
      appBar: AppBar(title: Text(peerName)),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            const Icon(Icons.lock_outline, size: 52, color: Color(0xFF2457D6)),
            const SizedBox(height: 16),
            Text(t('تم إنشاء المحادثة على الخادم بنجاح.', 'Conversation created successfully on the server.', 'Conversation créée avec succès sur le serveur.'), textAlign: TextAlign.center, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 10),
            Text(t('إرسال الرسائل متوقف مؤقتاً حتى دمج بروتوكول تشفير طرفي مدقّق. لن نرسل رسائلك كنص مكشوف.', 'Sending is paused until an audited end-to-end encryption protocol is integrated. Your messages will not be sent as plaintext.', 'L’envoi est suspendu jusqu’à l’intégration d’un protocole de chiffrement de bout en bout audité.'), textAlign: TextAlign.center),
          ]),
        ),
      ),
    );
  }
}

// Kept as a visual-only preview for widget tests; the running app uses AuthGate.
class InboxScreen extends StatelessWidget {
  const InboxScreen({required this.locale, required this.onLocaleChanged, super.key});
  final Locale locale;
  final ValueChanged<Locale> onLocaleChanged;

  String t(String ar, String en, String fr) => locale.languageCode == 'en' ? en : locale.languageCode == 'fr' ? fr : ar;

  @override
  Widget build(BuildContext context) {
    final chats = [
      _ChatPreview(name: t('ليلى', 'Layla', 'Leïla'), message: t('مرحباً! كيف حالك؟', 'Hello! How are you?', 'Bonjour ! Ça va ?'), time: '10:42', initials: 'L', unread: 2),
      _ChatPreview(name: t('فريق العمل', 'Project team', 'Équipe projet'), message: t('تم إرسال الملف', 'The file was sent', 'Le fichier a été envoyé'), time: '09:18', initials: 'T'),
      _ChatPreview(name: t('أحمد', 'Ahmed', 'Ahmed'), message: t('شكراً لك', 'Thank you', 'Merci'), time: t('أمس', 'Yesterday', 'Hier'), initials: 'A'),
    ];
    return Scaffold(
      appBar: AppBar(title: const Text('WATEELGRAM'), actions: [_LanguageMenu(locale: locale, onChanged: onLocaleChanged)]),
      body: Column(children: [
        Container(margin: const EdgeInsets.all(16), padding: const EdgeInsets.all(16), width: double.infinity,
          decoration: BoxDecoration(gradient: const LinearGradient(colors: [Color(0xFF2457D6), Color(0xFF5938B8)]), borderRadius: BorderRadius.circular(20)),
          child: Text(t('تواصل مع العالم بلغتك', 'Connect with the world', 'Connectez-vous au monde'), style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.bold))),
        Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Align(alignment: Alignment.centerLeft, child: Text(t('المحادثات', 'Chats', 'Messages')))),
        Expanded(child: ListView(children: chats.map((chat) => ListTile(
          leading: CircleAvatar(child: Text(chat.initials)), title: Text(chat.name), subtitle: Text(chat.message), trailing: Text(chat.time),
        )).toList())),
      ]),
    );
  }
}

class _LanguageMenu extends StatelessWidget {
  const _LanguageMenu({required this.locale, required this.onChanged});
  final Locale locale;
  final ValueChanged<Locale> onChanged;
  @override
  Widget build(BuildContext context) => PopupMenuButton<String>(
    tooltip: locale.languageCode == 'ar' ? 'اللغة' : locale.languageCode == 'fr' ? 'Langue' : 'Language',
    icon: const Icon(Icons.language),
    onSelected: (value) => onChanged(Locale(value)),
    itemBuilder: (context) => const [
      PopupMenuItem(value: 'ar', child: Text('العربية')),
      PopupMenuItem(value: 'en', child: Text('English')),
      PopupMenuItem(value: 'fr', child: Text('Français')),
    ],
  );
}

class _ChatPreview {
  const _ChatPreview({required this.name, required this.message, required this.time, required this.initials, this.unread = 0});
  final String name;
  final String message;
  final String time;
  final String initials;
  final int unread;
}
