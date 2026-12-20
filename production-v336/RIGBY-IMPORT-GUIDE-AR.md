# دليل استيراد شخصية EduShorts إلى Rigby2D

1. افتح محرر Rigby2D الرسمي.
2. اختر File → Import → SVG، وحدد `assets/edushort-character-layered.svg`.
3. تأكد من ظهور المجموعات المسماة: `pelvis`, `torso`, `neck`, `head`, `upperarm_l/r`, `forearm_l/r`, `hand_l/r`, `thigh_l/r`, `shin_l/r`, `foot_l/r`, `hair_back`, `hair_front`, `eye_l/r`, `brow_l/r`, `mouth`.
4. شغّل AutoRig artwork وراجع مفاصل الكتف والمرفق والورك والركبة والكاحل. لا تجعل تفاصيل الوجه عظامًا؛ اجعلها attachments أو slots منفصلة.
5. أنشئ على الأقل الحركات: `idle`, `walk`, `fall`, `recover`, `sit`, `reach`, `hold`. يمكن لاحقًا دمج التعبيرات كمسارات مستقلة.
6. اختبر تشوه الـmesh عند الكتفين والخصر والورك والركبتين. أصلح أوزان الـmesh يدويًا إذا حدث تمزق أو تمدد غير طبيعي.
7. من File → Export، صدّر JSON أو SKEL مع `.atlas` وصور صفحات الأطلس PNG.
8. احتفظ بأسماء العظام، ثم حدّث `rigby-bone-map-template.json` لتطابق أسماء العظام الفعلية. لا تفترض أن AutoRig أنشأ الأسماء نفسها.
9. ارفع ملفات التصدير الخاصة بشخصية EduShorts هنا؛ لا ترفع NILA.

**ملاحظة:** لا نحتاج لتغيير المحركات الموجودة في EduShorts. GLB skeleton الحالي يظل مصدر الحركة/الفيزياء، وRigby طبقة العرض ثنائية الأبعاد. لا تعتمد الدمج حتى تنجح اختبارات التوافق البصري.
