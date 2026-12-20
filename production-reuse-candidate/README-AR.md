# EduShorts — Reuse candidate (independent, NOT production approved)

هذه إضافة مستقلة، مبنية على واجهات المصدر المتاحة في أرشيف V3.57. لا تستبدل V3.60 أو أي ملفات سابقة. لا تتضمن فيديو نهائياً.

- CharAI: تم توصيل خوارزمية IK ثنائية العظام إلى محول مستوى ثلاثي الأبعاد في مسار اختبار المصافحة الحالي. رفض الهدف المقيد وعدم تمديد الأطراف؛ الرجوع إلى الخوارزمية السابقة عند الحواف فقط.
- CharAI: مفاتيح مصافحة وحالات أصابع من المصدر، متاحة كمرجع هندسي فقط، غير موصولة بمحرك الأصابع الفيزيائي أو الرسم النهائي.
- Animation Skill: دالة easing الأصلية في مرجع انتقال حالة الأصابع فقط.
- Stick Motion: استخراج خوارزميات IK للساق والمشي من starter.html؛ أدوات مرجعية، غير موصولة بمسار الدرج المعتمد. legReference يتلقى إحداثيات مستوية بالمتر بمحور y إلى أسفل. gaitReference يرجع ارتفاعاً موجباً إلى أعلى.
- RicksClips: كود أشكال إمساك الأدوات، قابل للاستخدام في طبقة الرسم؛ ليس حل مصافحة ولا نموذج تصادم. لم يُدمج مدقق page_check المعتمد على بيئة عرض أخرى.

تشغيل من جذر المصدر V3.57 بعد نسخ هذا المجلد (لا تثبيت npm ولا شبكات):
```
node production-reuse-candidate/test-reuse.mjs
node production-reuse-candidate/test-retarget.mjs
node production-reuse-candidate/export-interactions.mjs handshake handshake dist-reuse-test
```
استخدم مجلد إخراج جديد. يصدر الاختبار بيانات هندسية فقط. مسار الاختبار يستخدم native-bridge V3.53 الموروث، وليس مراحل تحسين V3.58–60 غير الموجودة في أرشيف المصدر المتاح. مصافحة هذا المسار تفشل في تدقيق التلامس الأصلي. لا تخفيف لبوابات الجودة. لا يدعي هذا الدمج حل التلامس أو تحسين المظهر.

## Attribution
- CharAI (https://github.com/riponcm/CharAI), Apache-2.0. Source rig.js and actions/handshake.js copied under original license; extensions changed to .cjs for compatibility.
- Animation Skill (https://github.com/4mJ0k3r/animation-skill), MIT; easing.js copied as .mjs.
- Stick Motion contributors (https://github.com/cafermutluozkan/stick-motion), MIT; extracted functions, original constants and added module exports.
- RicksClips Animation Skill (https://github.com/NurMohammadDuari/ricksclips-animation-skill), CC BY 4.0; grips.mjs copied unchanged. License retained. Attribution required for shared adapted materials. No bundled reference repositories copied.
