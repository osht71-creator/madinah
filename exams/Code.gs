/**
 * تجهيز لجان الاختبار — مدارس الأندلس الأهلية — Google Apps Script مستقل
 * (منفصل عن سكربتات الرحلة والتنس، فما يأثر عليها)
 *
 * طريقة التركيب (من الجوال):
 * 1) افتح script.new  (فعّل "موقع سطح المكتب" في المتصفح)
 * 2) امسح الموجود والصق هذا الكود كاملًا واحفظ
 * 3) Deploy ← New deployment ← Web app
 *    Execute as: Me    |    Who has access: Anyone
 * 4) انسخ رابط الـ Web app وأرسله (يتحط في exams/index.html و exams/admin.html)
 *
 * - كلمة مرور الإدارة: أول كلمة تكتبها في admin.html (٤ أحرف فأكثر) تصير هي كلمة المرور.
 * - السكربت يحفظ أرقام التقدم فقط، وما فيه أسماء طلاب.
 */

const PROPS = PropertiesService.getScriptProperties();
const HALLS = 23;
const TEACHER = /^(s[0-9]|c|p[0-2]|done)$/;   // اللي يقدر المعلم يحفظه
const ADMIN = /^(s[0-9]|c|p[0-2]|done|a|adm)$/;

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function halls_() {
  const all = PROPS.getProperties(), out = {};
  for (let i = 1; i <= HALLS; i++) {
    const raw = all['H_h' + i];
    if (raw) { try { out['h' + i] = JSON.parse(raw); } catch (e) {} }
  }
  return out;
}

function checkKey_(key, create) {
  key = String(key || '');
  const saved = PROPS.getProperty('ADMIN_PASSWORD');
  if (!saved) {
    if (!create || key.length < 4) return false;
    PROPS.setProperty('ADMIN_PASSWORD', key);
    return true;
  }
  return key === saved;
}

function doGet() { return json_({ ok: true, halls: halls_() }); }

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents || '{}'); } catch (err) {}
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (d.action === 'check') return checkKey_(d.key, true) ? json_({ ok: true, halls: halls_() }) : json_({ ok: false, error: 'auth' });
    if (d.action !== 'save') return json_({ ok: false, error: 'action' });

    const m = String(d.id || '').match(/^h(\d{1,2})$/);
    if (!m || +m[1] < 1 || +m[1] > HALLS) return json_({ ok: false, error: 'id' });
    const admin = !!d.key && checkKey_(d.key, false);
    if (d.key && !admin) return json_({ ok: false, error: 'auth' });

    const prop = 'H_' + d.id;
    const cur = JSON.parse(PROPS.getProperty(prop) || '{}');
    if (!admin && cur.done) return json_({ ok: false, error: 'locked', halls: halls_() });

    const patch = d.patch || {}, allow = admin ? ADMIN : TEACHER;
    for (const k in patch) {
      const v = patch[k];
      if (!allow.test(k) || !(typeof v === 'boolean' || (typeof v === 'number' && isFinite(v) && v >= 0))) return json_({ ok: false, error: 'data' });
      cur[k] = v;
    }
    PROPS.setProperty(prop, JSON.stringify(cur));
    return json_({ ok: true, halls: halls_() });
  } finally {
    lock.releaseLock();
  }
}
