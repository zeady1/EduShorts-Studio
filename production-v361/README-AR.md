# EduShorts V3.61 – Reuse regression candidate
نسخة مستقلة من V3.57 + طبقة إعادة الاستخدام السابقة. لا تحتوي مصدر V3.60، ولا تُعتمد للإنتاج.

تم توصيل CharAI IK في مسار مصافحة V3.53 الموروث، وتوصيل حساب Stick Motion solveLegIK/chain2 (نقل إلى Python مع ترخيص MIT المحفوظ) داخل محول الأطراف ثابتة الطول في المشاهد العشرة. الحل الجديد مكافئ هندسياً للسابق ضمن 1e-8 m، ولا يدعي تحسين الحركة بصرياً. اختبار التلامس الأصلي لم يُخفف. مكونات CharAI للأصابع وAnimation Skill للانتقال وRicksClips للأدوات موجودة كمراجع، وليست موصولة بالفيزياء الفعلية أو بالإخراج النهائي. لا تغيير في محرك الكاميرا أو محركات الفيزياء الأصلية. لا تثبيت تبعيات أو خدمات مدفوعة.

تشغيل من جذر المشروع بعد توفر Node, Python, NumPy والتبعيات المحلية المعتادة:
```
node production-reuse-candidate/test-reuse.mjs
node production-reuse-candidate/test-retarget.mjs
python production-v361/run_audit.py dist-v361-audit
```
يمكن تحديد مشهد منفرد بعد اسم مجلد الإخراج: handshake-handshake, sit-standard, sit-low, stairs-up, stairs-down. يجب أن يكون مجلد الإخراج جديداً. لا تصيير فيديو في هذا المسار. تقرير QA المجمع المرفق من تشغيل فعلي مستقل للمشاهد العشرة. الفشل المتبقي 37 إطاراً في المصافحة نفسها لكل نمط؛ لا اعتماد للتلامس الديناميكي أو فحص بصري أو اختبار Windows.

المرجع: production-reuse-candidate/README-AR.md وتراخيص vendor. الإصدار يحفظ جميع محتويات ZIP الأصلي دون تعديل.
