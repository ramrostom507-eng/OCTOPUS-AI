// Widget coverage for the production startup gate and the isolated visual inbox preview.
// The stable SDK currently deprecates the Material import; keep tests aligned with the app until the replacement stabilizes.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:telekhatboot/main.dart';
import 'package:telekhatboot/telekhatboot_backend.dart';

Widget previewApp() {
  var locale = const Locale('ar');
  return StatefulBuilder(
    builder: (context, setState) => MaterialApp(
      home: Directionality(
        textDirection: locale.languageCode == 'ar' ? TextDirection.rtl : TextDirection.ltr,
        child: InboxScreen(
          locale: locale,
          onLocaleChanged: (next) => setState(() => locale = next),
          onExitGuest: () {},
        ),
      ),
    ),
  );
}

void main() {
  test('normalizes international phone numbers with Arabic and Persian digits', () {
    expect(normalizeInternationalPhone('+963 944 123 456'), '+963944123456');
    expect(normalizeInternationalPhone('+٩٦٣ ٩٤٤ ١٢٣ ٤٥٦'), '+963944123456');
    expect(normalizeInternationalPhone('+۹۶۳ (۹۴۴) ۱۲۳-۴۵۶'), '+963944123456');
  });

  test('rejects phone numbers without a country calling code', () {
    expect(() => normalizeInternationalPhone('0944123456'), throwsArgumentError);
    expect(() => normalizeInternationalPhone('+963abc123456'), throwsArgumentError);
  });

  testWidgets('does not present demo conversations as real when backend is unavailable', (tester) async {
    await tester.pumpWidget(const TelekhatbootApp());

    expect(find.text('WAYTELGRM'), findsOneWidget);
    expect(find.byIcon(Icons.cloud_off_outlined), findsOneWidget);
    expect(find.text('ليلى'), findsNothing);
    expect(find.text('المحادثات التجريبية'), findsNothing);
  });

  testWidgets('opens the app preview without requiring phone or email registration', (tester) async {
    await tester.pumpWidget(const TelekhatbootApp());
    await tester.tap(find.text('دخول كزائر'));
    await tester.pumpAndSettle();

    expect(find.text('وضع الزائر · محادثات تجريبية فقط'), findsOneWidget);
    expect(find.text('المحادثات التجريبية'), findsOneWidget);
    expect(find.text('ليلى'), findsOneWidget);
  });

  testWidgets('can render the inbox preview RTL for visual tests', (tester) async {
    await tester.pumpWidget(previewApp());

    expect(find.text('المحادثات التجريبية'), findsOneWidget);
    expect(find.text('ليلى'), findsOneWidget);
    final appDirection = tester.widget<Directionality>(
      find.ancestor(
        of: find.text('المحادثات التجريبية'),
        matching: find.byType(Directionality),
      ).first,
    );
    expect(appDirection.textDirection, TextDirection.rtl);
  });

  testWidgets('preview switches to English and LTR', (tester) async {
    await tester.pumpWidget(previewApp());

    await tester.tap(find.byIcon(Icons.language));
    await tester.pumpAndSettle();
    await tester.tap(find.text('English'));
    await tester.pumpAndSettle();

    expect(find.text('Demo chats'), findsOneWidget);
    expect(find.text('Layla'), findsOneWidget);
    expect(find.text('المحادثات'), findsNothing);
  });

  testWidgets('preview switches to French', (tester) async {
    await tester.pumpWidget(previewApp());

    await tester.tap(find.byIcon(Icons.language));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Français'));
    await tester.pumpAndSettle();

    expect(find.text('Exemples de conversations'), findsOneWidget);
    expect(find.text('Leïla'), findsOneWidget);
  });
}
