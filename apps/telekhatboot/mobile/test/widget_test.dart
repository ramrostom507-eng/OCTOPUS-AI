import 'package:flutter_test/flutter_test.dart';
import 'package:telekhatboot/main.dart';

void main() {
  testWidgets('renders TELEKHATBOOT multilingual inbox prototype',
      (tester) async {
    await tester.pumpWidget(const TelekhatbootApp());

    expect(find.text('TELEKHATBOOT'), findsOneWidget);
    expect(find.text('المحادثات'), findsOneWidget);
    expect(find.text('ليلى'), findsOneWidget);
  });
}
