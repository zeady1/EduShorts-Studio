# EduShorts V3.36 — Rigby2D single-Three-renderer POC

## الفكرة
هذا الاختبار يستعمل Rigby2D 0.6.2 + PixiJS 8.22 كطبقة تقييم وتحريك هندسي فقط. لا يتم إنشاء `PIXI.Application` ولا Pixi WebGL renderer. نقرأ mesh buffers التي ينتجها RigbySkeleton ونحوّلها إلى `THREE.BufferGeometry`، ثم يرسمها Three.js r187 الحالي بسياق WebGL واحد.

## التشغيل على Windows
1. يجب أن تكون حزمة POC السابقة موجودة في:
   `D:\ChatGPT\ThreeJS\_Rigby2D-POC-v0.1\EduShorts-Rigby2D-POC-v0.1`
   وأن تحتوي `node_modules` و`public\rigby-demo`.
2. فك حزمة EduShorts V3.36 بجانب مجلد المشروع الحالي، أو انسخ `production-v336` إلى المشروع نفسه.
3. من مجلد المشروع شغّل:
   `powershell -ExecutionPolicy Bypass -File .\production-v336\scripts\start-v336-rigby-three.ps1`
4. ستفتح صفحة على المنفذ 4180. شغّل اختبار 15 ثانية واحفظ تقرير JSON ولقطة الشاشة.

## حدود الإثبات
- عينة NILA للاختبار التقني فقط ولا يجوز شحنها أو استخدامها في فيديوهات EduShorts.
- اختبار المتصفح يثبت مسار الرسم أحادي السياق، ولا يثبت بعد تصدير MP4 النهائي.
- يوجد native pose bridge تجريبي يقرأ عظام GLB ويكتب world transforms إلى Rigby عبر hooks داخلية في الإصدار 0.6.2 (`pose.setWorlds` و`_draw`). لذلك النسخة مثبتة على 0.6.2 وتفشل بأمان إذا تغيرت هذه الواجهات.
- يجب إنشاء/تصدير Rigby rig أصلي من SVG EduShorts قبل اعتماد retarget بصري نهائي.
- Camera Engine V2 وRapier وGLB skeleton والـCPU renderer لا تُعدّل.
