// TRÌNH CHIẾU MÀN HÌNH LED (trang /trinh-chieu) — HÀM THUẦN dựng dữ liệu hiển thị + cấu hình.
// Dùng cùng quy tắc sắp xếp / gộp như Lịch tuần (makeEntrySorter + gộp theo nội dung|buổi|giờ|địa điểm).
import { makeEntrySorter } from './constants';
import { toISODate, displayWeekDays, fmtTime, fmtDM, dayName, getISOWeek, solarToLunar } from './dates';

// ---- Cấu hình (đổi qua tham số trên đường link, không cần sửa mã) ----
//  ?ngay=3     phút hiển thị Lịch ngày trước khi chuyển sang Lịch tuần
//  ?tocdo=22   tốc độ cuộn (điểm ảnh/giây, quy về màn hình cao 1080) — số nhỏ = chậm hơn
//  ?lammoi=60  phút giữa 2 lần nạp lại dữ liệu
//  ?dung=5     giây dừng ở đầu và cuối trang trước/sau khi cuộn
//  ?cho=1      hiện cả lịch CHỜ DUYỆT (mặc định chỉ lịch đã duyệt / đã điều chỉnh)
//  ?daydu=1    hiện ĐẦY ĐỦ nội dung + thành phần (mặc định: RÚT GỌN để chữ to nhất — nội dung dài được tóm tắt,
//              Thành phần chỉ ghi đơn vị chung nhất / lãnh đạo cao nhất)
//  KIỂU TRÌNH CHIẾU — mặc định CUỘN CHẬM; ?kieu=trang = lật trang slide (tùy chọn)
//  ?trang=12   giây cơ bản mỗi trang slide
//  ?giaythe=3  giây cộng thêm cho MỖI thẻ lịch trên trang (trang nhiều lịch đứng lâu hơn để kịp đọc)
export const TV_DEFAULTS = {
  dayMinutes: 3, speed: 22, refreshMinutes: 60, pauseSeconds: 5, includePending: false, full: false,
  style: 'scroll', slideSeconds: 12, perCardSeconds: 3,
};
export const TV_SLIDE_MAX_SECONDS = 90; // trần thời gian 1 trang (trừ khi ?trang đặt lớn hơn)

export function tvConfigFromSearch(search) {
  const p = new URLSearchParams(search || '');
  const num = (k, def, min, max) => {
    const raw = p.get(k);
    if (raw == null || raw.trim() === '') return def; // không ghi -> mặc định (Number('') = 0!)
    const v = Number(raw);
    return Number.isFinite(v) && v >= min && v <= max ? v : def;
  };
  return {
    dayMinutes: num('ngay', TV_DEFAULTS.dayMinutes, 0.5, 120),
    speed: num('tocdo', TV_DEFAULTS.speed, 5, 200),
    refreshMinutes: num('lammoi', TV_DEFAULTS.refreshMinutes, 1, 24 * 60),
    pauseSeconds: num('dung', TV_DEFAULTS.pauseSeconds, 0, 120),
    includePending: ['1', 'true', 'co'].includes((p.get('cho') || '').toLowerCase()),
    full: ['1', 'true', 'co'].includes((p.get('daydu') || '').toLowerCase()),
    style: ['trang', 'slide'].includes((p.get('kieu') || '').toLowerCase()) ? 'slide' : 'scroll',
    slideSeconds: num('trang', TV_DEFAULTS.slideSeconds, 3, 600),
    perCardSeconds: num('giaythe', TV_DEFAULTS.perCardSeconds, 0, 60),
  };
}

// ===================== CHIA TRANG SLIDE (hàm thuần — chiều cao đo từ DOM, đơn vị px) =====================

/** Thời gian 1 trang slide (ms) = giây cơ bản + giây × số thẻ, chặn trần. */
export function slideDurationMs(cardCount, cfg) {
  const base = cfg.slideSeconds ?? TV_DEFAULTS.slideSeconds;
  const per = cfg.perCardSeconds ?? TV_DEFAULTS.perCardSeconds;
  const cap = Math.max(TV_SLIDE_MAX_SECONDS, base);
  return Math.round(Math.min(cap, base + per * (cardCount || 0)) * 1000);
}

