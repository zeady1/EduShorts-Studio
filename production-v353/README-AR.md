# V3.53 — Handshake Stance & Grip Layering (مرشح مراجعة)

تطوير معزول فوق V3.52. لا تغيير في محرك Camera Engine V2، الفيزياء، GLB، الأصول الفنية أو ملفات الإصدارات السابقة. لا خدمات مدفوعة، ولا صوت. التشغيل هنا Linux/CPU؛ لم يُختبر Windows المستخدم.

## التغييرات
- فصل علامتي قبضة العرض بمجموع 4 مم في اتجاه عمق الكاميرا في حالة التلامس، مع بقاء طول الساعد والعضد ثابتين وحل IK الأصلي للعرض. هذا ترتيب طبقات للرسم لمنع تعارض العمق، لا إثبات تلامس فعلي.
- تصحيح الوقفة الثابتة للمصافحة فقط: تقليل إزاحة القدم الأفقية نحو الحوض بنسبة 50%، مع ثني ركبة مستهدف 12 درجة. كل ساق لها طول معاير ثابت خاص بها داخل المشهد، وليس طولاً تشريحياً موحداً صالحاً لكل الحركات. إعادة ربط مفاصل الفخذ والساق والكاحل في عالم العرض، والحفاظ على شكل الحذاء ومنسوب النعل. رفض المشاهد ذات الوضعية المتحركة.
- فحص طبقات اليدين بأشعة من الكاميرا وعينات ألفا، مع احتفاظ تقارير المحرك الأصلي بالفشل.
- أُعيدت اختبارات الكرسي ونزول الدرج من V3.52؛ لا تُعد هذه إصلاحات جديدة للفيزياء. طول الساق أثناء الدرج وتلامس الكرسي/القبضة مع الهيكل الأصلي ما زالا غير معتمدين.

## إعادة الإنتاج من جذر المشروع
```powershell
node .\production-v353\test-support.mjs
node .\production-v353\test-retarget.mjs
node .\production-v353\export-interactions.mjs handshake handshake .\dist-v353\raw
python .\production-v353\neutral-stance.py .\dist-v353\raw\cartoon .\dist-v353\final\cartoon
python .\production-v353\neutral-stance.py .\dist-v353\raw\advanced-stickman .\dist-v353\final\advanced-stickman
python .\production-v353\audit-grip-layers.py .\dist-v353\final\cartoon
python .\production-v353\audit-grip-layers.py .\dist-v353\final\advanced-stickman
python .\production-v352\audit-support.py .\dist-v353\final\cartoon
python .\production-v352\audit-support.py .\dist-v353\final\advanced-stickman
python .\production-v352\render.py .\dist-v353\final\cartoon .\dist-v353\cartoon.mp4
python .\production-v352\render.py .\dist-v353\final\advanced-stickman .\dist-v353\stickman.mp4
```

استخدم مجلدات إخراج جديدة. الفحص bounded؛ ليس اعتماد الإنتاج. لا تُستبدل النسخة المعتمدة حتى تصحيح التلامس الأصلي ومراجعة المقاطع. تقرير `qa/summary.json` يفرق بين العرض والتلامس الأصلي. ملفات generated.mjs مؤقتة وتُنشأ بواسطة محول V3.53.
