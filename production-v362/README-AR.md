# V3.62 — مرشح إعادة الاستخدام الفيزيائي

هذه طبقة اختبار اختيارية مستقلة مبنية فوق V3.61. لا تغيّر محرك الكاميرا أو تربط المحرك التجريبي بالمشهد الإنتاجي.

- احتفظنا بمكونات Stick & Steel ذات ترخيص MIT، وبمهارة اليدين ذات ترخيص MIT، مع التراخيص الأصلية.
- لم ننسخ كود Dexterity Lab لعدم وضوح ترخيصه.
- لا يجوز اعتبار تثبيت الأصابع الهندسي أو تثبيت جسم بقيد ثابت دليلًا على نجاح المصافحة الديناميكية.
- الاختبارات تستعمل Three r187 وRapier 0.21.0 المضمّنين في الإصدار الأساسي، لا الإصدارات التي يطلبها المستودع الخارجي.

من مجلد production-v362 (Node 22.16 أو أحدث):

```powershell
node --experimental-strip-types --experimental-loader ./loader.mjs --test hand-geometry.test.mjs
node --experimental-strip-types --experimental-loader ./loader.mjs --test vendor/stick-steel/tests/physics.test.ts
```

التقرير: QA.json. اختبار الحدود الفيزيائية لم ينجح، والمصافحة الكاملة غير معتمدة.
