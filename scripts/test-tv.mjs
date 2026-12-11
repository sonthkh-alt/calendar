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
eq('mặc định (kiểu cuộn chậm)', T.tvConfigFromSearch(''), { dayMinutes: 3, speed: 22, refreshMinutes: 60, pauseSeconds: 5, includePending: false, full: false, style: 'scroll', slideSeconds: 12, perCardSeconds: 3 });
eq('?ngay=3&tocdo=15&lammoi=30&dung=5&cho=1', T.tvConfigFromSearch('?ngay=3&tocdo=15&lammoi=30&dung=5&cho=1'), { dayMinutes: 3, speed: 15, refreshMinutes: 30, pauseSeconds: 5, includePending: true, full: false, style: 'scroll', slideSeconds: 12, perCardSeconds: 3 });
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
eq('Sáng: theo giờ trước 12h + cả ngày, xếp theo STT lãnh đạo', day.morning.map((c) => c.time), ["07h30' – 11h00'", 'Cả ngày']);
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

console.log('\n[3b] Giao diện theo mẫu trình chiếu: tiêu đề ngày, số tuần, khối TRỰC');
eq('tiêu đề ngày: Thứ 2 (07/12), Chủ nhật (13/12)', [T.tvDayTitle(new Date(2026, 11, 7)), T.tvDayTitle(new Date(2026, 11, 12)), T.tvDayTitle(new Date(2026, 11, 13))], ['Thứ 2 (07/12)', 'Thứ 7 (12/12)', 'Chủ nhật (13/12)']);
eq('số tuần: thứ Sáu 11/12/2026 -> tuần 50; Chủ nhật 13/12 -> tuần kế (51)', [T.tvWeekNumber(new Date(2026, 11, 11)), T.tvWeekNumber(new Date(2026, 11, 13))], [50, 51]);
eq('giờ kiểu lịch công tác', [T.tvHour('13:30:00'), T.tvHour(null)], ["13h30'", '']);
eq('nhận lịch trực', ['Trực lãnh đạo Văn phòng', 'trực cơ quan', 'Trực tiếp công dân', 'Dự họp'].map(T.isDutyContent), [true, true, false, false]);
const vp = [{ id: 'long', full_name: 'Trần Mạnh Long', position: 'Phó Chánh Văn phòng', sort_order: 20 }, { id: 'manh', full_name: 'Lê Văn Mạnh', position: 'Phó Chánh Văn phòng', sort_order: 21 }];
const dutyEntries = [
  { id: 'a', date: '2026-12-11', session: 'sang', leader_id: 'long', content: 'Họp giao ban', location: 'Trụ sở', status: 'da_duyet' },
  { id: 'b', date: '2026-12-12', session: 'ca_ngay', leader_id: 'long', content: 'Trực lãnh đạo Văn phòng', at_office: true, status: 'da_duyet' },
  { id: 'c', date: '2026-12-13', session: 'ca_ngay', leader_id: 'manh', content: 'Trực lãnh đạo Văn phòng', at_office: true, status: 'da_duyet' },
];
const secs = T.tvWeekSections(T.tvWeek(dutyEntries, vp, new Date(2026, 11, 11)));
eq('khối tuần: 7 ngày xen kẽ màu + 1 khối trực ở cuối', [secs.length, secs.slice(0, 3).map((s) => s.alt), secs[7].iso], [8, [false, true, false], 'truc']);
eq('lịch trực tách khỏi ngày', [secs[4].cards.map((c) => c.content), secs[5].cards.length, secs[6].cards.length], [['Họp giao ban'], 0, 0]);
eq('khung trực: tiêu đề + khoảng ngày + từng dòng', [secs[7].duty, secs[7].cards.map((l) => l.label + ': ' + l.text)],
  [{ title: 'Trực lãnh đạo Văn phòng', range: '12/12 – 13/12' }, ['Thứ Bảy, ngày 12/12: Đ/c Trần Mạnh Long, Phó Chánh Văn phòng', 'Chủ Nhật, ngày 13/12: Đ/c Lê Văn Mạnh, Phó Chánh Văn phòng']]);
eq('thành phần nhiều dòng gạch đầu dòng -> 1 đoạn', [T.tvTidyList('- Đ/c A, PCT;\n- Đ/c B\n\n- Các đ/c Trưởng Ban.'), T.tvTidyList('- Đ/c A'), T.tvTidyList('Đ/c A; Đ/c B'), T.tvTidyList(null)], ['Đ/c A, PCT; Đ/c B; Các đ/c Trưởng Ban.', 'Đ/c A', 'Đ/c A; Đ/c B', '']);
eq('không có lịch trực -> không có khối trực', T.tvWeekSections(T.tvWeek(entries, leaders, new Date(2026, 11, 7))).length, 7);

