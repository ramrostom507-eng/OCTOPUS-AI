import 'package:flutter_test/flutter_test.dart';
import 'package:telekhatboot/telekhatboot_backend.dart';

void main() {
  group('joinCountryAndNational', () {
    test('drops the national trunk zero', () {
      expect(joinCountryAndNational('+963', '0944123456'), '+963944123456');
      expect(joinCountryAndNational('+963', '944123456'), '+963944123456');
    });
    test('result passes international validation', () {
      expect(
        normalizeInternationalPhone(joinCountryAndNational('+963', '0944123456')),
        '+963944123456',
      );
    });
  });

  group('classifyAuthError', () {
    test('network failures are not reported as wrong code', () {
      expect(
        classifyAuthError(Exception(
            'AuthRetryableFetchException(message: ClientException with SocketException: Failed host lookup, statusCode: null)')),
        AuthErrorKind.network,
      );
    });
    test('disabled phone provider', () {
      expect(
        classifyAuthError(Exception(
            'AuthApiException(message: Unsupported phone provider, statusCode: 422, code: phone_provider_disabled)')),
        AuthErrorKind.smsNotConfigured,
      );
    });
    test('sms send failure is distinct from rate limit', () {
      expect(
        classifyAuthError(Exception(
            'AuthApiException(message: Error sending confirmation OTP to provider, statusCode: 500, code: sms_send_failed)')),
        AuthErrorKind.smsSendFailed,
      );
      expect(
        classifyAuthError(Exception('over_sms_send_rate_limit')),
        AuthErrorKind.rateLimited,
      );
    });
    test('expired or invalid code', () {
      expect(
        classifyAuthError(Exception('Token has expired or is invalid')),
        AuthErrorKind.badCode,
      );
    });
    test('unknown errors with statusCode are not "wrong code"', () {
      expect(
        classifyAuthError(Exception('AuthApiException(message: boom, statusCode: 500)')),
        AuthErrorKind.unknown,
      );
    });
    test('empty name', () {
      expect(classifyAuthError(StateError('invalid_display_name')), AuthErrorKind.invalidName);
    });
  });
}
