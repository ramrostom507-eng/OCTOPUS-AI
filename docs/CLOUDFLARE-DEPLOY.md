# نشر OCTOPUS CORE على Cloudflare

هذا المسار يستخدم Cloudflare Workers مع D1 لحفظ الأذرع وسجل النشاط بشكل دائم. لا يحتاج إلى Render أو بطاقة دفع ضمن حدود الخطة المجانية الحالية لدى Cloudflare، مع الالتزام بحدود الاستخدام وشروط الحساب.

## المتطلبات قبل النشر

1. حساب Cloudflare.
2. إنشاء قاعدة D1 باسم octopus-core-db.
3. تحديث database_id في wrangler.toml بالمعرّف الحقيقي الذي يعيده أمر الإنشاء.
4. إعداد سر OCTOPUS_API_TOKEN من الطرفية، وعدم وضعه في GitHub أو داخل الملفات.

## أوامر الإعداد

من مجلد المشروع:

    npx wrangler login
    npx wrangler d1 create octopus-core-db

انسخ database_id الناتج إلى wrangler.toml مكان REPLACE_WITH_D1_DATABASE_ID، ثم:

    npx wrangler d1 migrations apply octopus-core-db --remote
    npx wrangler secret put OCTOPUS_API_TOKEN
    npx wrangler deploy

عند طلب الرمز، أدخل قيمة طويلة وعشوائية واحفظها في مكان آمن. لا ترسلها إلى أحد ولا تضعها في مستودع GitHub.

## الاختبار

بعد النشر:
- افتح رابط Worker الذي يعرضه أمر النشر؛ يجب أن تظهر لوحة OCTOPUS.
- افتح /health؛ يجب أن يعيد ok: true.
- أدخل رمز API في اللوحة للاتصال.

## الحالة الوظيفية والحدود

- لوحة التحكم وواجهات الأذرع وموجز مصنع التطبيقات تعمل على Worker.
- تسجيل الأذرع وسجل النشاط محفوظان في D1.
- الأذرع تسجل بحالة pending فقط؛ لا يوجد توجيه حي إلى التطبيقات حتى الآن.
- مصنع التطبيقات ينتج موجز مواصفات فقط؛ لا يولد كوداً ولا ينشر تطبيقات تلقائياً.
- لا تضع مفاتيح ChatMALIK أو OMNIVEX أو غيرها داخل هذا المشروع. الربط المستقبلي سيكون عبر أسرار مستقلة وواجهات خادمية.
- الموافقات البشرية مطلوبة قبل النشر الإنتاجي أو أي خدمة مدفوعة أو عملية حساسة.

## النشر من GitHub Actions دون تشغيل أوامر على الهاتف

بعد إنشاء قاعدة D1 وتحديث database_id في wrangler.toml:

1. أنشئ Cloudflare API Token بصلاحيات تحرير Workers Scripts وD1.
2. من إعدادات مستودع GitHub افتح Settings ثم Secrets and variables ثم Actions، وأضف الأسرار التالية:
   - CLOUDFLARE_API_TOKEN: رمز Cloudflare API.
   - CLOUDFLARE_ACCOUNT_ID: معرّف حساب Cloudflare.
   - OCTOPUS_API_TOKEN: رمز طويل وعشوائي تختاره وتحفظه لاستخدام لوحة التحكم.
3. افتح تبويب Actions في المستودع، واختر Deploy OCTOPUS to Cloudflare، ثم Run workflow.

سيرفع سير العمل سر API إلى Worker، ويطبق ترحيلات قاعدة D1، ثم ينشر التطبيق. لا تضع أيّاً من هذه القيم في ملفات المستودع أو في الرسائل العامة.