/** Xếp lần lượt các phần tử cao `heights` vào các trang cao `avail`, cách nhau `gap`.
 *  Phần tử cao hơn cả trang -> đứng riêng 1 trang. Trả mảng trang, mỗi trang = mảng chỉ số. */
export function packColumn(heights, avail, gap = 0) {
  const pages = [];
  let cur = [], used = 0;
  (heights || []).forEach((h, i) => {
    if (cur.length && used + gap + h > avail + 0.5) { pages.push(cur); cur = []; used = 0; }
    used += (cur.length ? gap : 0) + h;
    cur.push(i);
  });
  if (cur.length) pages.push(cur);
  return pages;
}

/** Lịch ngày: 2 cột Sáng | Chiều xếp trang độc lập; số trang = cột dài hơn (ít nhất 1). */
export function packDayPages({ morning = [], afternoon = [] }, avail, gap = 0) {
  const m = packColumn(morning, avail, gap);
  const a = packColumn(afternoon, avail, gap);
  const n = Math.max(1, m.length, a.length);
  return Array.from({ length: n }, (_, i) => ({ morning: m[i] || [], afternoon: a[i] || [] }));
}

/** Chiều cao các HÀNG của lưới `cols` cột (hàng cao bằng thẻ cao nhất). */
export function rowHeights(heights, cols = 3) {
  const rows = [];
  for (let i = 0; i < (heights || []).length; i += cols) rows.push(Math.max(...heights.slice(i, i + cols)));
  return rows;
}

/**
 * Lịch tuần: xếp các KHỐI NGÀY vào trang.
 * days: [{ key, overhead, rows: [chiều cao hàng], rowGap }] — overhead = phần cố định của khối (băng tiêu đề,
 * viền, đệm; ngày không có lịch: rows rỗng, overhead = cả khối). sectionGap = khoảng cách giữa 2 khối.
 * Quy tắc: ngày vừa phần còn lại -> xếp tiếp; vừa 1 trang -> sang trang mới (KHÔNG cắt đôi); dài hơn 1 trang
 * -> cắt theo hàng, phần sau ghi "(tiếp)".
 * Trả: [[{ key, from, to, cont }]] — from/to là chỉ số HÀNG (to không tính).
 */
export function packWeekPages(days, avail, sectionGap = 0) {
  const pages = [];
  let cur = [], used = 0;
  const flush = () => { if (cur.length) { pages.push(cur); cur = []; used = 0; } };
  const blockH = (d, a, b) => d.overhead + d.rows.slice(a, b).reduce((s, h) => s + h, 0) + Math.max(0, b - a - 1) * (d.rowGap || 0);
  const room = () => avail - used - (cur.length ? sectionGap : 0);
  const put = (d, a, b) => { used += (cur.length ? sectionGap : 0) + blockH(d, a, b); cur.push({ key: d.key, from: a, to: b, cont: a > 0 }); };
  for (const d of days || []) {
    const n = d.rows.length;
    const whole = blockH(d, 0, n);
    if (whole <= room() + 0.5) { put(d, 0, n); continue; }
    if (whole <= avail + 0.5 || n === 0) { flush(); put(d, 0, n); continue; }
    let a = 0;
    while (a < n) {
      let b = a;
      while (b < n && blockH(d, a, b + 1) <= room() + 0.5) b++;
      if (b === a) {
        if (cur.length) { flush(); continue; } // trang đang dở không đủ chỗ cho 1 hàng -> trang mới
        b = a + 1; // 1 hàng cao hơn cả trang -> đứng riêng
      }
      put(d, a, b);
      a = b;
      if (a < n) flush();
    }
  }
  flush();
  // Trang CHỈ toàn ngày không có lịch (vd Chủ nhật trống bị đẩy sang trang cuối) -> bỏ, đỡ chiếu trang trống
  const rowsOf = Object.fromEntries((days || []).map((d) => [d.key, d.rows.length]));
  const useful = pages.filter((p) => p.some((s) => rowsOf[s.key] > 0));
  return useful.length ? useful : pages.length ? [pages[0]] : [[]];
}

