(function () {
  const arToEn = {
    'لوحة التحكم':'Dashboard','المرضى':'Patients','تحليل جديد':'New Analysis','الجلسات':'Sessions','التقارير':'Reports',
    'نموذج الذكاء الاصطناعي جاهز':'AI model ready','تحليل تماثل الوجه':'Facial Symmetry Analysis',
    'دخول الطبيب':'Doctor Login','سجّل دخولك بحساب العيادة للوصول لملفات المرضى.':'Sign in with your clinic account to access patient records.',
    'البريد الإلكتروني':'Email','كلمة المرور':'Password','إظهار كلمة المرور':'Show Password','إخفاء كلمة المرور':'Hide Password',
    'تسجيل الدخول':'Sign In','جاري التحقق...':'Checking...','تسجيل الخروج':'Sign out','إنشاء الحسابات الجديدة مغلق لحماية خصوصية بيانات المرضى.':'New account creation is closed to protect patient privacy.',
    'نظام خاص لتحليل تماثل الوجه':'Private facial symmetry analysis system','نظام مغلق — الوصول مقتصر على حساب الطبيب المعتمد فقط.':'Closed system — access is limited to the authorized doctor account.',
    'الحواجب':'Eyebrows','العينين':'Eyes','الفم':'Mouth','الحواجب':'Eyebrows','عيادة الأعصاب':'Neurology Clinic','د. أحمد سمير':'Dr. Ahmed Samir',
    'إجمالي المرضى':'Total Patients','إجمالي الجلسات':'Total Sessions','تحليلات آخر 7 أيام':'Analyses in the Last 7 Days','متوسط عدم التماثل':'Average Asymmetry',
    'آخر الجلسات':'Latest Sessions','عرض الكل':'View All','النشاط الأخير':'Recent Activity','المريض':'Patient','التاريخ':'Date','عدم التماثل':'Asymmetry','النتيجة':'Result',
    'إدارة ملفات المرضى والانتقال السريع لبدء جلسة قياس.':'Manage patient records and quickly start a measurement session.',
    '+ إضافة مريض':'+ Add Patient','كل الحالات':'All States','جديد':'New','متابعة':'Follow-up','رقم الملف':'Record ID','اسم المريض':'Patient Name','العمر':'Age','آخر زيارة':'Last Visit','الحالة':'Status',
    'قياس فوري مستقر لتماثل مناطق الوجه مع تصنيف House–Brackmann.':'Stable facial-region symmetry measurement with House–Brackmann classification.',
    'رجوع':'Back','اختر مصدر الإدخال':'Choose Input Source','الكاميرا أو صورة':'Camera or Image','تشغيل الكاميرا':'Start Camera','تثبيت القراءة':'Capture','إيقاف':'Stop',
    'بيانات الجلسة':'Session Details','مصدر الإدخال':'Input Source','الكاميرا':'Camera','صورة':'Image','اختيار الملف':'Choose File','تحليل الملف':'Analyze File','جاهز لبدء القياس.':'Ready to start measurement.',
    'القياسات':'Measurements','شغّل الكاميرا أو ارفع صورة، والنتيجة المستقرة هتظهر هنا.':'Start the camera or upload an image; the stable result will appear here.',
    'طبيعي (Normal)':'Normal','بسيط (Mild)':'Mild','شديد (Severe)':'Severe','حفظ وتحويل للتقرير':'Save and Open Report',
    'سجل كامل بكل القياسات المحفوظة مرتبًا من الأحدث.':'A complete record of all saved measurements, newest first.',
    'كل الفترات':'All Periods','آخر 7 أيام':'Last 7 Days','آخر 30 يومًا':'Last 30 Days','رقم الجلسة':'Session ID',
    'مقارنة مناطق الوجه وسجل متابعة المريض بمرور الوقت.':'Compare facial regions and review patient follow-up history.',
    'تصدير / طباعة':'Export / Print','عدم التماثل (آخر جلسة)':'Asymmetry (Latest Session)','اختر مريضًا لعرض تقريره.':'Select a patient to view their report.',
    'نتيجة مساعدة لفحص الطبيب وليست تشخيصًا نهائيًا.':'A decision-support result for physician review, not a final diagnosis.',
    'مقارنة مناطق الوجه':'Facial Region Comparison','العينين — الحواجب — الفم — الأنف والخدين — إطار الوش':'Eyes — Eyebrows — Mouth — Nose/Cheeks — Face Outline',
    'ملخص المتابعة':'Follow-up Summary','التغير':'Change','بيانات المريض':'Patient Details','الاسم الكامل':'Full Name','اسم المريض':'Patient Name','العمر بالسنوات':'Age in Years','رقم الهاتف':'Phone Number','حفظ المريض':'Save Patient','إغلاق':'Close',
    'البريد الإلكتروني أو كلمة المرور غير صحيحة.':'Email or password is incorrect.',
    'محاولات دخول كثيرة خاطئة. استنى 5 دقايق.':'Too many failed login attempts. Please wait 5 minutes.',
    'السيرفر الخلفي مش شغال على بورت 8001. شغّل start.bat الأول.':'The backend server is not running on port 8001. Run start.bat first.',
    'اكتب بريد إلكتروني صحيح.':'Enter a valid email address.','اكتب كلمة المرور.':'Enter a password.',
    'متصفحك لا يدعم تشغيل الكاميرا':'Your browser does not support camera access','تعذر تشغيل الكاميرا':'Could not start the camera',
    'تم الحذف بنجاح.':'Deleted successfully.','تم الحفظ بنجاح.':'Saved successfully.',
    'الاسم لازم يكون على الأقل حرفين.':'Name must contain at least two characters.',
    'سيتم حذف هذا المريض وكل بياناته؟':'Delete this patient and all their data?',
    'نظام خاص لتحليل تماثل الوجه':'Private facial symmetry analysis system',
    'العرض التقديمي':'Presentation','المنصة الطبية':'Medical Platform','التسجيل مغلق. هذا النظام مخصص لطبيب واحد فقط.':'Registration is closed. This system is for one doctor only.',
    'العودة لتسجيل الدخول':'Back to Login',
    'Graduation Project · AI / Computer Vision':'Graduation Project · AI / Computer Vision',
    'منصة ذكاء اصطناعي لدعم قياس تماثل الوجه باستخدام landmarks ووسائط تحليل سريرية مساعدة.':'An AI platform supporting facial symmetry measurement using landmarks and assistive clinical analysis.',
    'التحدي':'Challenge','من الفكرة إلى النظام':'From Idea to System','معالجة القياس':'Measurement Pipeline','هندسة المشروع':'Project Architecture','رؤوس التصنيف':'Classification Models',
    'الداتا والتدريب':'Data and Training','تقييم قابل للمناقشة':'Evaluation','تجربة المستخدم':'User Experience','حدود الاستخدام':'Usage Limits','رحلة العرض':'Presentation Flow','الخطوات القادمة':'Next Steps',
    'هدفنا':'Our Goal','الكاميرا أو الصورة':'Camera / Image','الحواجب':'Eyebrows','العينين':'Eyes','الفم':'Mouth','الأنف والخدين':'Nose and Cheeks','إطار الوش':'Face Outline',
    'تقديم قياس سريع ومتكرر قابل للتتبع، مع توضيح حدود الخوارزمية وعدم تقديمه كتشخيص مستقل.':'Provide quick, repeatable, traceable measurement while explaining algorithm limits and not presenting it as an independent diagnosis.',
    'كشف الوجه والمعالم داخل المتصفح باستخدام MediaPipe.':'Detect the face and landmarks in the browser using MediaPipe.',
    'استخراج ميزات العين والحاجب والفم والأنف والإطار.':'Extract features for the eyes, eyebrows, mouth, nose and face outline.',
    'تثبيت واتساق النتائج، ثم عرض مؤشر وعدم تماثل ومقارنة مناطق.':'Stabilize results, then display an asymmetry indicator and regional comparison.',
    'لا تستخدم أسرار حقيقية داخل الكود أو Git.':'Do not use real secrets in code or Git.',
    'لا ترفع قاعدة البيانات أو بيانات المرضى الحقيقية.':'Do not upload databases or real patient data.',
    'يجب مراجعة الحوكمة والاتفاقيات قبل أي اختبار إنتاجي.':'Review governance and agreements before production testing.',
    'السابق':'Previous','التالي':'Next','Previous':'Previous','Next':'Next',
    'ملخص سريع لمرضاك وجلسات قياس تماثل الوجه.':'A quick overview of your patients and facial symmetry sessions.',
    'إدارة ملفات المرضى وبيانات التواصل والمتابعة.':'Manage patient records, contact data and follow-up.',
    'تحليل مباشر بالكاميرا أو من صورة ثابتة.':'Analyze live from the camera or from a still image.',
    'سجل كامل بكل القياسات المحفوظة.':'A complete record of every saved measurement.',
    'مقارنة مناطق الوجه وسجل متابعة المريض.':'Compare facial regions and patient follow-up history.'
  };
  const enToAr = Object.fromEntries(Object.entries(arToEn).map(([ar,en]) => [en,ar]));

  let lang = localStorage.getItem('ns-lang') || 'ar';
  const translate = text => lang === 'ar' ? (enToAr[text] || text) : (arToEn[text] || text);

  function isTranslatableNode(node) {
    let parent = node.parentElement;
    return parent && !parent.closest('script,style,noscript');
  }
  function walk(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!isTranslatableNode(node)) continue;
      const value = node.textContent;
      const trimmed = value.trim();
      if (!trimmed) continue;
      const translated = translate(trimmed);
      if (translated !== trimmed) node.textContent = value.replace(trimmed, translated);
    }
  }
  function apply() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.body?.classList.toggle('is-en', lang === 'en');
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      const ar = el.dataset.ar;
      const en = el.dataset.en;
      if (ar && en) el.textContent = lang === 'ar' ? ar : en;
    });
    walk(document.body || document.documentElement);
    document.querySelectorAll('[placeholder]').forEach(el => {
      el.placeholder = translate(el.placeholder.trim()) || el.placeholder;
    });
    document.querySelectorAll('[aria-label]').forEach(el => {
      const value = el.getAttribute('aria-label');
      if (value) el.setAttribute('aria-label', translate(value.trim()) || value);
    });
    document.querySelectorAll('#langToggle').forEach(el => {
      el.textContent = lang === 'ar' ? 'English 🇬🇧' : 'العربية 🇪🇬';
      el.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    });
  }

  let suppressObserver = false;
  const observer = new MutationObserver(() => {
    if (suppressObserver) return;
    suppressObserver = true;
    requestAnimationFrame(() => { apply(); suppressObserver = false; });
  });
  observer.observe(document.documentElement, {subtree:true,childList:true,characterData:true});

  window.NeuroSymmetryI18n = {
    apply, translate, t: translate,
    set(value) {
      if (!['ar','en'].includes(value)) return;
      lang = value;
      localStorage.setItem('ns-lang', lang);
      apply();
    },
    toggle() {
      lang = lang === 'ar' ? 'en' : 'ar';
      localStorage.setItem('ns-lang', lang);
      apply();
    },
    get lang() { return lang; }
  };

  if (document.body) apply();
  else document.addEventListener('DOMContentLoaded', apply, {once:true});
})();
