import 'dart:async';
import 'dart:convert';
import 'package:firebase_auth/firebase_auth.dart' as firebase_auth;
import 'package:firebase_core/firebase_core.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

/// Firebase verifies phone ownership; Supabase uses the Firebase ID token
/// to authorize database, Storage and Realtime requests.
class TelekhatbootBackendConfig {
  static const supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://szzoempldrnhwtgjmtgi.supabase.co',
  );
  static const publishableKey = String.fromEnvironment(
    'SUPABASE_PUBLISHABLE_KEY',
    defaultValue: 'sb_publishable_0dBuU1GlK0eKw6fVICmd5g_Zq9_l3ZP',
  );
  static bool get isConfigured =>
      supabaseUrl.startsWith('https://') &&
      publishableKey.isNotEmpty &&
      !supabaseUrl.contains('YOUR_PROJECT');

  static Future<bool> initialize() async {
    if (!isConfigured) return false;
    await Firebase.initializeApp();
    await Supabase.initialize(
      url: supabaseUrl,
      publishableKey: publishableKey,
      accessToken: () async =>
          await firebase_auth.FirebaseAuth.instance.currentUser?.getIdToken(),
    );
    return true;
  }
}

String normalizeInternationalPhone(String value) {
  final digits = StringBuffer();
  for (final rune in value.trim().runes) {
    if (rune >= 0x30 && rune <= 0x39) {
      digits.writeCharCode(rune);
    } else if (rune >= 0x0660 && rune <= 0x0669) {
      digits.writeCharCode(0x30 + rune - 0x0660);
    } else if (rune >= 0x06F0 && rune <= 0x06F9) {
      digits.writeCharCode(0x30 + rune - 0x06F0);
    } else if (rune == 0x2B && digits.isEmpty) {
      digits.write('+');
    } else if (rune == 0x20 || rune == 0x2D || rune == 0x28 ||
        rune == 0x29 || rune == 0x2E || rune == 0xA0) {
      continue;
    } else {
      throw ArgumentError.value(value, 'phone', 'Use international format, e.g. +963…');
    }
  }
  final normalized = digits.toString();
  final nationalDigits = normalized.startsWith('+') ? normalized.substring(1) : '';
  if (!RegExp(r'^[0-9]{8,15}$').hasMatch(nationalDigits)) {
    throw ArgumentError.value(value, 'phone', 'Use international format, e.g. +963…');
  }
  return '+$nationalDigits';
}

String joinCountryAndNational(String countryCode, String number) {
  final national = number.replaceFirst(RegExp(r'^[0\u0660\u06F0]+'), '');
  return '$countryCode$national';
}

enum AuthErrorKind {
  invalidName, invalidPhone, smsNotConfigured, smsSendFailed,
  rateLimited, badCode, network, unknown,
}

AuthErrorKind classifyAuthError(Object error) {
  final raw = error.toString().toLowerCase();
  bool has(List<String> keys) => keys.any(raw.contains);
  if (has(['invalid_display_name'])) return AuthErrorKind.invalidName;
  if (has(['socketexception', 'failed host lookup', 'clientexception',
    'timeoutexception', 'handshakeexception', 'network-request-failed'])) {
    return AuthErrorKind.network;
  }
  if (has(['operation-not-allowed', 'phone_number_not_enabled',
    'phone_provider_disabled', 'unsupported phone provider'])) {
    return AuthErrorKind.smsNotConfigured;
  }
  if (has(['invalid-phone-number', 'invalid_phone', 'use international format'])) {
    return AuthErrorKind.invalidPhone;
  }
  if (has(['too-many-requests', 'quota-exceeded', 'rate limit',
    'over_sms_send_rate_limit', 'sms_send_rate_limit'])) {
    return AuthErrorKind.rateLimited;
  }
  if (has(['invalid-verification-code', 'session-expired', 'code-expired',
    'token has expired', 'token is invalid'])) {
    return AuthErrorKind.badCode;
  }
  if (has(['captcha-check-failed', 'app-not-authorized', 'internal-error',
    'sms_send_failed', 'error sending confirmation otp'])) {
    return AuthErrorKind.smsSendFailed;
  }
  return AuthErrorKind.unknown;
}