// Lịch nào được đưa lên màn hình công cộng
export const tvVisible = (e, includePending) =>
  e.status === 'da_duyet' || e.status === 'da_dieu_chinh' || (includePending && e.status === 'cho_duyet');

// Giờ viết kiểu lịch công tác: 07h30' (như mẫu trình chiếu LICH_TUAN.pptx)
export const tvHour = (t) => { const s = fmtTime(t); return s ? `${s.replace(':', 'h')}'` : ''; };
const timeLabel = (e) => {
  if (e.session === 'gio') return `${tvHour(e.start_time)}${e.end_time ? ' – ' + tvHour(e.end_time) : ''}`;
  return e.session === 'sang' ? 'Sáng' : e.session === 'chieu' ? 'Chiều' : 'Cả ngày';
};
// Buổi để xếp khối Sáng / Chiều ở Lịch ngày
export const halfOf = (e) => {
  if (e.session === 'chieu') return 'chieu';
  if (e.session === 'gio') return (e.start_time || '08:00') < '12:00' ? 'sang' : 'chieu';
  return 'sang'; // sang + ca_ngay
};

// Lịch TRỰC (trực lãnh đạo Văn phòng / trực cơ quan cuối tuần) -> Lịch tuần gom vào khung "TRỰC" riêng
const DUTY_RE = /^\s*trực\s+(lãnh đạo|cơ quan|văn phòng)/i;
export const isDutyContent = (content) => DUTY_RE.test((content || '').normalize('NFC'));

// ===================== RÚT GỌN cho màn hình (để cỡ chữ to nhất) =====================
export const TV_SUMMARY_MAX = 90; // số ký tự tối đa của Nội dung trên thẻ

/**
 * Tóm tắt nội dung dài: giữ các VẾ đầu (ngăn bởi ";") còn vừa giới hạn; vế đầu đã quá dài thì cắt ở ranh giới
 * từ (ưu tiên dấu phẩy gần cuối). Có cắt -> thêm "…". Ngắn hơn giới hạn -> giữ nguyên.
 */
export function tvSummarize(text, max = TV_SUMMARY_MAX) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!max || s.length <= max) return s;
  const tidy = (x) => x.replace(/[;,.:\s–-]+$/, '') + '…';
  let out = '';
  for (const p of s.split(';').map((x) => x.trim()).filter(Boolean)) {
    if ((out ? out.length + 2 : 0) + p.length > max) break;
    out += (out ? '; ' : '') + p;
  }
  if (out.length >= 20) return tidy(out);
  const cut = s.slice(0, max + 1);
  const comma = cut.lastIndexOf(', '), space = cut.lastIndexOf(' ');
  return tidy(s.slice(0, comma >= max * 0.6 ? comma : space > 0 ? space : max));
}

/**
 * Thành phần CHỦ CHỐT của 1 lịch: tên nhóm/đơn vị (chung nhất) nếu lịch nhập theo nhóm; không thì LÃNH ĐẠO CAO NHẤT
 * (STT nhỏ nhất): 1 người -> "Đ/c Họ tên, chức danh chính" (vế cuối của chức vụ); nhiều người -> "… và N đ/c khác".
 * Lịch gộp TỪ 3 NHÓM trở lên -> nhóm cao nhất (Thường trực > Đoàn ĐBQH > nhóm đầu) + "và các thành phần khác".
 * Dòng lãnh đạo là TÊN ĐƠN VỊ (vd "Ban Pháp chế") thì không thêm "Đ/c".
 */
const ORG_NAME_RE = /^(ban|văn phòng|đoàn|thường trực|lãnh đạo|phòng|tổ)\s/i;
export function tvMainWho(groupLabel, leaderList) {
  if (groupLabel) {
    const parts = String(groupLabel).split(';').map((x) => x.trim()).filter(Boolean);
    if (parts.length < 3) return parts.join('; ');
    const top = parts.find((p) => /thường trực/i.test(p)) || parts.find((p) => /đoàn/i.test(p)) || parts[0];
    return `${top} và các thành phần khác`;
  }
  const ls = (leaderList || []).filter((l) => l?.full_name).sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
  if (!ls.length) return '';
  const org = ORG_NAME_RE.test(ls[0].full_name.normalize('NFC'));
  const name = org ? ls[0].full_name : `Đ/c ${ls[0].full_name}`;
  if (ls.length > 1) return `${name} và ${ls.length - 1} ${org ? 'đơn vị' : 'đ/c'} khác`;
  const role = org ? '' : String(ls[0].position || '').split(',').pop().trim();
  return `${name}${role ? ', ' + role : ''}`;
}

