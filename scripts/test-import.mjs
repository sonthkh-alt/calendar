// Kiểm chứng NHẬP LỊCH TỪ FILE (src/lib/scheduleImport.js + scheduleImportFile.js):
// đọc ngày/giờ/lãnh đạo, quyền, trùng lịch; tệp THẬT: Word dựng bằng thư viện docx (cùng mẫu
// "Xuất Word": ô Ngày gộp dọc, ô ngày trống gộp ngang), file mẫu Excel đọc lại, CSV UTF-8.
import { createRequire } from 'module';
import { build } from 'esbuild';

const require = createRequire(import.meta.url);

await build({
  entryPoints: ['src/lib/scheduleImportFile.js'],
  bundle: true, format: 'cjs', platform: 'node',
  outfile: 'scripts/.scheduleImportFile.cjs',
  logLevel: 'silent',
});
await build({
  entryPoints: ['src/lib/scheduleImport.js'],
  bundle: true, format: 'cjs', platform: 'node',
  outfile: 'scripts/.scheduleImport.cjs',
  logLevel: 'silent',
});
const L = require('./.scheduleImport.cjs');
const F = require('./.scheduleImportFile.cjs');
const XLSX = require('xlsx');
const docx = require('docx');

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('  ✓', name); } else { fail++; console.log('  ✗', name, extra); } };
const eq = (name, got, want) => ok(name, JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)} want ${JSON.stringify(want)}`);

const BAN_PC = 'ban-pc', BAN_VH = 'ban-vh';
const leaders = [
  { id: 'lam', full_name: 'Lê Tiến Lam', position: 'PCT TT HĐND tỉnh', leader_type: 'pct', sort_order: 1, active: true },
  { id: 'hai', full_name: 'Nguyễn Quang Hải', position: 'PCT HĐND tỉnh', leader_type: 'pct', sort_order: 2, active: true },
  { id: 'hoa', full_name: 'Lương Thị Hoa', position: 'Phó Trưởng Đoàn', leader_type: 'doan', sort_order: 3, active: true },
  { id: 'long', full_name: 'Trần Mạnh Long', position: 'Trưởng ban Pháp chế', leader_type: 'ban', ban_id: BAN_PC, sort_order: 8, active: true },
  { id: 'tuan', full_name: 'Hoàng Anh Tuấn', position: 'Phó Trưởng ban Pháp chế', leader_type: 'ban', ban_id: BAN_PC, sort_order: 9, active: true },
  { id: 'hao', full_name: 'Ngô Thị Hồng Hảo', position: 'Trưởng ban VH-XH', leader_type: 'ban', ban_id: BAN_VH, sort_order: 6, active: true },
  { id: 'vp', full_name: 'Lãnh đạo Văn phòng', position: '', leader_type: 'vanphong', sort_order: 20, active: true },
  { id: 'old', full_name: 'Cán Bộ Nghỉ Hưu', position: '', leader_type: 'ban', ban_id: BAN_PC, sort_order: 99, active: false },
];
const groups = [
  { id: 'g1', name: 'Thường trực HĐND tỉnh', members: 'Lê Tiến Lam, PCT TT HĐND tỉnh; Nguyễn Quang Hải, PCT HĐND tỉnh' },
  { id: 'g2', name: 'Thường trực Ban Pháp chế', members: 'Trần Mạnh Long, Trưởng ban Pháp chế; Hoàng Anh Tuấn, Phó Trưởng ban Pháp chế' },
];
const cbBan = { id: 'u-ban', role: 'cb_ban', ban_ids: [BAN_PC], full_name: 'Chuyên viên Ban PC' };
const cbTH = { id: 'u-th', role: 'cb_tonghop', full_name: 'Cán bộ tổng hợp' };
const today = new Date(2026, 11, 3); // 03/12/2026

console.log('\n[1] Ngày, giờ, buổi');
eq('dd/mm/yyyy', L.parseDateCell('08/12/2026', today), '2026-12-08');
eq('d/m/yy', L.parseDateCell('8/12/26', today), '2026-12-08');
eq('"Thứ Hai\\n08/12" (không năm -> năm gần hôm nay)', L.parseDateCell('Thứ Hai\n08/12', today), '2026-12-08');
eq('tháng 1 khi đang tháng 12 -> năm sau', L.parseDateCell('05/01', today), '2027-01-05');
eq('"ngày 9 tháng 12 năm 2026"', L.parseDateCell('ngày 9 tháng 12 năm 2026', today), '2026-12-09');
eq('số ngày Excel 46364', L.parseDateCell(46364, today), '2026-12-08');
eq('ISO', L.parseDateCell('2026-12-08', today), '2026-12-08');
eq('ngày sai 31/02', L.parseDateCell('31/02/2026', today), null);
eq('"Sáng"', L.parseTimeCell('Sáng'), { session: 'sang', start_time: null, end_time: null });
eq('"Chiều"', L.parseTimeCell('Chiều'), { session: 'chieu', start_time: null, end_time: null });
eq('"Cả ngày"', L.parseTimeCell('Cả ngày'), { session: 'ca_ngay', start_time: null, end_time: null });
eq('"7h30 - 11h00"', L.parseTimeCell('7h30 - 11h00'), { session: 'gio', start_time: '07:30', end_time: '11:00' });
eq('"14 giờ 30"', L.parseTimeCell('14 giờ 30'), { session: 'gio', start_time: '14:30', end_time: null });
eq('"08:00 - 11:30"', L.parseTimeCell('08:00 - 11:30'), { session: 'gio', start_time: '08:00', end_time: '11:30' });
eq('số Excel 0.3125 -> 07:30', L.parseTimeCell(0.3125), { session: 'gio', start_time: '07:30', end_time: null });
eq('giờ đầu nội dung "8h00: Dự họp"', L.splitLeadingTime('8h00: Dự họp'), { content: 'Dự họp', time: { session: 'gio', start_time: '08:00', end_time: null } });
eq('"- Chiều: Làm việc"', L.splitLeadingTime('- Chiều: Làm việc').time?.session, 'chieu');
eq('nội dung có số ngày không bị cắt', L.splitLeadingTime('Kỳ họp thứ 12 HĐND tỉnh').content, 'Kỳ họp thứ 12 HĐND tỉnh');
ok('ô "x" / "có" / "✓" là có', L.truthy('x') && L.truthy('Có') && L.truthy('✓') && L.truthy(1));
ok('ô trống / "không" là không', !L.truthy('') && !L.truthy('không') && !L.truthy(null));

console.log('\n[2] Nhận diện cột');
const m1 = L.mapColumns(['Ngày', 'Thời gian', 'Nội dung công việc', 'Địa điểm', 'Thành phần']);
eq('mẫu Xuất Word', m1, { date: 0, time: 1, content: 2, location: 3, participants: 4 });
const m2 = L.mapColumns(L.TEMPLATE_HEADERS);
eq('file mẫu đủ 13 cột', Object.keys(m2).length, 13);
ok('file mẫu: Địa điểm xuất phát không lẫn Địa điểm', m2.location === 6 && m2.departure === 11);
ok('file mẫu: Buổi / Từ giờ / Đến giờ', m2.session === 1 && m2.startTime === 2 && m2.endTime === 3);
eq('"Thứ, ngày" + "Đơn vị/Lãnh đạo"', L.mapColumns(['Thứ, ngày', 'Giờ', 'Đơn vị/Lãnh đạo', 'Nội dung']), { date: 0, time: 1, leader: 2, content: 3 });
ok('tìm dòng tiêu đề dưới phần tên văn bản', L.findHeader([['LỊCH CÔNG TÁC TUẦN'], [''], ['Ngày', 'Thời gian', 'Nội dung', 'Địa điểm']])?.index === 2);

console.log('\n[3] Khớp lãnh đạo');
eq('họ tên kèm "Đồng chí" + chức vụ', L.matchLeaders('Đồng chí Trần Mạnh Long, Trưởng ban; Đ/c Hoàng Anh Tuấn', leaders, groups).ids.sort(), ['long', 'tuan']);
eq('không dấu vẫn khớp', L.matchLeaders('tran manh long', leaders, groups).ids, ['long']);
const mg = L.matchLeaders('Thường trực HĐND tỉnh', leaders, groups);
eq('tên nhóm -> các thành viên', mg.ids.sort(), ['hai', 'lam']);
eq('tên nhóm -> group_label', mg.groupNames, ['Thường trực HĐND tỉnh']);
eq('lãnh đạo đã nghỉ (active=false) không khớp', L.matchLeaders('Cán Bộ Nghỉ Hưu', leaders, groups).ids, []);
eq('không khớp một phần họ tên ("Long" lẻ)', L.matchLeaders('Đ/c Long', leaders, groups).ids, []);

console.log('\n[4] Phân tích bảng + kiểm tra (cán bộ Ban Pháp chế)');
const rows = [
  ['LỊCH CÔNG TÁC BAN PHÁP CHẾ'],
  L.TEMPLATE_HEADERS,
  ['08/12/2026', 'Sáng', '', '', 'Trần Mạnh Long', 'Giám sát công tác thi hành án', 'Cục Thi hành án dân sự tỉnh', '', '', '', '', '', ''],
  ['', 'Chiều', '14:00', '16:30', 'Thường trực Ban Pháp chế', 'Làm việc với Công an tỉnh', 'Công an tỉnh', 'Thường trực Ban', '', 'x', '4', '', ''],
  ['09/12/2026', 'Cả ngày', '', '', '', 'Nghiên cứu tài liệu thẩm tra', '', 'Đ/c Hoàng Anh Tuấn', 'x', 'x', '', '', ''],
  ['10/12/2026', 'Sáng', '', '', 'Lê Tiến Lam', 'Dự hội nghị', 'Tỉnh ủy', '', '', '', '', '', ''],
  ['11/12/2026', '', '', '', 'Trần Mạnh Long', 'Tiếp xúc cử tri', '', '', '', '', '', '', ''],
  ['32/12/2026', 'Sáng', '', '', 'Trần Mạnh Long', 'Ngày sai', 'Hội trường', '', '', '', '', '', ''],
  ['12/12/2026', 'Sáng', '', '', 'Nguyễn Văn Không Có', 'Dự lễ', 'Hội trường', '', '', '', '', '', ''],
  ['08/12/2026', 'Sáng', '', '', 'Trần Mạnh Long', 'Giám sát công tác thi hành án', 'Cục Thi hành án dân sự tỉnh', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', '', '', '', '', '', ''],
];
const existing = [
  { id: 'e1', date: '2026-12-09', leader_id: 'tuan', content: 'Nghiên cứu tài liệu thẩm tra', status: 'cho_duyet', session: 'ca_ngay' },
];
const res = L.analyzeTables([[['không phải bảng lịch']], rows], { leaders, groups, profile: cbBan, existing, today });
ok('chọn đúng bảng thứ 2', res.tableIndex === 1 && res.headerRow === 1);
const it = res.items;
eq('8 dòng có nội dung (bỏ dòng trống)', it.length, 8);
eq('dòng 1: ngày + buổi sáng + Long', [it[0].date, it[0].session, it[0].leaderIds, it[0].valid], ['2026-12-08', 'sang', ['long'], true]);
eq('dòng 2: ngày lấy theo dòng trên, theo giờ 14:00–16:30', [it[1].date, it[1].session, it[1].start_time, it[1].end_time], ['2026-12-08', 'gio', '14:00', '16:30']);
eq('dòng 2: nhóm -> 2 lãnh đạo + nhãn nhóm', [it[1].leaderIds.sort(), it[1].group_label], [['long', 'tuan'], 'Thường trực Ban Pháp chế']);
eq('dòng 2: đề nghị xe, 4 người, xuất phát mặc định', [it[1].vehicle_requested, it[1].rider_count, it[1].departure_place], [true, 4, 'Trụ sở Đoàn ĐBQH và HĐND tỉnh']);
ok('dòng 3: tại cơ quan -> không cần địa điểm, bỏ đề nghị xe', it[2].at_office && it[2].valid && !it[2].vehicle_requested);
eq('dòng 3: lãnh đạo suy từ Thành phần', [it[2].leaderIds, it[2].leaderSource], [['tuan'], 'inferred']);
ok('dòng 3: trùng lịch đã có -> cảnh báo + duplicate', it[2].duplicate && it[2].warnings.some((w) => w.includes('Đã có lịch')));
ok('dòng 4: lịch PCT -> lỗi không có quyền', !it[3].valid && it[3].errors[0].includes('không được nhập'));
ok('dòng 5: thiếu địa điểm -> lỗi; không rõ buổi -> cảnh báo Cả ngày',
  !it[4].valid && it[4].errors.some((e) => e.includes('địa điểm')) && it[4].session === 'ca_ngay' && it[4].warnings.some((w) => w.includes('Cả ngày')));
ok('dòng 6: ngày sai -> lỗi nêu đúng chữ đã ghi', !it[5].valid && it[5].errors[0].includes('32/12/2026'));
ok('dòng 7: tên lãnh đạo lạ -> lỗi', !it[6].valid && it[6].errors[0].includes('Nguyễn Văn Không Có'));
ok('dòng 8: trùng dòng 3 của file', it[7].duplicate && it[7].warnings.some((w) => w.includes('Trùng với dòng 3')));

console.log('\n[5] Lãnh đạo mặc định + quyền cb_tonghop');
const r5 = L.analyzeTables([[['Ngày', 'Buổi', 'Nội dung', 'Địa điểm'], ['15/12/2026', 'Sáng', 'Họp Ban', 'Phòng họp số 2']]],
  { leaders, groups, profile: cbBan, existing: [], today, defaultLeaderIds: ['long'] });
eq('không cột lãnh đạo -> dùng mặc định', [r5.items[0].leaderIds, r5.items[0].leaderSource, r5.items[0].valid], [['long'], 'default', true]);
const r5b = L.analyzeTables([[['Ngày', 'Thời gian', 'Nội dung', 'Địa điểm', 'Thành phần'],
  ['16/12/2026', '8h00', 'Kỳ họp chuyên đề', 'Hội trường 25B', 'Đồng chí Lê Tiến Lam; Đồng chí Ngô Thị Hồng Hảo']]],
{ leaders, groups, profile: cbTH, existing: [{ id: 'x', date: '2026-12-16', leader_id: 'lam', content: 'Tiếp dân', status: 'da_duyet', session: 'sang' }], today });
eq('cb_tonghop: suy ra cả PCT lẫn Ban', r5b.items[0].leaderIds.sort(), ['hao', 'lam']);
ok('PCT trùng buổi -> cảnh báo mềm', r5b.items[0].warnings.some((w) => w.includes('đã có lịch cùng buổi')));
const pay = L.toCreatePayload(r5b.items[0], { leaders, profile: cbTH, now: new Date('2026-12-03T00:00:00Z') });
eq('trạng thái theo quy trình: PCT da_duyet, Ban cho_duyet', pay.pairs.map((p) => [p.leaderId, p.status]).sort(), [['hao', 'cho_duyet'], ['lam', 'da_duyet']]);
eq('payload theo giờ', [pay.base.session, pay.base.start_time, pay.base.vehicle_status, pay.base.no_vehicle, pay.base.created_by], ['gio', '08:00', 'none', true, 'u-th']);
const pay2 = L.toCreatePayload(it[1], { leaders, profile: cbBan, now: new Date('2026-12-03T00:00:00Z') });
eq('payload đề nghị xe', [pay2.base.vehicle_status, pay2.base.vehicle_requested_by, pay2.base.rider_count, pay2.base.vehicle_requester_name], ['de_xuat', 'u-ban', 4, 'Chuyên viên Ban PC']);
const pay3 = L.toCreatePayload(it[2], { leaders, profile: cbBan });
eq('tại cơ quan -> da_duyet, location null', [pay3.pairs[0].status, pay3.base.location, pay3.base.at_office], ['da_duyet', null, true]);

console.log('\n[6] Word .docx THẬT (mẫu Xuất Word: ô Ngày gộp dọc, ngày trống gộp ngang)');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell } = docx;
const P = (t, b) => new Paragraph({ children: [new TextRun({ text: t, bold: b })] });
const C = (ps, o = {}) => new TableCell({ rowSpan: o.rowSpan, columnSpan: o.columnSpan, children: ps });
const wordRows = [
  new TableRow({ children: ['Ngày', 'Thời gian', 'Nội dung công việc', 'Địa điểm', 'Thành phần'].map((t) => C([P(t, true)])) }),
  new TableRow({ children: [C([P('Thứ Hai', true), P('07/12')], { rowSpan: 2 }), C([P('Sáng')]),
    new TableCell({ children: [new Paragraph({ children: [new TextRun('Giám sát việc giải quyết đơn thư & khiếu nại'), new TextRun({ text: ' (chờ duyệt)', bold: true })] })] }),
    C([P('Thanh tra tỉnh')]), C([P('Đồng chí Trần Mạnh Long, Trưởng ban Pháp chế; Đồng chí Hoàng Anh Tuấn')])] }),
  new TableRow({ children: [C([P('14h00 - 16h30')]), C([P('Làm việc với Sở Tư pháp')]), C([P('Sở Tư pháp')]), C([P('Thường trực Ban Pháp chế')])] }),
  new TableRow({ children: [C([P('Thứ Ba', true), P('08/12')]), C([P(''),]), C([P('')], { columnSpan: 3 })] }),
  new TableRow({ children: [C([P('Thứ Tư', true), P('09/12')]), C([P('Cả ngày')]), C([P('Nghiên cứu hồ sơ')]), C([P('Làm việc tại cơ quan', true)]), C([P('Đồng chí Hoàng Anh Tuấn')])] }),
];
const wordDoc = new Document({ sections: [{ children: [P('LỊCH CÔNG TÁC TUẦN', true), new Table({ rows: wordRows })] }] });
const wbuf = await Packer.toBuffer(wordDoc);
const wt = await F.tablesFromBuffer(wbuf, 'Lich-tuan.docx');
eq('đọc được 1 bảng Word', [wt.kind, wt.tables.length], ['word', 1]);
eq('ô gộp dọc -> dòng 3 mang lại chữ ngày', wt.tables[0][2][0], 'Thứ Hai\n07/12');
eq('ô gộp ngang 3 cột -> giữ đủ 5 cột', wt.tables[0][3].length, 5);
const wr = L.analyzeTables(wt.tables, { leaders, groups, profile: cbBan, existing: [], today });
eq('Word: 3 lịch (bỏ ngày trống)', wr.items.length, 3);
eq('Word: bỏ hậu tố "(chờ duyệt)", giữ ký tự &', wr.items[0].content, 'Giám sát việc giải quyết đơn thư & khiếu nại');
eq('Word: dòng 1 suy ra 2 lãnh đạo Ban', wr.items[0].leaderIds.sort(), ['long', 'tuan']);
eq('Word: dòng 2 giờ + ngày từ ô gộp', [wr.items[1].date, wr.items[1].start_time, wr.items[1].end_time], ['2026-12-07', '14:00', '16:30']);
ok('Word: "Làm việc tại cơ quan" ở cột Địa điểm -> at_office', wr.items[2].at_office && wr.items[2].location === '' && wr.items[2].valid);
ok('Word: mọi dòng hợp lệ', wr.items.every((x) => x.valid), JSON.stringify(wr.items.map((x) => x.errors)));

console.log('\n[7] File mẫu Excel THẬT (dựng như nút Tải mẫu, ghi rồi đọc lại)');
const sheets = L.buildTemplateSheets({ leaders, groups, profile: cbBan, nextMonday: new Date(2026, 11, 7) });
eq('ví dụ dùng lãnh đạo người dùng được nhập', sheets.sample[1][4], 'Trần Mạnh Long');
ok('sheet danh sách KHÔNG có lãnh đạo ngoài quyền', !sheets.leaderSheet.some((r) => r[1] === 'Lê Tiến Lam'));
ok('sheet danh sách có nhóm dùng được', sheets.leaderSheet.some((r) => r[1] === 'Thường trực Ban Pháp chế'));
const ws = XLSX.utils.aoa_to_sheet(sheets.sample);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sheets.guide), 'Huong dan');
XLSX.utils.book_append_sheet(wb, ws, 'Lich');
// Người dùng gõ ngày vào ô Excel kiểu NGÀY THẬT (số) + giờ kiểu số
XLSX.utils.sheet_add_aoa(ws, [[{ t: 'n', v: 46368, z: 'dd/mm/yyyy' }, '', { t: 'n', v: 0.375, z: 'hh:mm' }, '', 'Hoàng Anh Tuấn', 'Họp chi bộ', 'Phòng họp 3']], { origin: 'A5' });
const xbuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
const xt = await F.tablesFromBuffer(xbuf, 'mau.xlsx');
const xr = L.analyzeTables(xt.tables, { leaders, groups, profile: cbBan, existing: [], today });
eq('bỏ qua sheet hướng dẫn, lấy sheet Lich', xr.tableIndex, 1);
eq('4 dòng từ file mẫu', xr.items.length, 4);
ok('3 dòng ví dụ hợp lệ', xr.items.slice(0, 3).every((x) => x.valid), JSON.stringify(xr.items.map((x) => x.errors)));
eq('ô ngày kiểu số + giờ kiểu số', [xr.items[3].date, xr.items[3].session, xr.items[3].start_time], ['2026-12-12', 'gio', '09:00']);

console.log('\n[8] CSV UTF-8 (có BOM)');
const csv = String.fromCharCode(0xFEFF) + 'Ngày,Buổi,Lãnh đạo,Nội dung,Địa điểm\n14/12/2026,Chiều,Hoàng Anh Tuấn,"Khảo sát, nắm tình hình",Xã Hoằng Hóa\n';
const ct = await F.tablesFromBuffer(new TextEncoder().encode(csv).buffer, 'lich.csv');
const cr = L.analyzeTables(ct.tables, { leaders, groups, profile: cbBan, existing: [], today });
eq('CSV: dấu tiếng Việt + dấu phẩy trong ngoặc kép', [cr.items[0].content, cr.items[0].location, cr.items[0].leaderIds, cr.items[0].date], ['Khảo sát, nắm tình hình', 'Xã Hoằng Hóa', ['tuan'], '2026-12-14']);
let threw = '';
try { await F.tablesFromBuffer(new ArrayBuffer(4), 'lich.doc'); } catch (e) { threw = e.message; }
ok('.doc đời cũ -> báo lưu lại thành .docx', threw.includes('.docx'));

// Dọn tệp dựng tạm (để eslint không quét bản đóng gói)
const { unlinkSync } = await import('fs');
for (const f of ['./.scheduleImport.cjs', './.scheduleImportFile.cjs']) {
  try { unlinkSync(new URL(f, import.meta.url)); } catch { /* bỏ qua */ }
}
console.log(`\n${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);
