/**
 * تسجيل رحلة «على خطى الحبيب 4» — Google Apps Script
 * يحفظ المسجلين في Google Sheet، ويرجّع العدد لصفحة التسجيل،
 * ويعرض الردود لصفحة الإدارة (admin.html) بكلمة مرور.
 *
 * طريقة التركيب:
 * 1) افتح Google Sheet جديد ← Extensions ← Apps Script
 * 2) الصق هذا الكود كاملًا، وغيّر ADMIN_PASSWORD تحت، واحفظ
 * 3) Deploy ← New deployment ← Web app
 *    Execute as: Me    |    Who has access: Anyone
 * 4) انسخ رابط الـ Web app
 */

const ADMIN_PASSWORD = 'غيّرها';  // ← كلمة مرور صفحة الردود
const SHEET_NAME = 'المسجلين';
const MAX_SEATS = 20;              // إجمالي المقاعد — بعدها يقفل التسجيل
const HEADERS = ['#', 'وقت التسجيل', 'الاسم الرباعي', 'الصف', 'جوال الطالب', 'جوال ولي الأمر', 'سدّد الرسوم'];

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setRightToLeft(true);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#c9a54a');
    sh.setFrozenRows(1);
  }
  return sh;
}

function realCount_() {
  return Math.max(0, getSheet_().getLastRow() - 1);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

const clean_ = p => String(p || '').replace(/\D/g, '').replace(/^5/, '05');

// صفحة التسجيل تطلب العدد الحالي
function doGet() {
  return json_({ ok: true, count: realCount_(), max: MAX_SEATS });
}

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents || '{}'); } catch (err) {}
  if (d.action === 'list') return adminList_(d);
  if (d.action === 'paid') return adminPaid_(d);
  return register_(d);
}

// تسجيل طالب جديد
function register_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const name = String(d.name || '').trim().replace(/\s+/g, ' ');
    const grade = String(d.grade || '').trim();
    const sPhone = clean_(d.studentPhone);
    const pPhone = clean_(d.parentPhone);

    const phoneOk = p => /^05\d{8}$/.test(p);
    if (name.split(' ').length < 4 || !grade || !phoneOk(sPhone) || !phoneOk(pPhone)) {
      return json_({ ok: false, error: 'invalid' });
    }

    const sh = getSheet_();
    const count = realCount_();
    if (count >= MAX_SEATS) return json_({ ok: false, error: 'full', count: count });

    if (count > 0) {
      const phones = sh.getRange(2, 5, count, 1).getValues().map(r => clean_(r[0]));
      if (phones.indexOf(sPhone) !== -1) return json_({ ok: false, error: 'duplicate', count: count });
    }

    sh.appendRow([count + 1, new Date(), name, grade, "'" + sPhone, "'" + pPhone, 'لا']);
    return json_({ ok: true, count: count + 1 });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

// صفحة الإدارة: قائمة المسجلين
function adminList_(d) {
  if (String(d.key || '') !== ADMIN_PASSWORD) return json_({ ok: false, error: 'auth' });
  const sh = getSheet_();
  const n = realCount_();
  const rows = n ? sh.getRange(2, 1, n, HEADERS.length).getValues() : [];
  const tz = Session.getScriptTimeZone();
  return json_({
    ok: true, max: MAX_SEATS,
    rows: rows.map((r, i) => ({
      row: i + 2,
      n: r[0],
      time: r[1] instanceof Date ? Utilities.formatDate(r[1], tz, 'yyyy-MM-dd HH:mm') : String(r[1]),
      name: r[2], grade: r[3],
      studentPhone: clean_(r[4]), parentPhone: clean_(r[5]),
      paid: String(r[6]) === 'نعم'
    }))
  });
}

// صفحة الإدارة: تعليم السداد
function adminPaid_(d) {
  if (String(d.key || '') !== ADMIN_PASSWORD) return json_({ ok: false, error: 'auth' });
  const row = Number(d.row);
  if (!(row >= 2 && row <= realCount_() + 1)) return json_({ ok: false, error: 'row' });
  getSheet_().getRange(row, 7).setValue(d.paid ? 'نعم' : 'لا');
  return json_({ ok: true });
}
