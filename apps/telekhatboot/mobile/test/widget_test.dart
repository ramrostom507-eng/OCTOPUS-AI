// The stable SDK currently deprecates the Material import; keep tests aligned with the app until the replacement stabilizes.
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:telekhatboot/main.dart';

void main() {
  testWidgets('can select Arabic and render the inbox RTL', (tester) async {
    await tester.pumpWidget(const TelekhatbootApp());

    expect(find.text('TELEKHATBOOT'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.language));
    await tester.pumpAndSettle();
    await tester.tap(find.text('العربية'));
    await tester.pumpAndSettle();

    expect(find.text('المحادثات'), findsOneWidget);
    expect(find.text('ليلى'), findsOneWidget);
    final appDirection = tester.widget<Directionality>(
      find.ancestor(
        of: find.text('المحادثات'),
        matching: find.byType(Directionality),
      ).first,
    );
    expect(appDirection.textDirection, TextDirection.rtl);
  });

  testWidgets('switches the inbox to English and LTR', (tester) async {
    await tester.pumpWidget(const TelekhatbootApp());

    await tester.tap(find.byIcon(Icons.language));
    await tester.pumpAndSettle();
    await tester.tap(find.text('English'));
    await tester.pumpAndSettle();

    expect(find.text('Chats'), findsOneWidget);
    expect(find.text('Layla'), findsOneWidget);
    expect(find.text('المحادثات'), findsNothing);
  });

  testWidgets('switches the inbox to French', (tester) async {
    await tester.pumpWidget(const TelekhatbootApp());

    await tester.tap(find.byIcon(Icons.language));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Français'));
    await tester.pumpAndSettle();

    expect(find.text('Messages'), findsOneWidget);
    expect(find.text('Leïla'), findsOneWidget);
  });
}
