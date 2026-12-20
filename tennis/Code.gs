/**
 * نتائج بطولة تنس الطاولة — مدارس الأندلس الأهلية — Google Apps Script مستقل
 * (منفصل عن سكربتات الرحلة، فما يأثر عليها)
 *
 * طريقة التركيب (من الجوال):
 * 1) افتح script.new  (فعّل "موقع سطح المكتب" في المتصفح)
 * 2) امسح الموجود والصق هذا الكود كاملًا واحفظ
 * 3) Deploy ← New deployment ← Web app
 *    Execute as: Me    |    Who has access: Anyone
 * 4) انسخ رابط الـ Web app وأرسله (يتحط في tennis/index.html و tennis/admin.html)
 *
 * - كلمة مرور صفحة الإدارة: أول كلمة تكتبها في admin.html (٤ أحرف فأكثر) تصير هي كلمة المرور.
 * - النتائج تنحفظ في خصائص السكربت، وتبدأ بنتائج الدور التمهيدي اللي انلعبت قبل.
 */

const PROPS = PropertiesService.getScriptProperties();
const IDS = ['p1','p2','p3','p4','p5','p6','p7','p8','r1','r2','r3','r4','r5','r6','r7','r8','q1','q2','q3','q4','s1','s2','f'];

// النتائج اللي انلعبت قبل ربط السكربت (w: a = الأول فاز، b = الثاني فاز، s: أشواط الفائز-الخاسر)
const SEED = {
  p1: { w: 'a', s: '2-1' }, p2: { w: 'a', s: '2-1' }, p3: { w: 'a', s: '2-0' }, p4: { w: 'b', s: '2-0' },
  p5: { w: 'b', s: '2-0' }, p6: { w: 'b', s: '2-0' }, p8: { w: 'b', s: '2-0' }
};

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function results_() {
  const raw = PROPS.getProperty('RESULTS');
  if (!raw) { PROPS.setProperty('RESULTS', JSON.stringify(SEED)); return JSON.parse(JSON.stringify(SEED)); }
  try { return JSON.parse(raw) || {}; } catch (e) { return {}; }
}

function checkKey_(key) {
  key = String(key || '');
  const saved = PROPS.getProperty('ADMIN_PASSWORD');
  if (!saved) {
    if (key.length < 4) return false;
    PROPS.setProperty('ADMIN_PASSWORD', key);
    return true;
  }
  return key === saved;
}

function doGet() {
  return json_({ ok: true, results: results_() });
}

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents || '{}'); } catch (err) {}
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (!checkKey_(d.key)) return json_({ ok: false, error: 'auth' });
    const res = results_();
    if (d.action === 'check') return json_({ ok: true, results: res });

    const id = String(d.id || '');
    if (IDS.indexOf(id) < 0) return json_({ ok: false, error: 'id' });

    if (d.action === 'save') {
      const w = d.w === 'b' ? 'b' : d.w === 'a' ? 'a' : '';
      const s = String(d.s || '');
      const m = s.match(/^(\d{1,2})-(\d{1,2})$/);
      if (!w || !m || +m[1] <= +m[2]) return json_({ ok: false, error: 'data' });
      res[id] = { w: w, s: s };
    } else if (d.action === 'clear') {
      delete res[id];
    } else {
      return json_({ ok: false, error: 'action' });
    }
    PROPS.setProperty('RESULTS', JSON.stringify(res));
    return json_({ ok: true, results: res });
  } finally {
    lock.releaseLock();
  }
}
