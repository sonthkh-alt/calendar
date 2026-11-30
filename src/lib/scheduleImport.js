// NHẬP LỊCH TỪ FILE — HÀM THUẦN (không DOM, không thư viện nạp động) để test được ở node.
//
// Nguồn dữ liệu là một BẢNG 2 chiều (mảng các dòng, mỗi dòng là mảng ô):
//  - Excel/CSV: đọc bằng SheetJS (lib/scheduleImportFile.js) -> sheet_to_json(header:1, raw:true)
//  - Word (.docx): docxTablesFromXml(word/document.xml) -> các bảng (xử lý ô gộp dọc/ngang)
// Sau đó: findHeader -> mapColumns -> parseRows -> validateRows. Mỗi dòng ra một SỰ KIỆN
// (1 ngày, nhiều lãnh đạo chung group_id) — đúng mô hình ScheduleForm khi thêm mới.
import { canCreateFor, initialStatus } from './permissions';
import { groupLeaderIds, DEFAULT_DEPARTURE } from './constants';
import { sessionsOverlap } from './dates';

// ---------- Chuẩn hóa chữ ----------
export const fold = (s) => String(s ?? '')
  .normalize('NFC').toLowerCase()
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
const cellText = (v) => (v == null ? '' : String(v)).normalize('NFC').replace(/[^\S\n]+/g, ' ').trim();
// Chuỗi so khớp tên: bỏ dấu + mọi dấu câu thành khoảng trắng, bọc 2 đầu bằng khoảng trắng
const words = (s) => ` ${fold(s).replace(/[^a-z0-9]+/g, ' ').trim()} `;

// ---------- Đọc bảng trong Word (.docx) ----------
const XML_ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decodeXml = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return XML_ENT[e.toLowerCase()] ?? m;
});
// Chữ trong 1 ô: mỗi đoạn (w:p) 1 dòng; w:tab -> khoảng trắng; w:br -> xuống dòng
const tcText = (xml) => {
  const paras = xml.match(/<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g) || [];
  return paras.map((p) => {
    let out = '';
    const re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>|<w:br\s[^>]*\/>/g;
    let m;
    while ((m = re.exec(p))) {
      if (m[1] !== undefined) out += decodeXml(m[1]);
      else if (m[0].startsWith('<w:tab')) out += ' ';
      else out += '\n';
    }
    return out;
  }).join('\n').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
};

/**
 * Lấy MỌI bảng trong word/document.xml -> [[[ô,...],...], ...].
 * - Ô gộp dọc (w:vMerge tiếp nối) -> chép lại chữ của ô đầu nhóm (như ô "Ngày" rowSpan).
 * - Ô gộp ngang (w:gridSpan=n) -> thêm n-1 ô rỗng để giữ đúng vị trí cột.
 * Không hỗ trợ bảng lồng trong bảng (hiếm gặp trong lịch công tác).
 */
export function docxTablesFromXml(xml) {
  const tables = [];
  const tblRe = /<w:tbl>([\s\S]*?)<\/w:tbl>/g;
  let t;
  while ((t = tblRe.exec(xml || ''))) {
    const rows = [];
    const carry = []; // chữ của ô đầu nhóm gộp dọc theo vị trí cột lưới
    const trs = t[1].match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) || [];
    for (const tr of trs) {
      const row = [];
      const tcs = tr.match(/<w:tc>[\s\S]*?<\/w:tc>|<w:tc [\s\S]*?<\/w:tc>/g) || [];
      for (const tc of tcs) {
        const props = (tc.match(/<w:tcPr>[\s\S]*?<\/w:tcPr>/) || [''])[0];
        const span = Number((props.match(/<w:gridSpan w:val="(\d+)"/) || [])[1] || 1);
        const vm = props.match(/<w:vMerge(?: w:val="(\w+)")?\s*\/>/);
        const col = row.length;
        let text = tcText(tc);
        if (vm && vm[1] !== 'restart') text = carry[col] ?? '';
        else if (vm) carry[col] = text;
        else carry[col] = undefined;
        row.push(text);
        for (let i = 1; i < span; i++) { row.push(''); carry[col + i] = undefined; }
      }
      rows.push(row);
    }
    tables.push(rows);
  }
  return tables;
}

