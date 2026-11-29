import 'dart:convert';

import 'package:supabase_flutter/supabase_flutter.dart';

/// Public client configuration. The publishable key is safe for client use;
/// never embed a Supabase secret/service-role key in the mobile application.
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
    await Supabase.initialize(
      url: supabaseUrl,
      publishableKey: publishableKey,
    );
    return true;
  }
}

/// Converts a phone number to international form and normalizes Arabic digits.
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
    } else if (rune == 0x20 ||
        rune == 0x2D ||
        rune == 0x28 ||
        rune == 0x29 ||
        rune == 0x2E ||
        rune == 0xA0) {
      continue;
    } else {
      throw ArgumentError.value(value, 'phone', 'Use international format, e.g. +963…');
    }
  }
  final normalized = digits.toString();
  final nationalDigits = normalized.startsWith('+')
      ? normalized.substring(1)
      : '';
  if (!RegExp(r'^[0-9]{8,15}
///
/// Message payloads must already be encrypted by a reviewed client-side
/// protocol before calling [sendEncryptedEnvelope]. This class deliberately
/// does not invent or claim to implement end-to-end encryption.
class TelekhatbootBackend {
  TelekhatbootBackend(this.client);

  final SupabaseClient client;

  User? get currentUser => client.auth.currentUser;

  Stream<AuthState> get authChanges => client.auth.onAuthStateChange;

  String _normalizePhone(String value) => normalizeInternationalPhone(value);

  Future<void> sendPhoneOtp(String phone) async {
    await client.auth.signInWithOtp(phone: _normalizePhone(phone));
  }

  Future<AuthResponse> verifyPhoneOtp({
    required String phone,
    required String token,
    required String displayName,
  }) async {
    final normalizedPhone = _normalizePhone(phone);
    if (!RegExp(r'^[0-9]{6}$').hasMatch(token.trim())) {
      throw ArgumentError.value(token, 'token', 'Enter the 6-digit SMS code');
    }
    final response = await client.auth.verifyOTP(
      type: OtpType.sms,
      token: token.trim(),
      phone: normalizedPhone,
    );
    final user = response.user ?? client.auth.currentUser;
    if (user != null && displayName.trim().isNotEmpty) {
      final cleanName = displayName.trim();
      final updated = await client
          .from('profiles')
          .update({'display_name': cleanName})
          .eq('id', user.id)
          .select('id')
          .maybeSingle();
      // A missing profile row should not leave a successfully verified user
      // stuck at the sign-in screen. The UUID-derived username is internal;
      // the user is never asked to choose one.
      if (updated == null) {
        await client.from('profiles').upsert({
          'id': user.id,
          'username': user.id.replaceAll('-', ''),
          'display_name': cleanName,
        }, onConflict: 'id');
      }
    }
    return response;
  }

  Future<void> signOut() => client.auth.signOut();

  Future<Map<String, dynamic>> findUser(String username) async {
    final normalized = username.trim().replaceFirst(RegExp(r'^@'), '');
    if (!RegExp(r'^[A-Za-z0-9_]{3,32}$').hasMatch(normalized)) {
      throw ArgumentError.value(username, 'username');
    }
    final row = await client
        .from('profiles')
        .select('id, username, display_name, preferred_locale, avatar_url')
        .eq('username', normalized)
        .maybeSingle();
    if (row == null) throw StateError('User not found');
    return row;
  }

  Future<Map<String, dynamic>> createDirectConversation(
    String otherUserId,
  ) async {
    final result = await client.rpc(
      'create_direct_conversation',
      params: {'other_user_id': otherUserId},
    );
    return Map<String, dynamic>.from(result as Map);
  }

  Future<List<Map<String, dynamic>>> listConversations() async {
    final userId = currentUser?.id;
    if (userId == null) throw StateError('Authentication required');
    final rows = await client
        .from('conversations')
        .select('id, kind, user_low, user_high, created_at, updated_at')
        .or('user_low.eq.$userId,user_high.eq.$userId')
        .order('updated_at', ascending: false);
    return rows.map((row) => Map<String, dynamic>.from(row)).toList();
  }

  Stream<List<Map<String, dynamic>>> watchMessages(String conversationId) {
    return client
        .from('messages')
        .stream(primaryKey: ['id'])
        .eq('conversation_id', conversationId)
        .order('created_at')
        .map((rows) =>
            rows.map((row) => Map<String, dynamic>.from(row)).toList());
  }

  Future<void> sendEncryptedEnvelope({
    required String conversationId,
    required String clientMessageId,
    required String protocolVersion,
    required String envelopeBase64,
  }) async {
    final userId = currentUser?.id;
    if (userId == null) throw StateError('Authentication required');
    if (protocolVersion.isEmpty || protocolVersion.length > 32) {
      throw ArgumentError.value(protocolVersion, 'protocolVersion');
    }
    final decoded = base64Decode(envelopeBase64);
    if (decoded.isEmpty || decoded.length > 64 * 1024) {
      throw ArgumentError(
          'Encrypted envelope must be between 1 byte and 64 KiB');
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
    final currentId = currentUser?.id;
    if (currentId == null) throw StateError('Authentication required');
    await client.from('user_blocks').upsert({
      'blocker_id': currentId,
      'blocked_id': userId,
    });
  }

  Future<void> unblockUser(String userId) async {
    final currentId = currentUser?.id;
    if (currentId == null) throw StateError('Authentication required');
    await client
        .from('user_blocks')
        .delete()
        .eq('blocker_id', currentId)
        .eq('blocked_id', userId);
  }
}
).hasMatch(nationalDigits)) {
    throw ArgumentError.value(value, 'phone', 'Use international format, e.g. +963…');
  }
  return '+$nationalDigits';
}

