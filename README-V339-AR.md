# EduShorts V3.39 — نسخة تكامل تجريبية وليست إصدار إنتاج نهائي

القاعدة: شخصيات 2D داخل عالم 3D. تم الحفاظ على المصدر الأصلي (756 ملفاً، تغيير واحد في واجهة اختبار Rigby التجريبية بتطبيق التصحيح V3.36.4 السابق). لا خدمات مدفوعة جديدة. المشروع لا يحتوي على شخصية NILA المخصصة للتقييم.

- V3.37: ثلاثة أنماط مرئية، مرتبطة بعظام GLB الأصلية دون إعادة بناء الفيزياء؛ Cartoon وClassic Stickman وAdvanced Stickman. اختبارات المشي والنهوض السابقة ناجحة، لكن ربط Rigby الأصلي وتفاعل الأثاث الفعلي لم يعتمدا.
- V3.38: مخطط 12 لقطة من 5 ثوانٍ، موضوع 24 ساعة دون نوم، أربع بيئات، أشكال توضيحية ثلاثية الأبعاد، تحريك GLB، وعناوين عربية وكابشن مسودة. رندر حقيقي CPU بدقة 360x640، 15 FPS، 900 إطار. هذا نموذج من خطة منظمة وليس توليد أي نص حر تلقائياً.
- V3.39: مسار دمج WAV/صوت مسجل مع توقيت كلمات موثوق وSFX محلي. اختُبر على إشارة اصطناعية، وأضيفت معاينة بصوت مؤثرات فقط. لم يولد تعليق سعودي حقيقي؛ لم يمكن تأكيد فئة الفوترة المجانية لمفتاح Google API. لا تستخدم المعاينة ذات الكابشن التجريبي لإعادة حرق الكابشن المتزامن، بل أنشئ `clean.mp4` أولاً.

## التشغيل على Windows
فك المشروع في مجلد مستقل. لتشغيل الاختبارات:
`powershell -NoProfile -ExecutionPolicy Bypass -File .\start-v339.ps1`

للتصيير الحقيقي (Node + Python مع numpy وnumba وPillow/RAQM + FFmpeg وFFprobe، الموجودات السابقة):
`powershell -NoProfile -ExecutionPolicy Bypass -File .\start-v339.ps1 -Render -Style advanced-stickman`

لإنتاج مسار نظيف للتعليق الصوتي:
`powershell -NoProfile -ExecutionPolicy Bypass -File .\start-v339.ps1 -Render -Clean -Style cartoon`
ثم استخدم ملف `dist-v338-cartoon\clean.mp4` مع ملف WAV والتوقيتات المقاسة، مثال:
`python .\production-v339\mix.py .\dist-v338-cartoon\clean.mp4 narration.wav words.json final.mp4 --sfx sfx.wav`

صيغة `words.json`: `{ "timingStatus": "verified", "words": [{ "word": "مثال", "start": 0.1, "end": 0.6 }] }`. يجب أن تأتي التوقيتات من الصوت الفعلي، لا من تقدير النص. يمكن تحديد مسار الخط المحلي `-Font` عند التصيير. لا يضمن البرنامج دقة النطق أو التوقيت من تلقاء نفسه.

النتائج: `production-v339/evidence/final-qa.json`. الملفات الجديدة تحت production-v337 وproduction-v338 وproduction-v339. العوائق: اعتماد حجب Rigby V3.36.4 على Windows، ربط Rigby الأصلي، تفاعل الجلوس/الإمساك والحمل، معالجة أرضية الدافع، اعتماد الشكل النهائي، الصوت الحقيقي، وأداء الجهاز.
