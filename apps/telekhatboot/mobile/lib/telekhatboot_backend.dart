import 'dart:convert';

import 'package:supabase_flutter/supabase_flutter.dart';

/// Public client configuration. Supply values at build/run time; never embed
/// a service-role key in the mobile application.
class TelekhatbootBackendConfig {
  static const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
  static const supabaseAnonKey = String.fromEnvironment('SUPABASE_ANON_KEY');

  static bool get isConfigured =>
      supabaseUrl.startsWith('https://') &&
      supabaseAnonKey.isNotEmpty &&
      !supabaseUrl.contains('YOUR_PROJECT');

  static Future<bool> initialize() async {
    if (!isConfigured) return false;
    await Supabase.initialize(url: supabaseUrl, publishableKey: supabaseAnonKey);
    return true;
  }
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

  Future<AuthResponse> signUp({
    required String email,
    required String password,
    required String displayName,
    required String username,
    required String locale,
  }) {
    if (!const {'ar', 'en', 'fr'}.contains(locale)) {
      throw ArgumentError.value(locale, 'locale');
    }
    final normalizedUsername = username.trim().replaceFirst(RegExp(r'^@'), '');
    if (!RegExp(r'^[a-zA-Z0-9_]{3,32}
      password: password,
      data: {
        'display_name': displayName.trim(),
        'username': normalizedUsername,
        'preferred_locale': locale,
      },
    );
  }

  Future<AuthResponse> signIn({
    required String email,
    required String password,
  }) =>
      client.auth.signInWithPassword(
        email: email.trim(),
        password: password,
      );

  Future<void> signOut() => client.auth.signOut();

  Future<Map<String, dynamic>> findUser(String username) async {
    final normalized = username.trim().replaceFirst(RegExp(r'^@'), '');
    if (!RegExp(r'^[a-zA-Z0-9_]{3,32}$').hasMatch(normalized)) {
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
).hasMatch(normalizedUsername)) {
      throw ArgumentError.value(username, 'username');
    }
    return client.auth.signUp(
      email: email.trim(),
      password: password,
      data: {
        'display_name': displayName.trim(),
        'preferred_locale': locale,
      },
    );
  }

  Future<AuthResponse> signIn({
    required String email,
    required String password,
  }) =>
      client.auth.signInWithPassword(
        email: email.trim(),
        password: password,
      );

  Future<void> signOut() => client.auth.signOut();

  Future<Map<String, dynamic>> findUser(String username) async {
    final normalized = username.trim().replaceFirst(RegExp(r'^@'), '');
    if (!RegExp(r'^[a-zA-Z0-9_]{3,32}$').hasMatch(normalized)) {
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