// ---------- Nhận diện dòng tiêu đề + cột ----------
// Thứ tự QUAN TRỌNG: cột cụ thể trước, cột chung sau ("Từ giờ" trước "Thời gian",
// "Địa điểm xuất phát" trước "Địa điểm", "Đề nghị xe" trước...).
const COLUMN_RULES = [
  ['startTime', /\b(tu gio|gio bat dau|bat dau)\b/],
  ['endTime', /\b(den gio|gio ket thuc|ket thuc)\b/],
  ['departure', /xuat phat/],
  ['riders', /so nguoi/],
  ['requester', /chuyen vien/],
  ['vehicle', /\b(de nghi xe|bo tri xe|can xe|xe o to|xe cong vu|dieu xe)\b|^xe$/],
  ['atOffice', /tai co quan/],
  ['content', /noi dung|cong viec/],
  ['location', /dia diem|noi lam viec/],
  ['participants', /thanh phan|du hop|tham du/],
  ['leader', /lanh dao|chu tri|nhom|doi tuong|^don vi/],
  ['session', /^buoi$|^buoi\b/],
  ['time', /thoi gian|^gio$/],
  ['date', /ngay|^thu\b/],
];

export function mapColumns(headerRow) {
  const map = {};
  (headerRow || []).forEach((h, i) => {
    const f = fold(h);
    if (!f) return;
    for (const [key, re] of COLUMN_RULES) {
      if (map[key] !== undefined) continue;
      if (re.test(f)) { map[key] = i; return; }
    }
  });
  return map;
}

// Dòng tiêu đề = dòng đầu tiên (trong 15 dòng đầu) có cột "Nội dung" + cột ngày hoặc thời gian
export function findHeader(rows) {
  const lim = Math.min((rows || []).length, 15);
  for (let i = 0; i < lim; i++) {
    const map = mapColumns(rows[i]);
    if (map.content !== undefined && (map.date !== undefined || map.time !== undefined || map.session !== undefined)) {
      return { index: i, map };
    }
  }
  return null;
}

// Chọn bảng phù hợp trong nhiều bảng (Word) / nhiều sheet (Excel): bảng đầu tiên có tiêu đề
export function pickTable(tables) {
  for (let ti = 0; ti < (tables || []).length; ti++) {
    const h = findHeader(tables[ti]);
    if (h) return { tableIndex: ti, rows: tables[ti], header: h };
  }
  return null;
}