/** Các thẻ lịch của MỘT ngày: lọc, sắp theo ưu tiên lãnh đạo, gộp mục trùng (nhiều lãnh đạo -> 1 thẻ). */
export function tvCardsForDay(entries, leaders, dateISO, { includePending = false, full = false } = {}) {
  const byId = Object.fromEntries((leaders || []).map((l) => [l.id, l]));
  const sorter = makeEntrySorter(leaders);
  const list = (entries || []).filter((e) => e.date === dateISO && tvVisible(e, includePending)).sort(sorter);
  const map = new Map();
  const out = [];
  for (const e of list) {
    const key = `${e.content}|${e.session}|${e.start_time || ''}|${(e.location || '').trim().toLowerCase()}`;
    const m = map.get(key);
    if (!m) {
      const card = {
        key: e.id,
        half: halfOf(e),
        allDay: e.session === 'ca_ngay',
        time: timeLabel(e),
        content: (e.content || '').trim(),
        location: e.at_office ? '' : (e.location || '').trim(),
        atOffice: !!e.at_office,
        duty: isDutyContent(e.content),
        groupLabel: e.group_label || '',
        leaderIds: [e.leader_id],
        participants: e.participants ? [e.participants.trim()] : [],
        pending: e.status === 'cho_duyet',
        note: e.status === 'da_dieu_chinh' ? (e.review_note || '') : '',
      };
      map.set(key, card); out.push(card);
    } else {
      if (!m.leaderIds.includes(e.leader_id)) m.leaderIds.push(e.leader_id);
      if (e.participants && !m.participants.includes(e.participants.trim())) m.participants.push(e.participants.trim());
      if (e.status === 'cho_duyet') m.pending = true;
    }
  }
  return out.map((c) => ({
    ...c,
    // brief = bản RÚT GỌN (mặc định): nội dung tóm tắt + chỉ thành phần chủ chốt (main)
    brief: !full,
    contentFull: c.content,
    content: full ? c.content : tvSummarize(c.content),
    main: tvMainWho(c.groupLabel, c.leaderIds.map((id) => byId[id])),
    who: c.groupLabel || c.leaderIds.map((id) => byId[id]?.full_name).filter(Boolean).join('; '),
    // "Đ/c Họ tên, chức vụ" — dùng cho khung TRỰC
    whoFull: c.groupLabel || c.leaderIds.map((id) => byId[id]).filter((l) => l?.full_name)
      .map((l) => `Đ/c ${l.full_name}${l.position ? ', ' + l.position : ''}`).join('; '),
    participants: c.participants.join('; '),
  }));
}

/** Lịch ngày: { morning, afternoon } */
export function tvDay(entries, leaders, date, opts) {
  const cards = tvCardsForDay(entries, leaders, toISODate(date), opts);
  return { morning: cards.filter((c) => c.half === 'sang'), afternoon: cards.filter((c) => c.half === 'chieu') };
}

// Ước lượng "độ cao" 1 thẻ Lịch ngày theo số dòng chữ (nhãn giờ + nội dung + địa điểm + thành phần) — chỉ để CÂN 2 bên
const cardWeight = (c) => 1
  + Math.ceil(((c.content || '').length || 1) / 26) * 1.3
  + (c.atOffice ? 1.2 : c.location ? Math.ceil((c.location.length + 10) / 32) : 0)
  + (c.main ? Math.ceil((c.main.length + 12) / 32) : 0);