class TelekhatbootBackend {
  TelekhatbootBackend(this.client, {firebase_auth.FirebaseAuth? auth})
      : auth = auth ?? firebase_auth.FirebaseAuth.instance;

  final SupabaseClient client;
  final firebase_auth.FirebaseAuth auth;
  String? _verificationId;

  firebase_auth.User? get currentUser => auth.currentUser;
  String? get currentUserId => auth.currentUser?.uid;
  Stream<firebase_auth.User?> get authChanges => auth.authStateChanges();

  String _normalizePhone(String value) => normalizeInternationalPhone(value);

  Future<bool> sendPhoneOtp(
    String phone, {
    required String displayName,
  }) async {
    final cleanName = displayName.trim();
    if (cleanName.isEmpty || cleanName.length > 80) {
      throw StateError('invalid_display_name');
    }
    final completer = Completer<bool>();
    await auth.verifyPhoneNumber(
      phoneNumber: _normalizePhone(phone),
      timeout: const Duration(seconds: 60),
      verificationCompleted: (credential) async {
        try {
          final response = await auth.signInWithCredential(credential);
          final user = response.user ?? auth.currentUser;
          if (user == null) {
            throw StateError('Firebase sign-in returned no user');
          }
          await _ensureProfile(user, cleanName);
          if (!completer.isCompleted) completer.complete(true);
        } catch (error, stack) {
          if (!completer.isCompleted) {
            completer.completeError(error, stack);
          } else {
            try {
              await auth.signOut();
            } catch (_) {
              // Preserve the original profile/bootstrap failure.
            }
          }
        }
      },
      verificationFailed: (error) {
        if (!completer.isCompleted) completer.completeError(error);
      },
      codeSent: (verificationId, resendToken) {
        _verificationId = verificationId;
        if (!completer.isCompleted) completer.complete(false);
      },
      codeAutoRetrievalTimeout: (verificationId) {
        _verificationId = verificationId;
        if (!completer.isCompleted) completer.complete(false);
      },
    );
    return completer.future;
  }

  Future<firebase_auth.UserCredential> verifyPhoneOtp({
    required String phone,
    required String token,
    required String displayName,
  }) async {
    _normalizePhone(phone);
    if (!RegExp(r'^[0-9]{6}$').hasMatch(token.trim())) {
      throw ArgumentError.value(token, 'token', 'Enter the 6-digit SMS code');
    }
    final verificationId = _verificationId;
    if (verificationId == null || verificationId.isEmpty) {
      throw StateError('session-expired');
    }
    final credential = firebase_auth.PhoneAuthProvider.credential(
      verificationId: verificationId,
      smsCode: token.trim(),
    );
    final response = await auth.signInWithCredential(credential);
    final user = response.user ?? auth.currentUser;
    if (user == null) throw StateError('Firebase sign-in returned no user');

    try {
      await _ensureProfile(user, displayName);
    } catch (error) {
      try {
        await auth.signOut();
      } catch (_) {
        // Keep the profile bootstrap error as the primary failure.
      }
      rethrow;
    }
    _verificationId = null;
    return response;
  }