// ---------- Ngày ----------
const pad2 = (n) => String(n).padStart(2, '0');
const isoOf = (y, m, d) => {
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${pad2(m)}-${pad2(d)}`;
};
const todayISO = (today) => {
  const t = today instanceof Date ? today : new Date(today || Date.now());
  return `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}`;
};
// Số ngày kiểu Excel (1 = 01/01/1900, có lỗi năm nhuận 1900 -> mốc 30/12/1899)
export const excelSerialToISO = (n) => {
  const ms = Math.round((Math.floor(n) - 25569) * 86400000);
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
};
// Không ghi năm -> chọn năm để ngày GẦN hôm nay nhất (lịch tuần thường quanh hiện tại)
const inferYear = (d, m, today) => {
  const base = today instanceof Date ? today : new Date(today || Date.now());
  const y0 = base.getFullYear();
  let best = null, bestDist = Infinity;
  for (const y of [y0 - 1, y0, y0 + 1]) {
    const iso = isoOf(y, m, d);
    if (!iso) continue;
    const dist = Math.abs(Date.UTC(y, m - 1, d) - Date.UTC(y0, base.getMonth(), base.getDate()));
    if (dist < bestDist) { best = iso; bestDist = dist; }
  }
  return best;
};

/** Ô ngày -> 'yyyy-MM-dd' | null. Nhận: Date, số Excel, "08/12/2026", "Thứ Hai\n08/12",
 *  "ngày 8 tháng 12 năm 2026", "2026-12-08". Ngày/tháng theo kiểu Việt Nam (dd/mm). */
export function parseDateCell(v, today) {
  if (v == null || v === '') return null;
  if (v instanceof Date && !Number.isNaN(+v)) return `${v.getFullYear()}-${pad2(v.getMonth() + 1)}-${pad2(v.getDate())}`;
  if (typeof v === 'number') return v > 20000 && v < 80000 ? excelSerialToISO(v) : null;
  const s = cellText(v);
  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return isoOf(+m[1], +m[2], +m[3]);
  m = fold(s).match(/ngay\s*(\d{1,2})\s*thang\s*(\d{1,2})(?:\s*nam\s*(\d{4}))?/);
  if (m) return m[3] ? isoOf(+m[3], +m[2], +m[1]) : inferYear(+m[1], +m[2], today);
  m = s.match(/(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(\d{2,4}))?/);
  if (m) {
    const d = +m[1], mo = +m[2];
    if (m[3]) { let y = +m[3]; if (y < 100) y += 2000; return isoOf(y, mo, d); }
    return inferYear(d, mo, today);
  }
  if (/^\d{5}(\.\d+)?$/.test(s)) return excelSerialToISO(Number(s));
  return null;
}

// ---------- Buổi / giờ ----------
const hhmm = (h, m) => (h >= 0 && h < 24 && m >= 0 && m < 60 ? `${pad2(h)}:${pad2(m)}` : null);
// Giờ trong chuỗi: "7h30", "7 giờ 30", "07:30", "14h", "8g15". KHÔNG nhận "08/12".
const TIME_RE = /(?<![\d/])(\d{1,2})\s*(?:h|giờ|gio|g|:)\s*(\d{2})?(?![\d/])/gi;
export const timesIn = (s) => {
  const out = [];
  const str = String(s ?? '');
  let m;
  TIME_RE.lastIndex = 0;
  while ((m = TIME_RE.exec(str))) {
    const t = hhmm(+m[1], m[2] ? +m[2] : 0);
    if (t) out.push(t);
  }
  return out;
};
// Ô giờ kiểu số của Excel (phần lẻ của ngày: 0.3125 = 07:30)
const fracToTime = (n) => {
  const mins = Math.round((n % 1) * 1440);
  return hhmm(Math.floor(mins / 60), mins % 60);
};
const timeCell = (v) => {
  if (v == null || v === '') return null;
  if (v instanceof Date && !Number.isNaN(+v)) return hhmm(v.getHours(), v.getMinutes());
  if (typeof v === 'number') return v >= 0 && v < 1 ? fracToTime(v) : (v < 24 ? hhmm(Math.floor(v), 0) : null);
  return timesIn(v)[0] || null;
};

/** Ô thời gian/buổi -> { session, start_time, end_time } | null.
 *  Có giờ -> 'gio'; "Sáng"/"Chiều"/"Cả ngày"/"Tối" -> buổi tương ứng. */
export function parseTimeCell(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number' || v instanceof Date) {
    const t = timeCell(v);
    return t ? { session: 'gio', start_time: t, end_time: null } : null;
  }
  const s = cellText(v);
  const f = fold(s);
  const ts = timesIn(s);
  if (ts.length) return { session: 'gio', start_time: ts[0], end_time: ts[1] && ts[1] > ts[0] ? ts[1] : null };
  if (/ca ngay|ngay ca|suot ngay/.test(f)) return { session: 'ca_ngay', start_time: null, end_time: null };
  if (/\bsang\b/.test(f) && /\bchieu\b/.test(f)) return { session: 'ca_ngay', start_time: null, end_time: null };
  if (/\bsang\b/.test(f)) return { session: 'sang', start_time: null, end_time: null };
  if (/\bchieu\b/.test(f)) return { session: 'chieu', start_time: null, end_time: null };
  if (/\btoi\b/.test(f)) return { session: 'gio', start_time: '19:00', end_time: null, evening: true };
  return null;
}

// "8h00: Dự hội nghị..." / "- Sáng: ..." ở ĐẦU nội dung -> tách giờ/buổi ra khỏi nội dung
export function splitLeadingTime(content) {
  const s = cellText(content).replace(/^[-–•+*]\s*/, '');
  const T = String.raw`\d{1,2}\s*(?:h|giờ|g|:)\s*(?:\d{2})?`;
  const re = new RegExp(String.raw`^((?:${T}(?:\s*(?:-|–|đến)\s*${T})?)|sáng|chiều|cả ngày|tối)\s*[:,.–-]\s*`, 'i');
  const m = s.match(re);
  if (!m) return { content: s, time: null };
  const time = parseTimeCell(m[1]);
  return time ? { content: s.slice(m[0].length).trim(), time } : { content: s, time: null };
}

// Ô có/không ("x", "có", "1", "✓", "TRUE"...)
export const truthy = (v) => {
  if (v === true || v === 1) return true;
  if (/[✓✔☑☒]/.test(String(v ?? ''))) return true;
  return /^(x|co|1|yes|y|true|dung|ok|can xe|can)$/.test(fold(v).replace(/[.!]/g, '').trim());
};

// ---------- Lãnh đạo ----------
/** Tìm lãnh đạo + nhóm thành phần nêu trong đoạn chữ (khớp NGUYÊN họ tên / tên nhóm, không phân
 *  biệt dấu, bỏ qua kính ngữ). Trả { ids, groupNames }. */
export function matchLeaders(text, leaders, groups) {
  const hay = words(text);
  if (hay.trim() === '') return { ids: [], groupNames: [] };
  const ids = new Set();
  const groupNames = [];
  // Nhóm thành phần trước (vd "Thường trực HĐND tỉnh") — tên dài trước để không khớp nhầm nhóm con
  const gs = [...(groups || [])].filter((g) => g?.name).sort((a, b) => b.name.length - a.name.length);
  let rest = hay;
  for (const g of gs) {
    const key = words(g.name);
    if (key.trim().split(' ').length < 2 || !rest.includes(key)) continue;
    const members = groupLeaderIds(g, leaders);
    if (!members.length) continue;
    members.forEach((id) => ids.add(id));
    groupNames.push(g.name);
    rest = rest.replace(key, ' ');
  }
  for (const l of leaders || []) {
    if (l.active === false || !l.full_name) continue;
    const key = words(l.full_name);
    if (key.trim().split(' ').length < 2) continue; // tên 1 chữ -> dễ khớp nhầm
    if (hay.includes(key)) ids.add(l.id);
  }
  return { ids: [...ids], groupNames };
}

// ---------- Phân tích các dòng ----------
const pick = (row, map, key) => (map[key] === undefined ? '' : row[map[key]]);
const STRIP_STATUS = /\s*\((?:chờ duyệt|cho duyet)\)\s*$/i;

/**
 * Bảng + bản đồ cột -> danh sách dòng lịch (CHƯA kiểm tra quyền/trùng — xem validateRows).
 * - Ô ngày trống -> lấy ngày của dòng trên (ô gộp / ghi 1 lần cho cả ngày).
 * - Dòng chỉ có "Sáng"/"Chiều" (tiêu đề buổi) -> áp buổi đó cho các dòng sau tới khi đổi.
 * - Dòng không có nội dung -> bỏ qua (ngày trống trong lịch tuần).
 */
export function parseRows(rows, header, ctx = {}) {
  const { map, index } = header;
  const out = [];
  let lastDate = null, carrySession = null, lastDateRaw = null;
  for (let r = index + 1; r < (rows || []).length; r++) {
    const row = rows[r] || [];
    if (!row.some((c) => cellText(c) !== '')) continue;
    // Bỏ dòng tiêu đề lặp lại (bảng Word sang trang)
    if (fold(pick(row, map, 'content')).startsWith('noi dung')) continue;

    const dateRaw = pick(row, map, 'date');
    let date = null;
    if (cellText(dateRaw) !== '' || dateRaw instanceof Date || typeof dateRaw === 'number') {
      date = parseDateCell(dateRaw, ctx.today);
      if (date !== lastDate) carrySession = null;
      lastDateRaw = dateRaw instanceof Date ? '' : cellText(dateRaw);
      lastDate = date;
    } else {
      date = lastDate;
    }

    let contentRaw = cellText(pick(row, map, 'content')).replace(STRIP_STATUS, '');
    const timeRaw = map.time !== undefined ? pick(row, map, 'time') : '';
    const sessRaw = map.session !== undefined ? pick(row, map, 'session') : '';
    // Dòng tiêu đề buổi: chỉ có "Sáng"/"Chiều" (ở cột thời gian hoặc nội dung), không có gì khác
    const onlySess = (x) => /^(buoi )?(sang|chieu|ca ngay)\s*:?$/.test(fold(x));
    if (onlySess(contentRaw) || (!contentRaw && !cellText(pick(row, map, 'location')) && !cellText(pick(row, map, 'participants')))) {
      const t = parseTimeCell(onlySess(contentRaw) ? contentRaw : (cellText(timeRaw) || cellText(sessRaw)));
      if (t && !t.start_time) carrySession = t.session;
      continue;
    }

    let time = parseTimeCell(timeRaw) || null;
    const sess = parseTimeCell(sessRaw);
    const st = timeCell(pick(row, map, 'startTime'));
    const et = timeCell(pick(row, map, 'endTime'));
    if (st) time = { session: 'gio', start_time: st, end_time: et && et > st ? et : null };
    if (!time && sess) time = sess;
    if (time?.session === 'gio' && !time.end_time && et && et > time.start_time) time = { ...time, end_time: et };
    // Giờ ghi ngay đầu nội dung ("8h00: Dự ...")
    const lead = splitLeadingTime(contentRaw);
    if (lead.time) { contentRaw = lead.content; if (!time) time = lead.time; }
    const warnings = [];
    if (!time && carrySession) time = { session: carrySession, start_time: null, end_time: null };
    if (!time) { time = { session: 'ca_ngay', start_time: null, end_time: null }; warnings.push('Không rõ buổi/giờ — tạm để “Cả ngày”.'); }
    if (time.evening) warnings.push('Lịch buổi tối — ghi theo giờ 19:00, kiểm tra lại.');

    let location = cellText(pick(row, map, 'location'));
    const atOfficeCol = truthy(pick(row, map, 'atOffice'));
    let atOffice = atOfficeCol;
    if (/lam viec tai co quan/.test(fold(location))) { atOffice = true; location = ''; }
    const participants = cellText(pick(row, map, 'participants'));
    const leaderText = cellText(pick(row, map, 'leader'));
    const wantVehicle = !atOffice && truthy(pick(row, map, 'vehicle'));
    const ridersN = Number(String(pick(row, map, 'riders') ?? '').replace(/[^\d]/g, ''));

    out.push({
      key: `r${r}`,
      sourceRow: r + 1, // số dòng như người dùng thấy (đếm từ 1)
      dateRaw: date ? '' : lastDateRaw,
      date,
      session: time.session,
      start_time: time.start_time || null,
      end_time: time.end_time || null,
      content: contentRaw,
      location,
      participants,
      at_office: atOffice,
      leaderText,
      vehicle_requested: wantVehicle,
      rider_count: wantVehicle && ridersN > 0 ? ridersN : null,
      departure_place: wantVehicle ? (cellText(pick(row, map, 'departure')) || DEFAULT_DEPARTURE) : null,
      vehicle_requester_name: wantVehicle ? (cellText(pick(row, map, 'requester')) || null) : null,
      parseWarnings: warnings,
    });
  }
  return out;
}

/** Gán LÃNH ĐẠO cho từng dòng:
 *  1) cột Lãnh đạo/Đơn vị (khớp mọi lãnh đạo — người không có quyền sẽ bị báo ở validateRows)
 *  2) không có cột/ô trống -> suy từ Thành phần + Nội dung, CHỈ trong số lãnh đạo mình được nhập
 *  3) vẫn chưa có -> lãnh đạo mặc định người dùng chọn (ctx.defaultLeaderIds). */
export function assignLeaders(items, ctx) {
  const { leaders, groups, profile, defaultLeaderIds = [] } = ctx;
  const allowed = (leaders || []).filter((l) => l.active !== false && canCreateFor(profile, l));
  const allowedSet = new Set(allowed.map((l) => l.id));
  return items.map((it) => {
    let ids = [], groupNames = [], source = 'none';
    let unmatchedText = null;
    if (it.leaderText) {
      ({ ids, groupNames } = matchLeaders(it.leaderText, leaders, groups));
      source = ids.length ? 'column' : 'unmatched';
      if (!ids.length) unmatchedText = it.leaderText;
    }
    if (!ids.length) {
      const m = matchLeaders(`${it.participants} ; ${it.content}`, allowed, groups);
      const inf = m.ids.filter((id) => allowedSet.has(id));
      if (inf.length) { ids = inf; groupNames = m.groupNames; source = 'inferred'; }
    }
    if (!ids.length && defaultLeaderIds.length) { ids = defaultLeaderIds.filter((id) => allowedSet.has(id)); source = ids.length ? 'default' : source; }
    return { ...it, leaderIds: ids, group_label: groupNames.join('; ') || null, leaderSource: source, unmatchedText };
  });
}

// Khóa so trùng nội dung
const contentKey = (s) => fold(s).replace(/[^a-z0-9]+/g, ' ').trim();
const sameContent = (a, b) => {
  const x = contentKey(a), y = contentKey(b);
  if (!x || !y) return false;
  if (x === y) return true;
  return Math.min(x.length, y.length) >= 25 && (x.includes(y) || y.includes(x));
};

/**
 * Kiểm tra từng dòng -> errors (chặn nhập) + warnings (vẫn nhập được).
 * ctx: { leaders, profile, existing (lịch đã có trong khoảng ngày của file), today }
 * Dòng TRÙNG lịch đã có / trùng dòng trước trong file -> mặc định KHÔNG chọn nhập.
 */
export function validateRows(items, ctx) {
  const { leaders, profile, existing = [], today } = ctx;
  const byId = Object.fromEntries((leaders || []).map((l) => [l.id, l]));
  const tISO = todayISO(today);
  const seen = [];
  return items.map((it) => {
    const errors = [];
    const warnings = [...(it.parseWarnings || [])];
    if (!it.date) errors.push(it.dateRaw ? `Không hiểu ngày “${it.dateRaw}” (ghi dạng dd/mm/yyyy).` : 'Thiếu ngày.');
    if (!it.content) errors.push('Thiếu nội dung.');
    if (!it.at_office && !it.location) errors.push('Thiếu địa điểm (hoặc ghi “Làm việc tại cơ quan”).');
    if (it.session === 'gio' && it.end_time && it.end_time <= it.start_time) errors.push('Giờ kết thúc phải sau giờ bắt đầu.');

    const ids = it.leaderIds || [];
    const okIds = ids.filter((id) => byId[id] && canCreateFor(profile, byId[id]));
    const denied = ids.filter((id) => !okIds.includes(id));
    if (!ids.length) {
      errors.push(it.leaderSource === 'unmatched'
        ? `Không tìm thấy lãnh đạo “${it.leaderText}” trong danh mục — chọn lại ở cột Lãnh đạo.`
        : 'Chưa xác định lãnh đạo — chọn ở cột Lãnh đạo.');
    } else if (!okIds.length) {
      errors.push(`Bạn không được nhập lịch cho: ${denied.map((id) => byId[id]?.full_name).join(', ')}.`);
    } else if (denied.length) {
      warnings.push(`Bỏ qua (không thuộc quyền nhập của bạn): ${denied.map((id) => byId[id]?.full_name).join(', ')}.`);
    }
    if (ids.length && it.unmatchedText && it.leaderSource !== 'manual') warnings.push(`Không nhận ra lãnh đạo “${it.unmatchedText}” ở cột Lãnh đạo.`);
    if (it.leaderSource === 'inferred') warnings.push('Lãnh đạo được suy ra từ Thành phần/Nội dung — kiểm tra lại.');
    if (it.leaderSource === 'default') warnings.push('Dùng lãnh đạo mặc định đã chọn.');
    if (it.date && it.date < tISO) warnings.push('Ngày đã qua.');

    let duplicate = false;
    if (it.date && it.content) {
      const dupOld = existing.find((e) => e.date === it.date && e.status !== 'tu_choi'
        && okIds.includes(e.leader_id) && sameContent(e.content, it.content));
      if (dupOld) { duplicate = true; warnings.push('Đã có lịch giống hệt trên hệ thống (cùng ngày, lãnh đạo, nội dung).'); }
      const dupFile = seen.find((s) => s.date === it.date && sameContent(s.content, it.content)
        && s.leaderIds.some((id) => okIds.includes(id)));
      if (dupFile) { duplicate = true; warnings.push(`Trùng với dòng ${dupFile.sourceRow} trong file.`); }
      // Trùng giờ của lãnh đạo đích danh (PCT / Đoàn ĐBQH) — cảnh báo mềm như ScheduleForm
      const cand = { session: it.session, start_time: it.start_time, end_time: it.end_time };
      const clash = existing.find((e) => e.date === it.date && e.status !== 'tu_choi'
        && okIds.includes(e.leader_id) && ['pct', 'doan'].includes(byId[e.leader_id]?.leader_type)
        && !sameContent(e.content, it.content) && sessionsOverlap(e, cand));
      if (clash) warnings.push(`${byId[clash.leader_id]?.full_name} đã có lịch cùng buổi: ${clash.content}`);
    }
    seen.push({ ...it, leaderIds: okIds });
    return { ...it, okLeaderIds: okIds, errors, warnings, duplicate, valid: errors.length === 0 };
  });
}

/** Toàn bộ quy trình từ bảng -> dòng đã kiểm tra (existing nạp sau theo khoảng ngày cũng được). */
export function analyzeTables(tables, ctx) {
  const picked = pickTable(tables);
  if (!picked) return { error: 'Không tìm thấy bảng lịch: cần dòng tiêu đề có cột “Nội dung” và cột “Ngày” (hoặc “Thời gian”).' };
  const parsed = parseRows(picked.rows, picked.header, ctx);
  if (!parsed.length) return { error: 'Bảng lịch không có dòng nội dung nào.' };
  const items = validateRows(assignLeaders(parsed, ctx), ctx);
  return { items, columns: picked.header.map, tableIndex: picked.tableIndex, headerRow: picked.header.index };
}

// Khoảng ngày của các dòng (để nạp lịch đã có mà so trùng)
export function dateSpan(items) {
  const ds = items.map((x) => x.date).filter(Boolean).sort();
  return ds.length ? { from: ds[0], to: ds[ds.length - 1] } : null;
}

/** Dòng hợp lệ -> tham số createEntries(base, pairs) — đúng như ScheduleForm khi thêm mới. */
export function toCreatePayload(it, { leaders, profile, now = new Date() }) {
  const byId = Object.fromEntries((leaders || []).map((l) => [l.id, l]));
  const wantVeh = !it.at_office && !!it.vehicle_requested;
  const base = {
    date: it.date,
    session: it.session,
    start_time: it.session === 'gio' ? it.start_time : null,
    end_time: it.session === 'gio' ? it.end_time : null,
    content: it.content,
    location: it.at_office ? null : (it.location || null),
    participants: it.participants || null,
    at_office: !!it.at_office,
    group_label: it.group_label || null,
    created_by: profile.id,
    vehicle_requested: wantVeh,
    rider_count: wantVeh ? (it.rider_count || null) : null,
    departure_place: wantVeh ? (it.departure_place || DEFAULT_DEPARTURE) : null,
    vehicle_requester_name: wantVeh ? (it.vehicle_requester_name || profile.full_name || profile.email || null) : null,
    no_vehicle: !wantVeh,
    ...(wantVeh
      ? { vehicle_status: 'de_xuat', vehicle_requested_by: profile.id, vehicle_requested_at: now.toISOString() }
      : { vehicle_status: 'none' }),
  };
  const pairs = (it.okLeaderIds || []).map((id) => ({
    leaderId: id,
    status: it.at_office ? 'da_duyet' : initialStatus(byId[id], profile),
  }));
  return { base, pairs };
}

// ---------- File mẫu Excel ----------
export const TEMPLATE_HEADERS = [
  'Ngày (dd/mm/yyyy)', 'Buổi (Sáng/Chiều/Cả ngày)', 'Từ giờ', 'Đến giờ',
  'Lãnh đạo / Nhóm (họ tên, cách nhau dấu ;)', 'Nội dung công việc', 'Địa điểm', 'Thành phần',
  'Làm việc tại cơ quan (x)', 'Đề nghị xe (x)', 'Số người', 'Địa điểm xuất phát', 'Chuyên viên đề nghị',
];
export const TEMPLATE_COL_WIDTHS = [14, 12, 8, 8, 30, 46, 28, 40, 12, 10, 8, 26, 22];

/** Dữ liệu (mảng 2 chiều) cho các sheet của file mẫu — lấy lãnh đạo người dùng ĐƯỢC NHẬP để làm ví dụ. */
export function buildTemplateSheets({ leaders, groups, profile, nextMonday }) {
  const allowed = (leaders || []).filter((l) => l.active !== false && canCreateFor(profile, l))
    .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
  const d0 = nextMonday instanceof Date ? nextMonday : new Date();
  const dmy = (k) => { const d = new Date(d0); d.setDate(d.getDate() + k); return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const l1 = allowed[0]?.full_name || 'Họ và tên lãnh đạo';
  const l2 = allowed[1]?.full_name || l1;
  const sample = [
    TEMPLATE_HEADERS,
    [dmy(0), 'Sáng', '', '', l1, 'Dự Hội nghị giao ban công tác tháng', 'Trụ sở Đoàn ĐBQH và HĐND tỉnh', '', '', '', '', '', ''],
    [dmy(0), 'Chiều', '14:00', '16:30', `${l1}; ${l2}`, 'Làm việc với UBND xã về tiến độ giải ngân vốn đầu tư công', 'UBND xã Thiệu Hóa', 'Đại diện lãnh đạo Ban; chuyên viên theo dõi', '', 'x', '5', 'Trụ sở Đoàn ĐBQH và HĐND tỉnh', profile?.full_name || ''],
    [dmy(1), 'Cả ngày', '', '', l2, 'Nghiên cứu tài liệu, chuẩn bị nội dung thẩm tra', '', '', 'x', '', '', '', ''],
  ];
  const guide = [
    ['HƯỚNG DẪN NHẬP LỊCH CÔNG TÁC TỪ FILE'],
    [''],
    ['1. Mỗi dòng ở sheet “Lich” là MỘT hoạt động trong MỘT ngày. Hoạt động nhiều ngày -> ghi mỗi ngày một dòng.'],
    ['2. Ngày: gõ dd/mm/yyyy (vd 08/12/2026). Nhiều dòng cùng ngày có thể chỉ ghi ngày ở dòng đầu.'],
    ['3. Buổi: Sáng / Chiều / Cả ngày. Có giờ cụ thể thì ghi “Từ giờ” (vd 7:30 hoặc 7h30), “Đến giờ” nếu có.'],
    ['4. Lãnh đạo / Nhóm: ghi ĐÚNG họ tên như sheet “Danh sach lanh dao” (không cần “Đ/c”), nhiều người cách nhau dấu ;'],
    ['   Có thể ghi tên Nhóm thành phần (vd “Thường trực HĐND tỉnh”) — hệ thống tự gồm các thành viên của nhóm.'],
    ['   Bỏ trống thì hệ thống tìm họ tên trong cột Thành phần, hoặc dùng lãnh đạo mặc định chọn khi nhập.'],
    ['5. Địa điểm bắt buộc, trừ khi đánh dấu x ở cột “Làm việc tại cơ quan”.'],
    ['6. Cần xe ô tô công vụ: đánh x ở cột “Đề nghị xe”, ghi Số người, Địa điểm xuất phát (bỏ trống = trụ sở), Chuyên viên đề nghị.'],
    ['7. Có thể nhập thẳng file Word lịch tuần dạng bảng: Ngày | Thời gian | Nội dung | Địa điểm | Thành phần (như bản “Xuất Word”).'],
    ['8. Trước khi lưu, hệ thống hiện bảng xem trước: dòng lỗi được báo rõ lý do; dòng trùng lịch đã có không được chọn sẵn.'],
    ['9. Lịch nhập vào theo đúng quy trình duyệt hiện hành (lịch các Ban/Văn phòng: chờ PCT duyệt).'],
  ];
  const leaderSheet = [['STT', 'Họ và tên (ghi vào cột Lãnh đạo)', 'Chức vụ / đơn vị']]
    .concat(allowed.map((l, i) => [i + 1, l.full_name, l.position || '']));
  const usable = (groups || []).filter((g) => groupLeaderIds(g, allowed).length);
  if (usable.length) {
    leaderSheet.push([], ['', 'NHÓM THÀNH PHẦN (ghi tên nhóm vào cột Lãnh đạo)', 'Gồm']);
    usable.forEach((g) => leaderSheet.push(['', g.name, groupLeaderIds(g, allowed).map((id) => allowed.find((l) => l.id === id)?.full_name).join('; ')]));
  }
  return { sample, guide, leaderSheet };
}
