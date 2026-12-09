/**
 * تسجيل رحلة «على خطى الحبيب 4» — Google Apps Script
 * يحفظ المسجلين في Google Sheet، ويرجّع العدد لصفحة التسجيل،
 * ويعرض الردود لصفحة الإدارة (admin.html) بكلمة مرور.
 *
 * طريقة التركيب (تشتغل من الجوال):
 * 1) افتح script.new  (بوضع "موقع سطح المكتب" في المتصفح)
 * 2) امسح الموجود والصق هذا الكود كاملًا واحفظ
 * 3) Deploy ← New deployment ← Web app
 *    Execute as: Me    |    Who has access: Anyone
 * 4) انسخ رابط الـ Web app
 *
 * - الشيت ينشأ تلقائيًا في Google Drive مع أول تسجيل أو أول دخول لصفحة الردود.
 * - كلمة مرور صفحة الردود: أول كلمة تكتبها في admin.html تُحفظ وتصير هي كلمة المرور.
 */

const SHEET_NAME = 'المسجلين';
const MAX_SEATS = 100;             // الحد الفعلي — بعدها يقفل التسجيل (الصفحة تعرض "من ٢٠" للتشويق فقط)
const HEADERS = ['#', 'وقت التسجيل', 'الاسم الرباعي', 'الصف', 'جوال الطالب', 'جوال ولي الأمر', 'سدّد الرسوم', 'المبلغ المستلم'];

const FEE = 600;                   // رسوم الطالب الافتراضية
const PROPS = PropertiesService.getScriptProperties();

function getSpreadsheet_() {
  const id = PROPS.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  const ss = SpreadsheetApp.create('تسجيل رحلة على خطى الحبيب 4');
  PROPS.setProperty('SHEET_ID', ss.getId());
  return ss;
}

// كلمة المرور: إذا ما انحفظت قبل، أول كلمة (٤ أحرف فأكثر) تصير هي كلمة المرور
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

function getSheet_() {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setRightToLeft(true);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#c9a54a');
    sh.setFrozenRows(1);
    ss.getSheets().forEach(s => { if (s.getName() !== SHEET_NAME && s.getLastRow() === 0) ss.deleteSheet(s); });
  }
  if (sh.getRange(1, HEADERS.length).getValue() === '') {   // إضافة عمود المبلغ للشيت القديم
    sh.getRange(1, HEADERS.length).setValue(HEADERS[HEADERS.length - 1]).setFontWeight('bold').setBackground('#c9a54a');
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
  if (d.action === 'delete') return adminDelete_(d);
  if (d.action === 'saveSettings') return adminSettings_(d);
  if (d.action === 'amount') return adminAmount_(d);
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

    sh.appendRow([count + 1, new Date(), name, grade, "'" + sPhone, "'" + pPhone, 'لا', 0]);
    return json_({ ok: true, count: count + 1 });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

// صفحة الإدارة: قائمة المسجلين
function adminList_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let ok;
  try { ok = checkKey_(d.key); } finally { lock.releaseLock(); }
  if (!ok) return json_({ ok: false, error: 'auth' });
  const sh = getSheet_();
  const n = realCount_();
  const rows = n ? sh.getRange(2, 1, n, HEADERS.length).getValues() : [];
  const tz = Session.getScriptTimeZone();
  return json_({
    ok: true, max: MAX_SEATS, sheetUrl: sh.getParent().getUrl(),
    settings: { groupLink: PROPS.getProperty('GROUP_LINK') || '', shownPaid: Number(PROPS.getProperty('SHOWN_PAID') || 13) },
    rows: rows.map((r, i) => ({
      row: i + 2,
      n: r[0],
      time: r[1] instanceof Date ? Utilities.formatDate(r[1], tz, 'yyyy-MM-dd HH:mm') : String(r[1]),
      name: r[2], grade: r[3],
      studentPhone: clean_(r[4]), parentPhone: clean_(r[5]),
      paid: String(r[6]) === 'نعم',
      amount: r[7] === '' ? (String(r[6]) === 'نعم' ? FEE : 0) : Number(r[7]) || 0
    }))
  });
}

// صفحة الإدارة: تعليم السداد
function adminPaid_(d) {
  const saved = PROPS.getProperty('ADMIN_PASSWORD');
  if (!saved || String(d.key || '') !== saved) return json_({ ok: false, error: 'auth' });
  const row = Number(d.row);
  if (!(row >= 2 && row <= realCount_() + 1)) return json_({ ok: false, error: 'row' });
  const sh = getSheet_();
  const cur = sh.getRange(row, 8).getValue();
  const amount = d.paid ? (Number(cur) > 0 ? Number(cur) : FEE) : 0;
  sh.getRange(row, 7, 1, 2).setValues([[d.paid ? 'نعم' : 'لا', amount]]);
  return json_({ ok: true, amount: amount });
}

function isAdmin_(d) {
  const saved = PROPS.getProperty('ADMIN_PASSWORD');
  return !!saved && String(d.key || '') === saved;
}

// صفحة الإدارة: حذف مشارك (يتأكد من رقم الجوال عشان ما ينحذف شخص ثاني بالغلط)
function adminDelete_(d) {
  if (!isAdmin_(d)) return json_({ ok: false, error: 'auth' });
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_();
    const row = Number(d.row);
    const n = realCount_();
    if (!(row >= 2 && row <= n + 1)) return json_({ ok: false, error: 'row' });
    if (clean_(sh.getRange(row, 5).getValue()) !== clean_(d.studentPhone)) return json_({ ok: false, error: 'changed' });
    sh.deleteRow(row);
    const m = realCount_();
    if (m > 0) sh.getRange(2, 1, m, 1).setValues(Array.from({ length: m }, (_, i) => [i + 1]));
    return json_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// صفحة الإدارة: إعدادات الرسائل (رابط القروب + عدد المسددين المعروض)
function adminSettings_(d) {
  if (!isAdmin_(d)) return json_({ ok: false, error: 'auth' });
  const link = String(d.groupLink || '').trim();
  if (link && !/^https:\/\//.test(link)) return json_({ ok: false, error: 'link' });
  PROPS.setProperty('GROUP_LINK', link);
  PROPS.setProperty('SHOWN_PAID', String(Math.max(0, Math.min(20, Number(d.shownPaid) || 0))));
  return json_({ ok: true });
}

// صفحة الإدارة: تعديل المبلغ المستلم من طالب (زيادة أو نقص)
function adminAmount_(d) {
  if (!isAdmin_(d)) return json_({ ok: false, error: 'auth' });
  const v = Number(d.amount);
  if (!isFinite(v) || v < 0 || v > 100000) return json_({ ok: false, error: 'amount' });
  const sh = getSheet_();
  const row = Number(d.row);
  if (!(row >= 2 && row <= realCount_() + 1)) return json_({ ok: false, error: 'row' });
  if (clean_(sh.getRange(row, 5).getValue()) !== clean_(d.studentPhone)) return json_({ ok: false, error: 'changed' });
  sh.getRange(row, 8).setValue(v);
  return json_({ ok: true });
}