/**
 * PHÂN LỊCH "CẢ NGÀY" SANG CẢ 2 BÊN của Lịch ngày: lịch cả ngày vốn nằm hết bên Sáng -> chuyển bớt các lịch cả ngày
 * Ở CUỐI (ưu tiên thấp hơn) sang đầu bên Chiều cho 2 bên cân nhau (thẻ vẫn mang nhãn "Cả ngày"). Lịch buổi sáng / có
 * giờ giữ nguyên bên của mình. Trả các PHƯƠNG ÁN { moved, morning, afternoon }: đầu tiên là phương án cân nhất, sau đó
 * là chuyển ít hơn / nhiều hơn `spread` thẻ — màn hình đo thật rồi chọn phương án cho cỡ chữ lớn nhất.
 */
export function tvDaySplits(day, spread = 1) {
  const idx = day.morning.map((c, i) => (c.allDay ? i : -1)).filter((i) => i >= 0);
  const make = (m) => {
    const moved = new Set(idx.slice(idx.length - m));
    return {
      moved: m,
      morning: day.morning.filter((_, i) => !moved.has(i)),
      afternoon: [...day.morning.filter((_, i) => moved.has(i)), ...day.afternoon],
    };
  };
  if (!idx.length) return [make(0)];
  const W = (list) => list.reduce((s, c) => s + cardWeight(c), 0);
  let best = 0, bestGap = Infinity;
  for (let m = 0; m <= idx.length; m++) {
    const v = make(m), gap = Math.abs(W(v.morning) - W(v.afternoon));
    if (gap < bestGap - 1e-9) { best = m; bestGap = gap; }
  }
  const order = [best];
  for (let d = 1; d <= spread; d++) {
    if (best - d >= 0) order.push(best - d);
    if (best + d <= idx.length) order.push(best + d);
  }
  return order.map(make);
}

/** Lịch tuần (gọn): các ngày của tuần đang hiển thị (T2–CN; cuối tuần thì 9 ngày như Lịch tuần). */
export function tvWeek(entries, leaders, today, opts) {
  return displayWeekDays(today, today).map((d) => ({ date: d, iso: toISODate(d), cards: tvCardsForDay(entries, leaders, toISODate(d), opts) }));
}

/**
 * Các KHỐI của Lịch tuần trên màn hình: mỗi ngày 1 khối (alt = xen kẽ màu nền/tiêu đề như mẫu); các lịch TRỰC
 * được tách khỏi ngày và gom vào 1 khối cuối { iso: 'truc', duty: { title, range }, cards: [{ key, label, text }] }.
 */
export function tvWeekSections(week) {
  const lines = [];
  const days = (week || []).map((d, i) => {
    const rest = [];
    for (const c of d.cards) {
      if (c.duty) lines.push({ key: c.key, iso: d.iso, date: d.date, title: c.content, label: `${dayName(d.date)}, ngày ${fmtDM(d.date)}`, text: c.whoFull || c.who || c.content });
      else rest.push(c);
    }
    return { ...d, cards: rest, alt: i % 2 === 1 };
  });
  if (!lines.length) return days;
  const a = lines[0], b = lines[lines.length - 1];
  const range = a.iso === b.iso ? fmtDM(a.date) : `${fmtDM(a.date)} – ${fmtDM(b.date)}`;
  return [...days, { iso: 'truc', duty: { title: a.title, range }, cards: lines.map(({ key, label, text }) => ({ key, label, text })) }];
}

/** Thành phần nhập nhiều dòng gạch đầu dòng ("- Đ/c A\n- Đ/c B") -> 1 đoạn "Đ/c A; Đ/c B" cho gọn thẻ. */
export function tvTidyList(text) {
  const parts = String(text || '').split(/\r?\n/).map((p) => p.trim().replace(/^[-–•+*]\s*/, '')).filter(Boolean);
  if (parts.length <= 1) return parts[0] || '';
  return parts.map((p, i) => (i < parts.length - 1 ? p.replace(/[;,.]\s*$/, '') : p)).join('; ');
}

/** Tiêu đề ngày kiểu mẫu trình chiếu: "Thứ 2 (07/12)", "Chủ nhật (13/12)". */
export const tvDayTitle = (date) => `${date.getDay() === 0 ? 'Chủ nhật' : 'Thứ ' + (date.getDay() + 1)} (${fmtDM(date)})`;