  Future<void> _ensureProfile(
    firebase_auth.User user,
    String displayName,
  ) async {
    final cleanName = displayName.trim();
    if (cleanName.isEmpty || cleanName.length > 80) {
      throw StateError('invalid_display_name');
    }

    // Refresh the Firebase ID token before the first Supabase profile request.
    await user.getIdToken(true);
    await user.updateDisplayName(cleanName);

    final existing = await client
        .from('profiles')
        .select('id')
        .eq('id', user.uid)
        .maybeSingle();
    if (existing == null) {
      final safeUid = user.uid.replaceAll(RegExp(r'[^A-Za-z0-9_]'), '');
      final username = 'u' + safeUid;
      if (username.length < 3 || username.length > 32) {
        throw StateError('invalid_firebase_uid_for_username');
      }
      await client.from('profiles').insert({
        'id': user.uid,
        'username': username,
        'display_name': cleanName,
        'preferred_locale': 'ar',
      });
    } else {
      await client.from('profiles')
          .update({'display_name': cleanName})
          .eq('id', user.uid);
    }
  }

  Future<Map<String, dynamic>> findUser(String username) async {
    final normalized = username.trim().replaceFirst(RegExp(r'^@'), '');
    if (!RegExp(r'^[A-Za-z0-9_]{3,32}$').hasMatch(normalized)) {
      throw ArgumentError.value(username, 'username');
    }
    try {
      final result = await client.rpc('search_profile_by_username',
        params: {'search_username': normalized});
      final List<dynamic> rows = result is List
          ? result : (result == null ? <dynamic>[] : <dynamic>[result]);
      if (rows.isEmpty) throw StateError('User not found');
      return Map<String, dynamic>.from(rows.first as Map);
    } on PostgrestException catch (error) {
      if (error.code != 'PGRST202' && error.code != '42883') rethrow;
    }
    final row = await client.from('profiles')
      .select('id, username, display_name, preferred_locale, avatar_url')
      .eq('username', normalized).maybeSingle();
    if (row == null) throw StateError('User not found');
    return row;
  }

  Future<Map<String, dynamic>> createDirectConversation(String otherUserId) async {
    final result = await client.rpc('create_direct_conversation',
      params: {'other_user_id': otherUserId});
    return Map<String, dynamic>.from(result as Map);
  }

  Future<List<Map<String, dynamic>>> listConversations() async {
    final userId = currentUserId;
    if (userId == null) throw StateError('Authentication required');
    final rows = await client.from('conversations')
      .select('id, kind, user_low, user_high, created_at, updated_at')
      .or('user_low.eq.$userId,user_high.eq.$userId')
      .order('updated_at', ascending: false);
    return rows.map((row) => Map<String, dynamic>.from(row)).toList();
  }

  Stream<List<Map<String, dynamic>>> watchMessages(String conversationId) {
    return client.from('messages').stream(primaryKey: ['id'])
      .eq('conversation_id', conversationId).order('created_at')
      .map((rows) => rows.map((row) => Map<String, dynamic>.from(row)).toList());
  }

  Future<void> sendEncryptedEnvelope({
    required String conversationId,
    required String clientMessageId,
    required String protocolVersion,
    required String envelopeBase64,
  }) async {
    final userId = currentUserId;
    if (userId == null) throw StateError('Authentication required');
    if (protocolVersion.isEmpty || protocolVersion.length > 32) {
      throw ArgumentError.value(protocolVersion, 'protocolVersion');
    }
    final decoded = base64Decode(envelopeBase64);
    if (decoded.isEmpty || decoded.length > 64 * 1024) {
      throw ArgumentError('Encrypted envelope must be between 1 byte and 64 KiB');
    }
    await client.from('messages').insert({
      'conversation_id': conversationId,
      'sender_id': userId,
      'client_message_id': clientMessageId,
      'protocol_version': protocolVersion,
      'envelope_base64': envelopeBase64,
    });
  }

  Future<void> blockUser(String userId) async {
    final currentId = currentUserId;
    if (currentId == null) throw StateError('Authentication required');
    await client.from('user_blocks').upsert({
      'blocker_id': currentId, 'blocked_id': userId,
    }, ignoreDuplicates: true);
  }

