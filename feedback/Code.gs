/**
 * رسائل وتقييمات رحلة «على خطى الحبيب 4» — Google Apps Script مستقل
 * (منفصل عن سكربت التسجيل والمهام، فما يأثر عليهم)
 *
 * طريقة التركيب (من الجوال):
 * 1) افتح script.new  (فعّل "موقع سطح المكتب" في المتصفح)
 * 2) امسح الموجود والصق هذا الكود كاملًا واحفظ
 * 3) Deploy ← New deployment ← Web app
 *    Execute as: Me    |    Who has access: Anyone
 * 4) انسخ رابط الـ Web app وأرسله (يتحط في feedback/index.html و feedback/admin.html)
 *
 * - الشيت ينشأ تلقائيًا في Google Drive مع أول رسالة.
 * - كلمة مرور صفحة الإدارة: أول كلمة تكتبها في admin.html (٤ أحرف فأكثر) تصير هي كلمة المرور.
 */

const SHEET_NAME = 'الرسائل';
const HEADERS = ['#', 'الوقت', 'الاسم', 'التقييم', 'الرسالة', 'معرّف'];
const MAX_LEN = 45000;          // بدون حد فعلي (هذا حد خلية قوقل شيت فقط)
const PROPS = PropertiesService.getScriptProperties();

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
  let ss = null;
  const id = PROPS.getProperty('SHEET_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) {} }
  if (!ss) { ss = SpreadsheetApp.create('رسائل رحلة على خطى الحبيب 4'); PROPS.setProperty('SHEET_ID', ss.getId()); }
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setRightToLeft(true);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#c9a54a');
    sh.setFrozenRows(1);
    ss.getSheets().forEach(s => { if (s.getName() !== SHEET_NAME && s.getLastRow() === 0) ss.deleteSheet(s); });
  }
  return sh;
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

function doGet() { return json_({ ok: true }); }

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents || '{}'); } catch (err) {}
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (d.action === 'list') return list_(d);
    if (d.action === 'delete') return del_(d);
    return add_(d);
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

function add_(d) {
  const msg = String(d.message || '').trim().replace(/\n{3,}/g, '\n\n');
  const name = String(d.name || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const rating = Math.max(0, Math.min(5, Math.round(Number(d.rating) || 0)));
  if (msg.length < 3 || msg.length > MAX_LEN) return json_({ ok: false, error: 'invalid' });
  const sh = sheet_();
  const n = sh.getLastRow();               // يشمل صف العناوين
  const uid = Utilities.getUuid().slice(0, 8);
  sh.appendRow([n, new Date(), name, rating || '', msg, uid]);
  return json_({ ok: true, id: uid });
}

function list_(d) {
  if (!checkKey_(d.key)) return json_({ ok: false, error: 'auth' });
  const sh = sheet_();
  const n = sh.getLastRow() - 1;
  const rows = n > 0 ? sh.getRange(2, 1, n, HEADERS.length).getValues() : [];
  const tz = Session.getScriptTimeZone();
  return json_({
    ok: true, sheetUrl: sh.getParent().getUrl(),
    rows: rows.map((r, i) => ({
      row: i + 2,
      time: r[1] instanceof Date ? Utilities.formatDate(r[1], tz, 'yyyy-MM-dd HH:mm') : String(r[1]),
      name: String(r[2] || ''), rating: Number(r[3]) || 0, message: String(r[4] || ''), id: String(r[5] || '')
    })).reverse()
  });
}

function del_(d) {
  if (!checkKey_(d.key)) return json_({ ok: false, error: 'auth' });
  const sh = sheet_();
  const row = Number(d.row);
  if (!(row >= 2 && row <= sh.getLastRow())) return json_({ ok: false, error: 'row' });
  if (String(sh.getRange(row, 6).getValue()) !== String(d.id)) return json_({ ok: false, error: 'changed' });
  sh.deleteRow(row);
  return json_({ ok: true });
}