/** Số tuần (ISO) của tuần đang chiếu = tuần của ngày Thứ Hai đầu tiên trong các ngày hiển thị. */
export function tvWeekNumber(today) {
  const days = displayWeekDays(today, today);
  return getISOWeek(days.find((d) => d.getDay() === 1) || days[0]);
}

// Khoảng ngày cần nạp: phủ tuần hiển thị (gồm cả hôm nay)
export function tvFetchRange(today) {
  const days = displayWeekDays(today, today);
  return { from: toISODate(days[0]), to: toISODate(days[days.length - 1]) };
}

// Năm âm lịch theo Can Chi
const CAN = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
const CHI = ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'];
export const canChiYear = (y) => `${CAN[y % 10]} ${CHI[y % 12]}`;
export function lunarLabel(date) {
  const l = solarToLunar(date);
  return `${String(l.day).padStart(2, '0')}/${String(l.month).padStart(2, '0')}${l.leap ? ' (nhuận)' : ''} năm ${canChiYear(l.year)}`;
}

/** Tốc độ cuộn thực tế (px/giây) theo chiều cao màn hình: cấu hình tính cho màn 1080 điểm ảnh. */
export const scaledSpeed = (speed, viewportHeight) => speed * Math.max(0.4, (viewportHeight || 1080) / 1080);

// ===================== LỊCH NGÀY VỪA 1 KHUNG HÌNH (kiểu cuộn mặc định) =====================
/** Giới hạn cỡ chữ (hệ số so với cỡ chuẩn) và số cột tối đa của Lịch ngày. */
export const TV_FIT = { minScale: 0.55, maxScale: 2.25, maxCols: 5 };

/**
 * Các cách chia cột [cột Sáng, cột Chiều] để thử: tổng 2..maxCols cột, mỗi buổi ít nhất 1 cột và không
 * nhiều cột hơn số thẻ của buổi đó (buổi nhiều lịch được nhiều cột hơn). Xếp từ ít cột tới nhiều cột.
 */
export function dayLayoutCandidates(nMorning, nAfternoon, maxCols = TV_FIT.maxCols) {
  const capM = Math.max(1, nMorning), capA = Math.max(1, nAfternoon);
  const out = [];
  for (let k = 2; k <= maxCols; k++) {
    for (let m = 1; m < k; m++) if (m <= capM && k - m <= capA) out.push([m, k - m]);
  }
  return out.length ? out : [[1, 1]];
}

/**
 * Dò cỡ chữ LỚN NHẤT để nội dung vừa chiều cao `avail`. heightAt(scale) -> chiều cao đo được.
 * Trả { scale, fits, height }: vừa ở cỡ tối đa -> tối đa; không vừa cả ở cỡ tối thiểu -> fits=false.
 */
export function fitScale(heightAt, avail, { min = TV_FIT.minScale, max = TV_FIT.maxScale, steps = 12 } = {}) {
  const hMax = heightAt(max);
  if (hMax <= avail) return { scale: max, fits: true, height: hMax };
  const hMin = heightAt(min);
  if (hMin > avail) return { scale: min, fits: false, height: hMin };
  let lo = min, hi = max, hLo = hMin;
  for (let i = 0; i < steps; i++) {
    const mid = (lo + hi) / 2;
    const h = heightAt(mid);
    if (h <= avail) { lo = mid; hLo = h; } else hi = mid;
  }
  return { scale: lo, fits: true, height: hLo };
}

/**
 * Chọn bố cục tốt nhất: ưu tiên bố cục vừa khung; trong số đó cỡ chữ LỚN nhất (hơn ≥3% mới tính là hơn,
 * ngang nhau thì ít cột hơn — dễ đọc). Không bố cục nào vừa -> chọn cái thấp nhất (ít phải cuộn nhất).
 */
export function pickDayLayout(results) {
  const cols = (r) => r.cols[0] + r.cols[1];
  return results.reduce((best, r) => {
    if (!best) return r;
    if (r.fits !== best.fits) return r.fits ? r : best;
    if (!r.fits) return r.height < best.height ? r : best;
    if (r.scale > best.scale * 1.03) return r;
    if (r.scale >= best.scale / 1.03 && cols(r) < cols(best)) return r;
    return best;
  }, null);
}
