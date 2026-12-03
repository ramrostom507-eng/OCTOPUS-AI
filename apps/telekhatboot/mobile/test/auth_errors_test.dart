import 'package:flutter_test/flutter_test.dart';
import 'package:telekhatboot/telekhatboot_backend.dart';

void main() {
  group('joinCountryAndNational', () {
    test('drops the national trunk zero', () {
      expect(joinCountryAndNational('+963', '0944123456'), '+963944123456');
      expect(joinCountryAndNational('+963', '944123456'), '+963944123456');
    });

    test('handles Arabic and Persian trunk zeroes', () {
      expect(joinCountryAndNational('+963', '٠٩٤٤١٢٣٤٥٦'), '+963٩٤٤١٢٣٤٥٦');
      expect(joinCountryAndNational('+963', '۰۹۴۴۱۲۳۴۵۶'), '+963۹۴۴۱۲۳۴۵۶');
    });

    test('result passes international validation', () {
      expect(
        normalizeInternationalPhone(joinCountryAndNational('+963', '0944123456')),
        '+963944123456',
      );
    });
  });

  group('classifyAuthError', () {
    test('network failures remain distinct', () {
      expect(
        classifyAuthError(Exception('ClientException with SocketException: Failed host lookup')),
        AuthErrorKind.network,
      );
    });

    test('weak password is identified', () {
      expect(classifyAuthError(Exception('weak_password')), AuthErrorKind.weakPassword);
    });

    test('existing account is identified', () {
      expect(classifyAuthError(Exception('user_already_exists')), AuthErrorKind.accountExists);
    });

    test('invalid credentials are identified', () {
      expect(classifyAuthError(Exception('Invalid login credentials')), AuthErrorKind.invalidCredentials);
    });

    test('phone confirmation requirement is explained', () {
      expect(classifyAuthError(StateError('phone_confirmation_required')),
          AuthErrorKind.phoneConfirmationRequired);
    });

    test('rate limiting is distinct from credential errors', () {
      expect(classifyAuthError(Exception('over_request_rate_limit')),
          AuthErrorKind.rateLimited);
    });

    test('unknown server errors are not mislabeled as credentials', () {
      expect(classifyAuthError(Exception('AuthApiException(statusCode: 500)')),
          AuthErrorKind.unknown);
    });

    test('empty name', () {
      expect(classifyAuthError(StateError('invalid_display_name')),
          AuthErrorKind.invalidName);
    });
  });
}
