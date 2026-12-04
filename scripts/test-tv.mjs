// Kiểm chứng dữ liệu TRÌNH CHIẾU màn hình LED (src/lib/tvDisplay.js): cấu hình qua đường link,
// lọc lịch công khai, gộp nhiều lãnh đạo, chia Sáng/Chiều, tuần hiển thị, âm lịch Can Chi.
import { createRequire } from 'module';
import { build } from 'esbuild';
import { unlinkSync } from 'fs';

const require = createRequire(import.meta.url);
const out = 'scripts/.tvDisplay.cjs';
await build({ entryPoints: ['src/lib/tvDisplay.js'], bundle: true, format: 'cjs', platform: 'node', outfile: out, logLevel: 'silent' });
const T = require('./.tvDisplay.cjs');

let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) { pass++; console.log('  ✓', name); } else { fail++; console.log('  ✗', name, `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
};

console.log('\n[1] Cấu hình qua đường link');
eq('mặc định', T.tvConfigFromSearch(''), { dayMinutes: 5, speed: 22, refreshMinutes: 60, pauseSeconds: 10, includePending: false });
eq('?ngay=3&tocdo=15&lammoi=30&dung=5&cho=1', T.tvConfigFromSearch('?ngay=3&tocdo=15&lammoi=30&dung=5&cho=1'), { dayMinutes: 3, speed: 15, refreshMinutes: 30, pauseSeconds: 5, includePending: true });
eq('giá trị sai -> mặc định', T.tvConfigFromSearch('?ngay=abc&tocdo=0').dayMinutes + T.tvConfigFromSearch('?tocdo=0').speed, 5 + 22);

console.log('\n[2] Thẻ lịch trong ngày');
const leaders = [
  { id: 'lam', full_name: 'Lê Tiến Lam', sort_order: 1 },
  { id: 'th', full_name: 'Lương Tiến Thành', sort_order: 7 },
  { id: 'ch', full_name: 'Cầm Bá Chái', sort_order: 8 },
];
const D = '2026-12-07';
const entries = [
  { id: 1, date: D, session: 'chieu', leader_id: 'th', content: 'Khảo sát', location: 'Xã A', status: 'da_duyet', participants: 'Đ/c Thành' },
  { id: 2, date: D, session: 'chieu', leader_id: 'ch', content: 'Khảo sát', location: 'xã a ', status: 'da_duyet', participants: 'Đ/c Chái' },
  { id: 3, date: D, session: 'gio', start_time: '07:30:00', end_time: '11:00:00', leader_id: 'lam', content: 'Dự hội nghị', location: 'Tỉnh ủy', status: 'da_dieu_chinh', review_note: 'Đổi giờ' },
  { id: 4, date: D, session: 'sang', leader_id: 'th', content: 'Chờ duyệt', location: 'X', status: 'cho_duyet' },
  { id: 5, date: D, session: 'sang', leader_id: 'th', content: 'Bị từ chối', location: 'X', status: 'tu_choi' },
  { id: 6, date: D, session: 'ca_ngay', leader_id: 'ch', content: 'Nghiên cứu tài liệu', at_office: true, status: 'da_duyet' },
  { id: 7, date: '2026-12-08', session: 'sang', leader_id: 'lam', content: 'Ngày khác', location: 'Y', status: 'da_duyet' },
];
const day = T.tvDay(entries, leaders, new Date(2026, 11, 7));
eq('mặc định chỉ lịch đã duyệt/đã điều chỉnh, bỏ chờ duyệt + từ chối', [...day.morning, ...day.afternoon].map((c) => c.content), ['Dự hội nghị', 'Nghiên cứu tài liệu', 'Khảo sát']);
eq('Sáng: theo giờ trước 12h + cả ngày, xếp theo STT lãnh đạo', day.morning.map((c) => c.time), ['07:30 – 11:00', 'Cả ngày']);
eq('gộp 2 lãnh đạo cùng nội dung/buổi/địa điểm -> 1 thẻ', [day.afternoon.length, day.afternoon[0].who, day.afternoon[0].participants], [1, 'Lương Tiến Thành; Cầm Bá Chái', 'Đ/c Thành; Đ/c Chái']);
eq('tại cơ quan: không địa điểm', [day.morning[1].atOffice, day.morning[1].location], [true, '']);
eq('ghi chú điều chỉnh', day.morning[0].note, 'Đổi giờ');
const dayP = T.tvDay(entries, leaders, new Date(2026, 11, 7), { includePending: true });
eq('?cho=1 -> có lịch chờ duyệt (đánh dấu)', dayP.morning.filter((c) => c.pending).map((c) => c.content), ['Chờ duyệt']);

console.log('\n[3] Tuần + khoảng nạp + âm lịch');
eq('thứ Sáu -> tuần 7 ngày T2–CN', T.tvWeek([], leaders, new Date(2026, 11, 4)).map((d) => d.iso), ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
eq('Chủ nhật -> 9 ngày (xem trước tuần kế)', T.tvWeek([], leaders, new Date(2026, 11, 6)).length, 9);
eq('khoảng nạp phủ tuần', T.tvFetchRange(new Date(2026, 11, 4)), { from: '2026-11-30', to: '2026-12-06' });
eq('Can Chi 2026 = Bính Ngọ, 2025 = Ất Tỵ', [T.canChiYear(2026), T.canChiYear(2025)], ['Bính Ngọ', 'Ất Tỵ']);
eq('âm lịch 04/12/2026', T.lunarLabel(new Date(2026, 11, 4)), '26/10 năm Bính Ngọ');
eq('tốc độ theo chiều cao màn hình (2160 -> gấp đôi)', T.scaledSpeed(22, 2160), 44);

try { unlinkSync(new URL('./.tvDisplay.cjs', import.meta.url)); } catch { /* bỏ qua */ }
console.log(`\n${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
