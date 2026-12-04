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
eq('mặc định (kiểu cuộn chậm)', T.tvConfigFromSearch(''), { dayMinutes: 3, speed: 22, refreshMinutes: 60, pauseSeconds: 5, includePending: false, style: 'scroll', slideSeconds: 12, perCardSeconds: 3 });
eq('?ngay=3&tocdo=15&lammoi=30&dung=5&cho=1', T.tvConfigFromSearch('?ngay=3&tocdo=15&lammoi=30&dung=5&cho=1'), { dayMinutes: 3, speed: 15, refreshMinutes: 30, pauseSeconds: 5, includePending: true, style: 'scroll', slideSeconds: 12, perCardSeconds: 3 });
eq('?kieu=trang&trang=20&giaythe=0 -> slide', (({ style, slideSeconds, perCardSeconds }) => ({ style, slideSeconds, perCardSeconds }))(T.tvConfigFromSearch('?kieu=trang&trang=20&giaythe=0')), { style: 'slide', slideSeconds: 20, perCardSeconds: 0 });
eq('giá trị sai -> mặc định', T.tvConfigFromSearch('?ngay=abc&tocdo=0').dayMinutes + T.tvConfigFromSearch('?tocdo=0').speed, 3 + 22);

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

console.log('\n[4] Chia trang slide');
const cfg = T.tvConfigFromSearch('');
eq('thời gian trang: 12s + 3s/thẻ, trần 90s', [T.slideDurationMs(0, cfg), T.slideDurationMs(5, cfg), T.slideDurationMs(40, cfg)], [12000, 27000, 90000]);
eq('?trang=120 lớn hơn trần -> theo trang', T.slideDurationMs(10, { slideSeconds: 120, perCardSeconds: 3 }), 120000);
eq('cột: xếp vừa trang, có khoảng cách', T.packColumn([100, 100, 100, 100], 300, 10), [[0, 1], [2, 3]]);
eq('cột: vừa khít (100+10+100+10+100=320)', T.packColumn([100, 100, 100], 320, 10), [[0, 1, 2]]);
eq('cột: thẻ cao hơn trang đứng riêng', T.packColumn([50, 500, 50], 300, 0), [[0], [1], [2]]);
eq('ngày: số trang = cột dài hơn', T.packDayPages({ morning: [200, 200, 200], afternoon: [100] }, 450, 10), [{ morning: [0, 1], afternoon: [0] }, { morning: [2], afternoon: [] }]);
eq('ngày trống -> 1 trang rỗng', T.packDayPages({}, 400, 10), [{ morning: [], afternoon: [] }]);
eq('hàng lưới 3 cột = thẻ cao nhất', T.rowHeights([80, 120, 90, 60], 3), [120, 60]);
const W = (key, rows, overhead = 60) => ({ key, overhead, rows, rowGap: 10 });
eq('tuần: ngày ngắn xếp chung trang', T.packWeekPages([W('a', [100]), W('b', [100]), W('c', [], 40)], 600, 20),
  [[{ key: 'a', from: 0, to: 1, cont: false }, { key: 'b', from: 0, to: 1, cont: false }, { key: 'c', from: 0, to: 0, cont: false }]]);
eq('tuần: ngày vừa 1 trang KHÔNG bị cắt đôi -> sang trang mới', T.packWeekPages([W('a', [200]), W('b', [100, 100, 100])], 500, 20).map((p) => p.map((s) => s.key + s.from + '-' + s.to)), [['a0-1'], ['b0-3']]);
eq('tuần: ngày dài hơn 1 trang -> cắt theo hàng, phần sau là (tiếp)', T.packWeekPages([W('a', [150, 150, 150, 150])], 400, 20).map((p) => p.map((s) => [s.from, s.to, s.cont])), [[[0, 2, false]], [[2, 4, true]]]);
eq('tuần: hàng cao hơn cả trang vẫn có trang riêng', T.packWeekPages([W('a', [900, 100])], 400, 20).map((p) => p.map((s) => [s.from, s.to])), [[[0, 1]], [[1, 2]]]);
eq('tuần: trang chỉ toàn ngày trống bị bỏ', T.packWeekPages([W('a', [300]), W('b', [], 120)], 400, 20).map((p) => p.map((s) => s.key)), [['a']]);
eq('tuần: cả tuần không có lịch -> vẫn 1 trang', T.packWeekPages([W('a', [], 300), W('b', [], 300)], 400, 20).map((p) => p.map((s) => s.key)), [['a']]);
eq('tuần rỗng -> 1 trang rỗng', T.packWeekPages([], 400, 20), [[]]);

console.log('\n[5] Lịch ngày vừa 1 khung hình');
eq('chia cột: 6 thẻ sáng, 1 thẻ chiều -> buổi chiều chỉ 1 cột', T.dayLayoutCandidates(6, 1, 4), [[1, 1], [2, 1], [3, 1]]);
eq('chia cột: buổi trống vẫn 1 cột', T.dayLayoutCandidates(0, 0, 5), [[1, 1]]);
eq('chia cột: 3 + 3, tối đa 4 cột', T.dayLayoutCandidates(3, 3, 4), [[1, 1], [1, 2], [2, 1], [1, 3], [2, 2], [3, 1]]);
// chiều cao giả lập: tỉ lệ bậc 2 theo cỡ chữ (chữ to -> xuống dòng nhiều hơn)
const H = (base) => (s) => base * s * s;
eq('dò cỡ: ít nội dung -> cỡ tối đa', T.fitScale(H(100), 800), { scale: 1.5, fits: true, height: 225 });
eq('dò cỡ: quá nhiều -> không vừa ở cỡ tối thiểu', T.fitScale(H(5000), 800).fits, false);
const f = T.fitScale(H(1000), 800);
eq('dò cỡ: lớn nhất mà vẫn vừa (≈√0.8)', [f.fits, f.height <= 800, Math.abs(f.scale - Math.sqrt(0.8)) < 0.01], [true, true, true]);
eq('chọn: cỡ ngang nhau -> ít cột hơn', T.pickDayLayout([{ cols: [1, 1], scale: 1.0, fits: true }, { cols: [2, 1], scale: 1.02, fits: true }]).cols, [1, 1]);
eq('chọn: nhiều cột cho chữ to hơn rõ -> nhiều cột', T.pickDayLayout([{ cols: [1, 1], scale: 0.7, fits: true }, { cols: [2, 1], scale: 1.1, fits: true }]).cols, [2, 1]);
eq('chọn: vừa khung luôn hơn không vừa', T.pickDayLayout([{ cols: [1, 1], scale: 0.55, fits: false, height: 900 }, { cols: [3, 1], scale: 0.6, fits: true }]).cols, [3, 1]);
eq('chọn: đều không vừa -> thấp nhất', T.pickDayLayout([{ cols: [1, 1], scale: 0.55, fits: false, height: 1500 }, { cols: [2, 2], scale: 0.55, fits: false, height: 1100 }]).cols, [2, 2]);

try { unlinkSync(new URL('./.tvDisplay.cjs', import.meta.url)); } catch { /* bỏ qua */ }
console.log(`\n${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