console.log('\n[3c] Rút gọn để chữ to nhất');
eq('?daydu=1 -> hiện đầy đủ', [T.tvConfigFromSearch('?daydu=1').full, T.tvConfigFromSearch('').full], [true, false]);
eq('nội dung ngắn giữ nguyên', T.tvSummarize('Dự Hội nghị Ban Thường vụ Tỉnh ủy'), 'Dự Hội nghị Ban Thường vụ Tỉnh ủy');
const longA = 'Xử lý văn bản đến; tham mưu các nội dung theo phân công; tổng hợp báo cáo kết quả giám sát 06 tháng cuối năm của 2 Đoàn giám sát của Thường trực HĐND tỉnh';
eq('nội dung dài: giữ các vế đầu còn vừa', T.tvSummarize(longA), 'Xử lý văn bản đến; tham mưu các nội dung theo phân công…');
const longB = 'Thẩm tra các tờ trình, dự thảo nghị quyết trình kỳ họp thường lệ cuối năm 2026; Họp Ban thẩm tra các dự thảo nghị quyết trình kỳ họp thường lệ cuối năm';
eq('nội dung dài: vế đầu vừa giới hạn', T.tvSummarize(longB), 'Thẩm tra các tờ trình, dự thảo nghị quyết trình kỳ họp thường lệ cuối năm 2026…');
const longC = 'Làm việc với các sở, ngành, các đơn vị liên quan đến thẩm tra các dự thảo nghị quyết trình tại kỳ họp thường lệ cuối năm 2026 của Hội đồng nhân dân tỉnh';
const sumC = T.tvSummarize(longC);
eq('nội dung dài không có ";": cắt ở ranh giới từ, không quá giới hạn', [sumC.length <= 91, sumC.endsWith('…'), longC.startsWith(sumC.slice(0, -1)), /\s…$/.test(sumC)], [true, true, true, false]);
const P = (id, full_name, position, sort_order) => ({ id, full_name, position, sort_order });
eq('thành phần chủ chốt: tên nhóm (chung nhất)', T.tvMainWho('Thường trực HĐND tỉnh', [P(1, 'Lê Tiến Lam', 'PCT', 1)]), 'Thường trực HĐND tỉnh');
eq('thành phần chủ chốt: 1 lãnh đạo -> tên + chức danh chính', T.tvMainWho('', [P(1, 'Lương Thị Hoa', 'Tỉnh ủy viên, Phó Trưởng Đoàn ĐBQH tỉnh', 3)]), 'Đ/c Lương Thị Hoa, Phó Trưởng Đoàn ĐBQH tỉnh');
eq('thành phần chủ chốt: nhiều người -> lãnh đạo cao nhất + số còn lại', T.tvMainWho('', [P(2, 'Lê Thị Hương', 'Phó Trưởng Ban', 8), P(1, 'Nguyễn Quốc Hải', 'Trưởng Ban', 7), undefined, P(3, 'Nguyễn Hữu Long', '', 9)]), 'Đ/c Nguyễn Quốc Hải và 2 đ/c khác');
eq('thành phần chủ chốt: gộp từ 3 nhóm -> nhóm cao nhất + các thành phần khác', [T.tvMainWho('Lãnh đạo các Ban HĐND tỉnh; Thường trực HĐND tỉnh; Lãnh đạo Văn phòng'), T.tvMainWho('Thường trực HĐND tỉnh; Lãnh đạo Văn phòng')], ['Thường trực HĐND tỉnh và các thành phần khác', 'Thường trực HĐND tỉnh; Lãnh đạo Văn phòng']);
eq('thành phần chủ chốt: dòng là tên đơn vị -> không thêm Đ/c', [T.tvMainWho('', [P(1, 'Ban Pháp chế', '', 7)]), T.tvMainWho('', [P(1, 'Ban Pháp chế', '', 7), P(2, 'Ban Dân tộc', '', 9)])], ['Ban Pháp chế', 'Ban Pháp chế và 1 đơn vị khác']);
const briefDay = T.tvDay([{ id: 'x', date: D, session: 'sang', leader_id: 'th', content: longA, at_office: true, status: 'da_duyet' }], leaders, new Date(2026, 11, 7));
eq('thẻ mặc định: rút gọn + giữ bản đầy đủ', [briefDay.morning[0].brief, briefDay.morning[0].content, briefDay.morning[0].contentFull === longA, briefDay.morning[0].main], [true, 'Xử lý văn bản đến; tham mưu các nội dung theo phân công…', true, 'Đ/c Lương Tiến Thành']);
eq('thẻ ?daydu=1: nguyên văn', T.tvDay([{ id: 'x', date: D, session: 'sang', leader_id: 'th', content: longA, status: 'da_duyet' }], leaders, new Date(2026, 11, 7), { full: true }).morning.map((c) => [c.brief, c.content === longA]), [[false, true]]);

