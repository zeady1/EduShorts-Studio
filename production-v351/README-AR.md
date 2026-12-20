# V3.51 — Arm proportions candidate

إصلاح إطالة الذراعين في مشاهد التفاعل. وضع proportionalArms يحافظ على حدود طول العضد والساعد حسب الرسم الأصلي، مع اتباع اتجاه الهيكل الأصلي، ويمنع شد الرسم إلى رسغ بعيد. القياس في مستوى الكاميرا وليس قياس تصادم حجمي. لا تعديلات على المحركات السابقة. لا اعتماد للمصافحة أو الجلوس أو الدرج؛ المصافحة لا تحقق التلامس بعد. البحث الافتراضي bounded للتشخيص.

من جذر المشروع:
```powershell
node .\production-v351\test-support.mjs
node .\production-v351\export-interactions.mjs sit standard .\dist-v351\sit
node .\production-v351\export-interactions.mjs stairs up .\dist-v351\up
node .\production-v351\export-interactions.mjs stairs down .\dist-v351\down
node .\production-v351\export-interactions.mjs handshake handshake .\dist-v351\shake
python .\production-v351\render.py .\dist-v351\sit\cartoon .\dist-v351\sit-cartoon.mp4
```
استخدم مجلدات إخراج جديدة. نفس اعتماديات V3.50. ملفات الإصدارات السابقة محفوظة.