/// Supabase data adapter for the first messaging MVP.
///
/// Message payloads must already be encrypted by a reviewed client-side
/// protocol before calling [sendEncryptedEnvelope]. This class deliberately
/// does not invent or claim to implement end-to-end encryption.
class TelekhatbootBackend {
  TelekhatbootBackend(this.client);

  final SupabaseClient client;

  User? get currentUser => client.auth.currentUser;

  Stream<AuthState> get authChanges => client.auth.onAuthStateChange;

  String _normalizePhone(String value) => normalizeInternationalPhone(value);

  Future<void> sendPhoneOtp(String phone) async {
    await client.auth.signInWithOtp(phone: _normalizePhone(phone));
  }

  Future<AuthResponse> verifyPhoneOtp({
    required String phone,
    required String token,
    required String displayName,
  }) async {
    final normalizedPhone = _normalizePhone(phone);
    if (!RegExp(r'^[0-9]{6}$').hasMatch(token.trim())) {
      throw ArgumentError.value(token, 'token', 'Enter the 6-digit SMS code');
    }
    final response = await client.auth.verifyOTP(
      type: OtpType.sms,
      token: token.trim(),
      phone: normalizedPhone,
    );
    final user = response.user ?? client.auth.currentUser;
    if (user != null && displayName.trim().isNotEmpty) {
      final cleanName = displayName.trim();
      final updated = await client
          .from('profiles')
          .update({'display_name': cleanName})
          .eq('id', user.id)
          .select('id')
          .maybeSingle();
      // A missing profile row should not leave a successfully verified user
      // stuck at the sign-in screen. The UUID-derived username is internal;
      // the user is never asked to choose one.
      if (updated == null) {
        await client.from('profiles').upsert({
          'id': user.id,
          'username': user.id.replaceAll('-', ''),
          'display_name': cleanName,
        }, onConflict: 'id');
      }
    }
    return response;
  }

  Future<void> signOut() => client.auth.signOut();

  Future<Map<String, dynamic>> findUser(String username) async {
    final normalized = username.trim().replaceFirst(RegExp(r'^@'), '');
    if (!RegExp(r'^[A-Za-z0-9_]{3,32}$').hasMatch(normalized)) {
      throw ArgumentError.value(username, 'username');
    }
    final row = await client
        .from('profiles')
        .select('id, username, display_name, preferred_locale, avatar_url')
        .eq('username', normalized)
        .maybeSingle();
    if (row == null) throw StateError('User not found');
    return row;
  }

  Future<Map<String, dynamic>> createDirectConversation(
    String otherUserId,
  ) async {
    final result = await client.rpc(
      'create_direct_conversation',
      params: {'other_user_id': otherUserId},
    );
    return Map<String, dynamic>.from(result as Map);
  }

  Future<List<Map<String, dynamic>>> listConversations() async {
    final userId = currentUser?.id;
    if (userId == null) throw StateError('Authentication required');
    final rows = await client
        .from('conversations')
        .select('id, kind, user_low, user_high, created_at, updated_at')
        .or('user_low.eq.$userId,user_high.eq.$userId')
        .order('updated_at', ascending: false);
    return rows.map((row) => Map<String, dynamic>.from(row)).toList();
  }

  Stream<List<Map<String, dynamic>>> watchMessages(String conversationId) {
    return client
        .from('messages')
        .stream(primaryKey: ['id'])
        .eq('conversation_id', conversationId)
        .order('created_at')
        .map((rows) =>
            rows.map((row) => Map<String, dynamic>.from(row)).toList());
  }

  Future<void> sendEncryptedEnvelope({
    required String conversationId,
    required String clientMessageId,
    required String protocolVersion,
    required String envelopeBase64,
  }) async {
    final userId = currentUser?.id;
    if (userId == null) throw StateError('Authentication required');
    if (protocolVersion.isEmpty || protocolVersion.length > 32) {
      throw ArgumentError.value(protocolVersion, 'protocolVersion');
    }
    final decoded = base64Decode(envelopeBase64);
    if (decoded.isEmpty || decoded.length > 64 * 1024) {
      throw ArgumentError(
          'Encrypted envelope must be between 1 byte and 64 KiB');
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
    final currentId = currentUser?.id;
    if (currentId == null) throw StateError('Authentication required');
    await client.from('user_blocks').upsert({
      'blocker_id': currentId,
      'blocked_id': userId,
    });
  }

  Future<void> unblockUser(String userId) async {
    final currentId = currentUser?.id;
    if (currentId == null) throw StateError('Authentication required');
    await client
        .from('user_blocks')
        .delete()
        .eq('blocker_id', currentId)
        .eq('blocked_id', userId);
  }
}