  Future<void> unblockUser(String userId) async {
    final currentId = currentUserId;
    if (currentId == null) throw StateError('Authentication required');
    await client.from('user_blocks').delete()
      .eq('blocker_id', currentId).eq('blocked_id', userId);
  }
}
).hasMatch(username)) {
        throw StateError('invalid_firebase_uid_for_username');
      }
      await client.from('profiles').insert({
        'id': user.uid,
        'username': username,
        'display_name': cleanName,
        'preferred_locale': 'ar',
      });
    } else {
      await client.from('profiles')
          .update({'display_name': cleanName})
          .eq('id', user.uid);
    }
  }

  Future<void> signOut() => auth.signOut();

  Future<Map<String, dynamic>> findUser(String username) async {
    final normalized = username.trim().replaceFirst(RegExp(r'^@'), '');
    if (!RegExp(r'^[A-Za-z0-9_]{3,32}$').hasMatch(normalized)) {
      throw ArgumentError.value(username, 'username');
    }
    try {
      final result = await client.rpc('search_profile_by_username',
        params: {'search_username': normalized});
      final List<dynamic> rows = result is List
          ? result : (result == null ? <dynamic>[] : <dynamic>[result]);
      if (rows.isEmpty) throw StateError('User not found');
      return Map<String, dynamic>.from(rows.first as Map);
    } on PostgrestException catch (error) {
      if (error.code != 'PGRST202' && error.code != '42883') rethrow;
    }
    final row = await client.from('profiles')
      .select('id, username, display_name, preferred_locale, avatar_url')
      .eq('username', normalized).maybeSingle();
    if (row == null) throw StateError('User not found');
    return row;
  }

  Future<Map<String, dynamic>> createDirectConversation(String otherUserId) async {
    final result = await client.rpc('create_direct_conversation',
      params: {'other_user_id': otherUserId});
    return Map<String, dynamic>.from(result as Map);
  }

  Future<List<Map<String, dynamic>>> listConversations() async {
    final userId = currentUserId;
    if (userId == null) throw StateError('Authentication required');
    final rows = await client.from('conversations')
      .select('id, kind, user_low, user_high, created_at, updated_at')
      .or('user_low.eq.$userId,user_high.eq.$userId')
      .order('updated_at', ascending: false);
    return rows.map((row) => Map<String, dynamic>.from(row)).toList();
  }

  Stream<List<Map<String, dynamic>>> watchMessages(String conversationId) {
    return client.from('messages').stream(primaryKey: ['id'])
      .eq('conversation_id', conversationId).order('created_at')
      .map((rows) => rows.map((row) => Map<String, dynamic>.from(row)).toList());
  }

  Future<void> sendEncryptedEnvelope({
    required String conversationId,
    required String clientMessageId,
    required String protocolVersion,
    required String envelopeBase64,
  }) async {
    final userId = currentUserId;
    if (userId == null) throw StateError('Authentication required');
    if (protocolVersion.isEmpty || protocolVersion.length > 32) {
      throw ArgumentError.value(protocolVersion, 'protocolVersion');
    }
    final decoded = base64Decode(envelopeBase64);
    if (decoded.isEmpty || decoded.length > 64 * 1024) {
      throw ArgumentError('Encrypted envelope must be between 1 byte and 64 KiB');
    }
    await client.from('messages').insert({
      'conversation_id': conversationId,
      'sender_id': userId,
      'client_message_id': clientMessageId,
      'protocol_version': protocolVersion,
      'envelope_base64': envelopeBase64,
    });
  }

  Future<void> blockUser(String userId) async {
    final currentId = currentUserId;
    if (currentId == null) throw StateError('Authentication required');
    await client.from('user_blocks').upsert({
      'blocker_id': currentId, 'blocked_id': userId,
    }, ignoreDuplicates: true);
  }

  Future<void> unblockUser(String userId) async {
    final currentId = currentUserId;
    if (currentId == null) throw StateError('Authentication required');
    await client.from('user_blocks').delete()
      .eq('blocker_id', currentId).eq('blocked_id', userId);
  }
}
