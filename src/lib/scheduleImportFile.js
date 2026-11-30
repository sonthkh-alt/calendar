// Đọc TỆP lịch (trình duyệt) -> các bảng 2 chiều cho lib/scheduleImport.js; tạo FILE MẪU Excel.
// Thư viện NẠP ĐỘNG khi dùng (xlsx cho Excel/CSV, jszip cho Word) để không phình bundle chính.
import { docxTablesFromXml, buildTemplateSheets, TEMPLATE_COL_WIDTHS } from './scheduleImport';

export const IMPORT_ACCEPT = '.xlsx,.xls,.xlsm,.csv,.docx';

const extOf = (name) => (String(name || '').match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();

/** Đọc ArrayBuffer theo đuôi tệp -> { kind, tables: [[[ô]]], names: [tên sheet/bảng] } */
export async function tablesFromBuffer(buf, fileName) {
  const ext = extOf(fileName);
  if (ext === 'doc') throw new Error('Tệp Word đời cũ (.doc) chưa đọc được — mở bằng Word rồi “Lưu thành” .docx.');
  if (ext === 'pdf') throw new Error('Chưa nhận tệp PDF — dùng tệp Word (.docx) hoặc Excel gốc.');
  if (ext === 'docx') {
    const JSZip = (await import('jszip')).default;
    const zip = await JSZip.loadAsync(buf);
    const doc = zip.file('word/document.xml');
    if (!doc) throw new Error('Tệp .docx không hợp lệ (thiếu word/document.xml).');
    const tables = docxTablesFromXml(await doc.async('string'));
    if (!tables.length) throw new Error('Tệp Word không có bảng nào. Lịch cần trình bày dạng bảng: Ngày | Thời gian | Nội dung | Địa điểm | Thành phần.');
    return { kind: 'word', tables, names: tables.map((_, i) => `Bảng ${i + 1}`) };
  }
  if (['xlsx', 'xls', 'xlsm', 'csv'].includes(ext)) {
    const mod = await import('xlsx');
    const XLSX = mod.default?.read ? mod.default : mod;
    // CSV: đọc như chuỗi UTF-8 (Excel lưu CSV UTF-8 có BOM) để giữ dấu tiếng Việt
    const wb = ext === 'csv'
      ? XLSX.read(new TextDecoder('utf-8').decode(buf).trimStart(), { type: 'string', raw: true })
      : XLSX.read(buf, { type: 'array', cellDates: false });
    const tables = wb.SheetNames.map((n) => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '', blankrows: false }));
    return { kind: ext === 'csv' ? 'csv' : 'excel', tables, names: wb.SheetNames };
  }
  throw new Error('Chỉ nhận tệp Excel (.xlsx, .xls, .csv) hoặc Word (.docx).');
}

export async function readScheduleFile(file) {
  return tablesFromBuffer(await file.arrayBuffer(), file.name);
}

/** Tải FILE MẪU Excel: sheet "Lich" (có dòng ví dụ theo lãnh đạo người dùng được nhập),
 *  "Huong dan", "Danh sach lanh dao". Cột ngày/giờ để dạng CHỮ để Excel không tự đổi
 *  dd/mm thành mm/dd theo cài đặt máy. */
export async function downloadImportTemplate({ leaders, groups, profile, nextMonday }) {
  const mod = await import('xlsx');
  const XLSX = mod.default?.utils ? mod.default : mod;
  const { sample, guide, leaderSheet } = buildTemplateSheets({ leaders, groups, profile, nextMonday });

  const ws = XLSX.utils.aoa_to_sheet(sample);
  // Dạng chữ (@) cho cột Ngày, Từ giờ, Đến giờ — 300 dòng
  for (let r = 1; r <= 300; r++) {
    for (const c of [0, 2, 3]) {
      const ref = XLSX.utils.encode_cell({ r, c });
      const cell = ws[ref] || { t: 's', v: '' };
      cell.t = 's'; cell.v = cell.v == null ? '' : String(cell.v); cell.z = '@';
      ws[ref] = cell;
    }
  }
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 300, c: sample[0].length - 1 } });
  ws['!cols'] = TEMPLATE_COL_WIDTHS.map((wch) => ({ wch }));
  ws['!freeze'] = { xSplit: 0, ySplit: 1 };

  const wsGuide = XLSX.utils.aoa_to_sheet(guide);
  wsGuide['!cols'] = [{ wch: 120 }];
  const wsLeaders = XLSX.utils.aoa_to_sheet(leaderSheet);
  wsLeaders['!cols'] = [{ wch: 6 }, { wch: 40 }, { wch: 70 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Lich');
  XLSX.utils.book_append_sheet(wb, wsGuide, 'Huong dan');
  XLSX.utils.book_append_sheet(wb, wsLeaders, 'Danh sach lanh dao');
  XLSX.writeFile(wb, 'Mau-nhap-lich-cong-tac.xlsx');
}
