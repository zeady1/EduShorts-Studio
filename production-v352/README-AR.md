# V3.52 — Proportion-preserving contact candidate

تطوير منفصل فوق V3.51. لا تعديل للملفات السابقة أو Camera Engine V2 أو محرك الفيزياء. المعاينات تشخيصية صامتة 360×640، 12 إطار/ثانية.
- المصافحة: تقريب ثابت لطبقة العرض للشخصيتين، حل هندسي ثلاثي الأبعاد بطول عضد وساعد ثابتين، تطابق علامة اليدين أثناء المصافحة. لا يمثل تشابك الأصابع أو توافق الجسم الفيزيائي. الاختبار الأصلي bounded ما زال فاشلاً.
- الجلوس: اختيار مقاس وموضع كرسي ثابت واحد لكل شخصية في طبقة العرض؛ فحص نقاط ألفا على كل إطار. لا يتم تحريك الكرسي كل إطار، ولا تغيير كرسي المحرك الأصلي.
- الدرج: إزاحة ثابتة للحذاء في حالة نزول Stickman مع تحريك نهاية الساق السفلية؛ فحص الاصطدام ومساحة دعم النعل. ليس ضماناً لطول الساق أو استقرار ديناميكي.

من جذر المشروع، مع مجلدات إخراج جديدة:
```powershell
node .\production-v352\test-support.mjs
node .\production-v352\test-retarget.mjs
node .\production-v352\export-interactions.mjs handshake handshake .\dist-v352\shake
node .\production-v352\export-interactions.mjs sit standard .\dist-v352\sit
node .\production-v352\export-interactions.mjs stairs down .\dist-v352\down
python .\production-v352\fit-chair.py .\dist-v352\sit\cartoon .\dist-v352\sitfit\cartoon
python .\production-v352\fit-chair.py .\dist-v352\sit\advanced-stickman .\dist-v352\sitfit\advanced-stickman
python .\production-v352\fit-stair-shoe.py .\dist-v352\down\advanced-stickman .\dist-v352\downfit\advanced-stickman
python .\production-v352\audit-support.py .\dist-v352\sitfit\cartoon
python .\production-v352\render.py .\dist-v352\shake\cartoon .\dist-v352\shake-cartoon.mp4
```
لا اعتماد نهائي. تقرير contact-report.json في المخرجات المصححة للكرسي والحذاء هو تشخيص ما قبل التصحيح؛ تقارير chair-fit-report.json / shoe-fit-report.json / support-report.json هي نتائج العرض اللاحقة. كذلك حقول المصافحة الأصلية قبل تقريب طبقة العرض؛ حقل retarget هو الفحص الجديد. لا يُنقل هذا التعديل إلى محرك الإنتاج قبل اعتماد التفاعل بصرياً وفيزيائياً. لا تكاليف أو اعتماديات إضافية.
