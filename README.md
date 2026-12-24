# على خطى الحبيب ٤

صفحة التسجيل في رحلة المدينة النبوية — مدارس الأندلس الأهلية.

- `index.html` صفحة التسجيل
- `admin.html` صفحة الردود (بكلمة مرور)
- `tasks/` منصة مهام المشرفين (دخول برقم سري لكل مشرف)
- `Code.gs` كود Google Apps Script لحفظ المسجلين في Google Sheet
- `feedback/` تقييم الرحلة ورسائل الطلاب للمشرفين والمدرسة (`feedback/admin.html` للإدارة، و`feedback/Code.gs` سكربت مستقل للرسائل)
- `tennis/` بطولة تنس الطاولة: `tennis/index.html` صفحة الطلاب (الجدول وزر عرض الشاشة)، `tennis/admin.html` إدخال النتائج بكلمة مرور، و`tennis/Code.gs` سكربت مستقل لحفظ النتائج (admin.html نسخة من index.html بفرق `data-mode="admin"`)
- `exams/` تجهيز لجان الاختبار: `exams/index.html` صفحة المعلم، `exams/admin.html` متابعة الإدارة بكلمة مرور (نفس الصفحة بفرق `data-mode="admin"`)، و`exams/Code.gs` سكربت مستقل لحفظ التقدم. أسماء الطلاب مشفّرة في `exams/data.txt` ومفتاحها في الرابط فقط
