# تقرير دمج Rigby2D Adapter — EduShorts V3.36

## ملخص
تم استلام وفحص `EduShorts-RigbyAdapterSource.zip` والعمل على نسخة تطوير معزولة من مصدر V3.35. أضيفت طبقة Adapter تجريبية تحت `production-v336/` دون تعديل أي ملف أصلي.

**الحالة:** `PASS_WITH_LIMITATIONS`  
**الهدف:** اختبار عرض Rigby2D داخل Three.js الحالي عبر WebGL context واحد، مع إبقاء محركات EduShorts الأصلية مصدر الحركة والفيزياء.

## 1. فحص المصدر
- ملفات فعلية في الأرشيف: 739.
- مدخل مجلد فارغ إضافي: `.agents/skills`.
- لا توجد مسارات `../` أو مسارات مطلقة داخل ZIP.
- لا توجد Symlinks.
- النسخة الأساسية حسب `.agents/qa-project-context.md`: `3.35-character-body-candidate`.
- Three.js r187 وRapier 0.21.0 حسب سياق المشروع.
- مسار العرض الحالي: CPU renderer وFFmpeg.
- تم إنشاء manifest SHA-256 لجميع الملفات الأصلية.

## 2. النسخة الآمنة
- العمل داخل نسخة منفصلة في بيئة التطوير.
- لم يتم تعديل المصدر الأصلي المرفق.
- فحص سلامة SHA-256: 739/739 ملفًا أصليًا مطابق.
- لا يوجد تغيير على package manifest أو lockfile أو ملفات الاعتماديات الأصلية.
- حزمة POC لا تتضمن node_modules ولا أصول NILA؛ سكربت التشغيل يعيد استخدام حزم POC الموجودة مسبقًا على جهاز Windows وينسخ ملفات NILA إلى مجلد معاينة مؤقت فقط.

## 3. ما أضيف في V3.36
1. `production-v336/rigby-three-adapter.mjs`
   - تحويل Pixi mesh buffers الناتجة من Rigby إلى `THREE.BufferGeometry`.
   - إنشاء `THREE.Texture` من موارد صور Atlas.
   - دعم alpha/depth test/depth write حتى تتفاعل طبقة الشخصية مع عمق البيئة.
   - دعم light/dark tint shader.
   - تحديث buffers دون إنشاء Pixi WebGL renderer.
2. `applyNativePoseBridge`
   - قراءة مواقع عظام GLB وتحويلها إلى world transforms ثنائية الأبعاد داخل Rigby.
   - لا يكتب إلى عظام GLB أو Rapier.
   - يستخدم `pose.setWorlds()` و`RigbySkeleton._draw()` الداخليين في Rigby 0.6.2 فقط؛ يفشل بأمان إذا تغير العقد.
3. `estimateRigbyUnitsPerMeter`
   - حساب مقياس Rigby بالنسبة إلى حدود GLB.
4. صفحة POC أحادية السياق تحت `production-v336/runtime/`.
5. سكربت تشغيل Windows يعيد استخدام Vite وPixiJS وRigby المثبتة في POC المنفصل.
6. دليل استيراد SVG وخريطة عظام مبدئية.
7. اختبار عقد Adapter وملف QA.

## 4. ما لم يتغير
- Camera Engine V2: unchanged.
- Three.js r187: unchanged.
- Rapier: unchanged.
- hidden GLB skeleton and animation: unchanged.
- motion/fall/recovery/walk/sit/environment engines: unchanged.
- CPU renderer / FFmpeg pipeline: unchanged.
- Audio/voice/SFX: deferred.
- No paid services and no production dependency upgrades.

## 5. الاختبارات
- Regression V3.35: 9/9 PASS.
- Rigby → Three adapter contract test: 24 assertions PASS.
- Original source integrity: 739/739 PASS.
- Static check: no Pixi.Application / Pixi renderer created by adapter.
- JS syntax checks: PASS.

### نطاق اختبار Adapter
- Pixi mesh → Three geometry position/UV/index.
- alpha/depthTest/depthWrite.
- dark tint vertex attribute and shader material.
- action mapping.
- native GLB joint → Rigby pose override contract.
- units-per-meter scaling.
- disposal.

**حدود مهمة:** اختبار العقد استخدم Rigby/Pixi mesh objects وهمية في بيئة Linux؛ لم يتم تشغيل runtime الحقيقي في هذه البيئة. اختبار المتصفح على Windows لم يُنفذ بعد. تقرير QA يميز ذلك صراحة.

## 6. طريقة اختبار المتصفح على Windows
1. فك الحزمة الكاملة في مجلد جديد بجانب المشروع الحالي، مثل:
   `D:\ChatGPT\ThreeJS\EduShorts-v3.36-rigby-adapter`
2. لا تستبدل المجلد المستقر.
3. تأكد أن POC السابق ما زال في:
   `D:\ChatGPT\ThreeJS\_Rigby2D-POC-v0.1\EduShorts-Rigby2D-POC-v0.1`
4. من جذر النسخة الجديدة نفّذ:
   `powershell -ExecutionPolicy Bypass -File .\production-v336\scripts\start-v336-rigby-three.ps1`
5. ستفتح صفحة على `http://127.0.0.1:4180/`.
6. اضغط تشغيل اختبار 15 ثانية، ثم احفظ JSON ولقطة الشاشة.

المعايير المبدئية: متوسط FPS لا يقل عن 24، وP95 لا يتجاوز 50ms. يتم تسجيل frame intervals الخام دون قصّها. قياس الذاكرة الظاهر هو موارد Three renderer، وليس كامل RAM أو Windows process working set.

## 7. ما الذي لم يكتمل بعد؟
- لم يتم استيراد SVG EduShorts إلى محرر Rigby وإخراج skeleton/atlas أصلي.
- لم يتم اعتماد أسماء عظام Rigby الفعلية؛ `rigby-bone-map-template.json` قالب يحتاج مطابقة مع التصدير.
- لم يتم اختبار retarget على شخصية EduShorts النهائية.
- لم يتم اختبار السقوط والنهوض والجلوس والقبضة بصريًا على Rigby rig.
- لم يتم اعتماد occlusion من زوايا كاميرا متعددة.
- لم يتم ربط Rigby بالـCPU offline MP4 export. حاليًا Adapter يثبت مسار WebGL/Three فقط.
- لم يتم قياس الأداء على جهاز Windows النهائي بعد.

## 8. قرار الدمج
**لا يتم استبدال محرك الشخصية الحالي ولا اعتماد Rigby للإنتاج الآن.**  
V3.36 هو Adapter candidate منفصل. إذا نجح اختبار المتصفح أحادي السياق على جهاز Windows، فالخطوة التالية هي استيراد SVG الأصلي إلى Rigby، إنشاء rig/actions، ثم اختبار retarget بصريًا. بعدها فقط نقرر اعتماد المسار أو العودة إلى محرك Vector الحالي.

NILA يبقى للاختبار فقط ولا يُضمّن في الحزمة النهائية أو فيديوهات EduShorts.
