import { useMemo, useRef, useState } from 'react';
import { X, FileUp, Download, AlertTriangle, CheckCircle2, Upload, ChevronDown, Car, Building2, Loader2 } from 'lucide-react';
import { canCreateFor } from '../lib/permissions';
import { SESSIONS } from '../lib/constants';
import { createEntries, fetchEntries } from '../lib/api';
import { parseISO, fmtDM, dayName, fmtTime, workWeekStart, addDays } from '../lib/dates';
import { pickTable, parseRows, assignLeaders, validateRows, dateSpan, toCreatePayload } from '../lib/scheduleImport';
import { readScheduleFile, downloadImportTemplate, IMPORT_ACCEPT } from '../lib/scheduleImportFile';

/**
 * NHẬP LỊCH TỪ FILE (Excel theo mẫu / CSV / bảng lịch tuần trong Word .docx).
 * Bước 1: chọn tệp (+ tải mẫu) -> Bước 2: xem trước từng dòng (lỗi / cảnh báo / trùng), sửa
 * lãnh đạo từng dòng, chọn dòng nhập -> Bước 3: tạo lịch (mỗi dòng 1 sự kiện, đúng quy trình duyệt).
 */
export default function ImportSchedule({ profile, leaders, groups, onClose, onSaved }) {
  const fileRef = useRef(null);
  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState(null);      // dòng đã đọc (chưa gán lãnh đạo)
  const [existing, setExisting] = useState([]);    // lịch đã có trong khoảng ngày của file
  const [defaultLeader, setDefaultLeader] = useState('');
  const [overrides, setOverrides] = useState({});  // key -> [leaderId] người dùng chọn lại
  const [include, setInclude] = useState({});      // key -> true/false (người dùng tick)
  const [openKey, setOpenKey] = useState(null);    // dòng đang mở chọn lãnh đạo
  const [reading, setReading] = useState(false);
  const [err, setErr] = useState('');
  const [progress, setProgress] = useState(null);  // { done, total }
  const [result, setResult] = useState(null);      // { ok, failed: [{row, msg}] }

  const allowed = useMemo(
    () => (leaders || []).filter((l) => l.active !== false && canCreateFor(profile, l))
      .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999)),
    [leaders, profile]
  );
  const leaderById = useMemo(() => Object.fromEntries((leaders || []).map((l) => [l.id, l])), [leaders]);

  const items = useMemo(() => {
    if (!parsed) return [];
    const assigned = assignLeaders(parsed, {
      leaders, groups, profile, defaultLeaderIds: defaultLeader ? [defaultLeader] : [],
    }).map((it) => (overrides[it.key]
      ? { ...it, leaderIds: overrides[it.key], leaderSource: 'manual', group_label: null }
      : it));
    return validateRows(assigned, { leaders, profile, existing, today: new Date() });
  }, [parsed, leaders, groups, profile, defaultLeader, overrides, existing]);

  const isOn = (it) => it.valid && (include[it.key] ?? !it.duplicate);
  const selected = items.filter(isOn);
  const stats = {
    total: items.length,
    valid: items.filter((i) => i.valid).length,
    errors: items.filter((i) => !i.valid).length,
    dup: items.filter((i) => i.duplicate).length,
  };

  const onFile = async (file) => {
    if (!file) return;
    setErr(''); setParsed(null); setOverrides({}); setInclude({}); setResult(null); setOpenKey(null);
    setFileName(file.name); setReading(true);
    try {
      const { tables } = await readScheduleFile(file);
      const picked = pickTable(tables);
      if (!picked) throw new Error('Không tìm thấy bảng lịch: cần một dòng tiêu đề có cột “Nội dung” và cột “Ngày” (hoặc “Thời gian”). Hãy dùng file mẫu.');
      const rows = parseRows(picked.rows, picked.header, { today: new Date() });
      if (!rows.length) throw new Error('Bảng lịch không có dòng nội dung nào.');
      // Nạp lịch đã có trong khoảng ngày của file để báo trùng
      const span = dateSpan(rows);
      if (span) {
        const { data } = await fetchEntries(span.from, span.to);
        setExisting(data || []);
      } else setExisting([]);
      setParsed(rows);
    } catch (e) {
      setErr(e?.message || String(e));
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onTemplate = async () => {
    try {
      const today = new Date();
      const wd = today.getDay();
      const mon = workWeekStart(today);
      // Thứ Hai TUẦN SAU (cuối tuần thì workWeekStart đã là tuần kế tiếp)
      await downloadImportTemplate({ leaders, groups, profile, nextMonday: wd === 0 || wd === 6 ? mon : addDays(mon, 7) });
    } catch (e) {
      setErr('Không tạo được file mẫu: ' + (e?.message || e));
    }
  };

  const toggleRowLeader = (it, id) => {
    const cur = (overrides[it.key] || it.leaderIds || []).filter((x) => allowed.some((l) => l.id === x));
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    setOverrides((o) => ({ ...o, [it.key]: next }));
    setInclude((s) => ({ ...s, [it.key]: true }));
  };

  const doImport = async () => {
    if (!selected.length) return;
    setErr(''); setProgress({ done: 0, total: selected.length });
    const failed = [];
    let okCount = 0;
    for (let i = 0; i < selected.length; i++) {
      const it = selected[i];
      const { base, pairs } = toCreatePayload(it, { leaders, profile });
      const { error } = await createEntries(base, pairs);
      if (error) failed.push({ row: it.sourceRow, msg: error.message });
      else okCount += 1;
      setProgress({ done: i + 1, total: selected.length });
    }
    setProgress(null);
    setResult({ ok: okCount, failed });
    if (okCount) onSaved?.();
  };

  const timeText = (it) => (it.session === 'gio'
    ? `${fmtTime(it.start_time)}${it.end_time ? '–' + fmtTime(it.end_time) : ''}`
    : SESSIONS[it.session]);
  const busy = reading || !!progress;
  const input = 'bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-3 py-5">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={busy ? undefined : onClose} />
      <div className="relative w-full max-w-6xl bg-white rounded-2xl shadow-2xl max-h-full flex flex-col animate-fadeUp">
        <div className="bg-gradient-to-r from-red-800 to-red-700 text-white px-5 py-3.5 rounded-t-2xl flex items-center justify-between shrink-0">
          <h2 className="font-bold flex items-center gap-2"><FileUp className="w-5 h-5" /> Nhập lịch công tác từ file</h2>
          <button onClick={onClose} disabled={busy} className="p-1 rounded hover:bg-white/20 disabled:opacity-50"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Bước 1: chọn tệp */}
          <div className="grid md:grid-cols-[1fr_auto] gap-4 items-start">
            <div className="text-[13px] text-slate-600 space-y-1.5">
              <p><b className="text-slate-800">Nhận 2 dạng tệp:</b></p>
              <p>• <b>Excel theo mẫu</b> (.xlsx / .xls / .csv): mỗi dòng một hoạt động — Ngày, Buổi/giờ, Lãnh đạo, Nội dung, Địa điểm, Thành phần, đề nghị xe…</p>
              <p>• <b>Word lịch tuần</b> (.docx) trình bày dạng bảng <i>Ngày | Thời gian | Nội dung | Địa điểm | Thành phần</i> — như bản “Xuất Word” của hệ thống. Lãnh đạo được nhận ra theo họ tên trong cột Thành phần.</p>
              <p className="text-slate-500">Lịch nhập vào đi đúng quy trình duyệt như khi thêm tay; bạn chỉ nhập được cho lãnh đạo thuộc quyền của mình.</p>
            </div>
            <div className="flex flex-col gap-2 md:w-60">
              <button type="button" onClick={onTemplate} className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100">
                <Download className="w-4 h-4" /> Tải file mẫu Excel
              </button>
              <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-white bg-gradient-to-r from-red-700 to-red-600 hover:from-red-800 hover:to-red-700 shadow disabled:opacity-60">
                {reading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} {reading ? 'Đang đọc tệp…' : 'Chọn tệp lịch…'}
              </button>
              <input ref={fileRef} type="file" accept={IMPORT_ACCEPT} className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
              {fileName && <p className="text-[12px] text-slate-500 truncate" title={fileName}>Tệp: <b>{fileName}</b></p>}
            </div>
          </div>

          {allowed.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              <span className="font-semibold text-slate-700">Lãnh đạo cho dòng không ghi rõ:</span>
              <select value={defaultLeader} onChange={(e) => setDefaultLeader(e.target.value)} className={input}>
                <option value="">— Không dùng —</option>
                {allowed.map((l) => <option key={l.id} value={l.id}>{l.full_name}{l.position ? ` · ${l.position}` : ''}</option>)}
              </select>
            </div>
          )}

          {err && <p className="text-[13px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5 flex items-start gap-1.5"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {err}</p>}

          {/* Kết quả nhập */}
          {result && (
            <div className={`rounded-lg border p-3 text-[13px] ${result.failed.length ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-emerald-50 border-emerald-300 text-emerald-900'}`}>
              <p className="font-bold flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Đã nhập {result.ok} lịch{result.failed.length ? `, ${result.failed.length} dòng lỗi` : ''}.</p>
              {result.failed.map((f) => <p key={f.row}>Dòng {f.row}: {f.msg}</p>)}
              <p className="mt-1 text-[12px]">Lịch của các Ban / Văn phòng ở trạng thái “Chờ duyệt” cho tới khi được phê duyệt.</p>
            </div>
          )}

          {/* Bước 2: xem trước */}
          {items.length > 0 && !result && (
            <>
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">{stats.total} dòng</span>
                <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">{stats.valid} hợp lệ</span>
                {stats.errors > 0 && <span className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold">{stats.errors} lỗi (không nhập)</span>}
                {stats.dup > 0 && <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold">{stats.dup} trùng (bỏ chọn sẵn)</span>}
                <span className="ml-auto flex gap-1.5">
                  <button type="button" onClick={() => setInclude(Object.fromEntries(items.map((i) => [i.key, true])))} className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-600">Chọn mọi dòng hợp lệ</button>
                  <button type="button" onClick={() => setInclude(Object.fromEntries(items.map((i) => [i.key, false])))} className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-600">Bỏ chọn</button>
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-[13px]">
                  <thead className="bg-slate-50 text-slate-600 text-[11px] uppercase tracking-wide">
                    <tr>
                      <th className="p-2 w-8"></th>
                      <th className="p-2 text-left w-10">Dòng</th>
                      <th className="p-2 text-left w-24">Ngày</th>
                      <th className="p-2 text-left w-24">Thời gian</th>
                      <th className="p-2 text-left min-w-[260px]">Nội dung · Địa điểm</th>
                      <th className="p-2 text-left min-w-[180px]">Lãnh đạo</th>
                      <th className="p-2 text-left min-w-[220px]">Kiểm tra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it) => {
                      const on = isOn(it);
                      const shown = it.leaderIds || [];
                      return [
                        <tr key={it.key} className={`border-t border-slate-100 align-top ${!it.valid ? 'bg-rose-50/40' : on ? '' : 'bg-slate-50 text-slate-400'}`}>
                          <td className="p-2 text-center">
                            <input type="checkbox" disabled={!it.valid} checked={on} onChange={(e) => setInclude((s) => ({ ...s, [it.key]: e.target.checked }))} className="accent-red-700 w-4 h-4" />
                          </td>
                          <td className="p-2 text-slate-500">{it.sourceRow}</td>
                          <td className="p-2 whitespace-nowrap">{it.date ? <><b>{fmtDM(parseISO(it.date))}</b><span className="block text-[11px] text-slate-500">{dayName(parseISO(it.date))}</span></> : <span className="text-rose-600">?</span>}</td>
                          <td className="p-2 whitespace-nowrap">{timeText(it)}</td>
                          <td className="p-2">
                            <p className="font-semibold text-slate-800">{it.content || <span className="text-rose-600">(trống)</span>}</p>
                            <p className="text-[12px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                              {it.at_office
                                ? <span className="inline-flex items-center gap-1 font-bold text-amber-800"><Building2 className="w-3.5 h-3.5" /> Làm việc tại cơ quan</span>
                                : (it.location || '—')}
                              {it.vehicle_requested && <span className="inline-flex items-center gap-1 px-1.5 rounded bg-sky-50 text-sky-800 border border-sky-200"><Car className="w-3 h-3" /> Đề nghị xe{it.rider_count ? ` · ${it.rider_count} người` : ''}</span>}
                            </p>
                            {it.participants && <p className="text-[12px] text-slate-500 mt-0.5 line-clamp-2" title={it.participants}>TP: {it.participants}</p>}
                          </td>
                          <td className="p-2">
                            <div className="flex flex-wrap gap-1">
                              {shown.map((id) => (
                                <span key={id} className={`px-1.5 py-0.5 rounded text-[12px] border ${(it.okLeaderIds || []).includes(id) ? 'bg-red-50 border-red-200 text-red-900' : 'bg-slate-100 border-slate-200 text-slate-400 line-through'}`}>{leaderById[id]?.full_name || id}</span>
                              ))}
                            </div>
                            {it.group_label && <p className="text-[11px] text-amber-700 mt-0.5">Nhóm: {it.group_label}</p>}
                            <button type="button" onClick={() => setOpenKey(openKey === it.key ? null : it.key)} className="mt-1 inline-flex items-center gap-0.5 text-[12px] font-semibold text-red-700 hover:underline">
                              {shown.length ? 'Chọn lại' : 'Chọn lãnh đạo'} <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openKey === it.key ? 'rotate-180' : ''}`} />
                            </button>
                          </td>
                          <td className="p-2 text-[12px] space-y-0.5">
                            {it.errors.map((m) => <p key={m} className="text-rose-700 flex gap-1"><AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" /> {m}</p>)}
                            {it.warnings.map((m) => <p key={m} className="text-amber-700">• {m}</p>)}
                            {it.valid && !it.warnings.length && <p className="text-emerald-700 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Hợp lệ</p>}
                          </td>
                        </tr>,
                        openKey === it.key && (
                          <tr key={it.key + '-pick'} className="bg-red-50/40">
                            <td colSpan={7} className="p-3">
                              <p className="text-[12px] font-semibold text-slate-600 mb-1.5">Chọn lãnh đạo cho dòng {it.sourceRow} (trong phạm vi bạn được nhập):</p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
                                {allowed.map((l) => (
                                  <label key={l.id} className={`flex items-center gap-2 text-[13px] rounded-lg px-2 py-1.5 cursor-pointer border ${shown.includes(l.id) ? 'bg-red-50 border-red-300 text-red-900 font-semibold' : 'bg-white border-slate-200 text-slate-700'}`}>
                                    <input type="checkbox" checked={shown.includes(l.id)} onChange={() => toggleRowLeader(it, l.id)} className="accent-red-700" />
                                    <span>{l.full_name}{l.position ? <span className="text-slate-400 font-normal"> · {l.position}</span> : null}</span>
                                  </label>
                                ))}
                              </div>
                            </td>
                          </tr>
                        ),
                      ];
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="border-t border-slate-100 px-5 py-3 flex items-center justify-end gap-2 shrink-0">
          {progress && <span className="mr-auto text-[13px] text-slate-600 flex items-center gap-1.5"><Loader2 className="w-4 h-4 animate-spin" /> Đang nhập {progress.done}/{progress.total}…</span>}
          <button type="button" onClick={onClose} disabled={busy} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">{result ? 'Đóng' : 'Hủy'}</button>
          {result ? (
            <button type="button" onClick={() => { setResult(null); setParsed(null); setFileName(''); }} className="px-4 py-2 rounded-xl text-sm font-semibold text-red-700 border border-red-200 hover:bg-red-50">Nhập tệp khác</button>
          ) : (
            <button type="button" onClick={doImport} disabled={busy || !selected.length} className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-red-700 to-red-600 hover:from-red-800 hover:to-red-700 shadow-lg shadow-red-900/20 disabled:opacity-50">
              <FileUp className="w-4 h-4" /> Nhập {selected.length || ''} lịch
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
