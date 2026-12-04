// TRÌNH CHIẾU MÀN HÌNH LED (trang /trinh-chieu) — HÀM THUẦN dựng dữ liệu hiển thị + cấu hình.
// Dùng cùng quy tắc sắp xếp / gộp như Lịch tuần (makeEntrySorter + gộp theo nội dung|buổi|giờ|địa điểm).
import { makeEntrySorter } from './constants';
import { toISODate, displayWeekDays, fmtTime, solarToLunar } from './dates';

// ---- Cấu hình (đổi qua tham số trên đường link, không cần sửa mã) ----
//  ?ngay=5     phút hiển thị Lịch ngày trước khi chuyển sang Lịch tuần
//  ?tocdo=22   tốc độ cuộn (điểm ảnh/giây, quy về màn hình cao 1080) — số nhỏ = chậm hơn
//  ?lammoi=60  phút giữa 2 lần nạp lại dữ liệu
//  ?dung=10    giây dừng ở đầu và cuối trang trước/sau khi cuộn
//  ?cho=1      hiện cả lịch CHỜ DUYỆT (mặc định chỉ lịch đã duyệt / đã điều chỉnh)
export const TV_DEFAULTS = { dayMinutes: 5, speed: 22, refreshMinutes: 60, pauseSeconds: 10, includePending: false };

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
  };
}

// Lịch nào được đưa lên màn hình công cộng
export const tvVisible = (e, includePending) =>
  e.status === 'da_duyet' || e.status === 'da_dieu_chinh' || (includePending && e.status === 'cho_duyet');

const timeLabel = (e) => {
  if (e.session === 'gio') return `${fmtTime(e.start_time)}${e.end_time ? ' – ' + fmtTime(e.end_time) : ''}`;
  return e.session === 'sang' ? 'Sáng' : e.session === 'chieu' ? 'Chiều' : 'Cả ngày';
};
// Buổi để xếp khối Sáng / Chiều ở Lịch ngày
export const halfOf = (e) => {
  if (e.session === 'chieu') return 'chieu';
  if (e.session === 'gio') return (e.start_time || '08:00') < '12:00' ? 'sang' : 'chieu';
  return 'sang'; // sang + ca_ngay
};

/** Các thẻ lịch của MỘT ngày: lọc, sắp theo ưu tiên lãnh đạo, gộp mục trùng (nhiều lãnh đạo -> 1 thẻ). */
export function tvCardsForDay(entries, leaders, dateISO, { includePending = false } = {}) {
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
        time: timeLabel(e),
        content: (e.content || '').trim(),
        location: e.at_office ? '' : (e.location || '').trim(),
        atOffice: !!e.at_office,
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
    who: c.groupLabel || c.leaderIds.map((id) => byId[id]?.full_name).filter(Boolean).join('; '),
    participants: c.participants.join('; '),
  }));
}

/** Lịch ngày: { morning, afternoon } */
export function tvDay(entries, leaders, date, opts) {
  const cards = tvCardsForDay(entries, leaders, toISODate(date), opts);
  return { morning: cards.filter((c) => c.half === 'sang'), afternoon: cards.filter((c) => c.half === 'chieu') };
}

/** Lịch tuần (gọn): các ngày của tuần đang hiển thị (T2–CN; cuối tuần thì 9 ngày như Lịch tuần). */
export function tvWeek(entries, leaders, today, opts) {
  return displayWeekDays(today, today).map((d) => ({ date: d, iso: toISODate(d), cards: tvCardsForDay(entries, leaders, toISODate(d), opts) }));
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