console.log('\n[3d] Phân lịch CẢ NGÀY sang cả 2 bên');
const C = (key, allDay, content = 'Dự họp', o = {}) => ({ key, allDay, content, location: 'Hội trường', main: 'Ban', ...o });
const keys = (v) => [v.moved, v.morning.map((c) => c.key).join(''), v.afternoon.map((c) => c.key).join('')];
eq('thẻ có cờ allDay', T.tvDay([{ id: 'a', date: D, session: 'ca_ngay', leader_id: 'th', content: 'A', status: 'da_duyet' }, { id: 'b', date: D, session: 'sang', leader_id: 'th', content: 'B', status: 'da_duyet' }], leaders, new Date(2026, 11, 7)).morning.map((c) => [c.content, c.allDay]), [['A', true], ['B', false]]);
const sp6 = T.tvDaySplits({ morning: [C('a', false), C('b', true), C('c', true), C('d', true), C('e', true), C('f', true)], afternoon: [C('z', false)] });
eq('6 sáng (5 cả ngày) | 1 chiều: chuyển các lịch cả ngày ở CUỐI sang đầu bên Chiều cho cân', keys(sp6[0]), [2, 'abcd', 'efz']);
eq('kèm phương án chuyển ít hơn / nhiều hơn 1 thẻ', sp6.slice(1).map((v) => v.moved), [1, 3]);
eq('lịch buổi sáng / có giờ không bị chuyển', T.tvDaySplits({ morning: [C('a', false), C('b', false), C('c', false)], afternoon: [] }).map(keys), [[0, 'abc', '']]);
eq('chỉ 1 lịch cả ngày: để nguyên bên Sáng', keys(T.tvDaySplits({ morning: [C('a', true)], afternoon: [] })[0]), [0, 'a', '']);
eq('2 lịch cả ngày, chiều trống: mỗi bên 1', keys(T.tvDaySplits({ morning: [C('a', true), C('b', true)], afternoon: [] })[0]), [1, 'a', 'b']);
eq('chiều đã nhiều hơn: không chuyển', keys(T.tvDaySplits({ morning: [C('a', true)], afternoon: [C('y', false), C('z', false)] })[0]), [0, 'a', 'yz']);
eq('cân theo độ dài nội dung, không chỉ số thẻ', keys(T.tvDaySplits({ morning: [C('a', true, 'Nội dung rất dài '.repeat(5)), C('b', true), C('c', true)], afternoon: [] })[0]), [2, 'a', 'bc']);

console.log('\n[4] Chia trang slide');
const cfg = T.tvConfigFromSearch('');
eq('thời gian trang: 12s + 3s/thẻ, trần 90s', [T.slideDurationMs(0, cfg), T.slideDurationMs(5, cfg), T.slideDurationMs(40, cfg)], [12000, 27000, 90000]);
eq('?trang=120 lớn hơn trần -> theo trang', T.slideDurationMs(10, { slideSeconds: 120, perCardSeconds: 3 }), 120000);
eq('cột: xếp vừa trang, có khoảng cách', T.packColumn([100, 100, 100, 100], 300, 10), [[0, 1], [2, 3]]);
eq('cột: vừa khít (100+10+100+10+100=320)', T.packColumn([100, 100, 100], 320, 10), [[0, 1, 2]]);
eq('cột: thẻ cao hơn trang đứng riêng', T.packColumn([50, 500, 50], 300, 0), [[0], [1], [2]]);
eq('ngày: số trang = cột dài hơn', T.packDayPages({ morning: [200, 200, 200], afternoon: [100] }, 450, 10), [{ morning: [0, 1], afternoon: [0] }, { morning: [2], afternoon: [] }]);
eq('ngày trống -> 1 trang rỗng', T.packDayPages({}, 400, 10), [{ morning: [], afternoon: [] }]);
eq('hàng lưới 2 cột (Lịch tuần)', T.rowHeights([80, 120, 90], 2), [120, 90]);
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
eq('dò cỡ: ít nội dung -> cỡ tối đa', T.fitScale(H(100), 800), { scale: 2.25, fits: true, height: 506.25 });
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
