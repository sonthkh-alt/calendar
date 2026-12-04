import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Users, Clock, CalendarDays, Building2, WifiOff } from 'lucide-react';
import { getSession, signInWithPassword, GUEST } from '../lib/auth';
import { fetchEntries, fetchLeaders } from '../lib/api';
import { UNIT_NAME } from '../lib/constants';
import { dayName, fmtDMY, fmtDM, toISODate, parseISO } from '../lib/dates';
import {
  tvConfigFromSearch, tvDay, tvWeek, tvFetchRange, lunarLabel, scaledSpeed,
  slideDurationMs, packDayPages, packWeekPages, rowHeights,
  dayLayoutCandidates, fitScale, pickDayLayout,
} from '../lib/tvDisplay';

const WEEK_COLS = 3; // số cột thẻ lịch mỗi ngày ở Lịch tuần

/**
 * TRÌNH CHIẾU LỊCH CÔNG TÁC TRÊN MÀN HÌNH LED (đường link riêng: /trinh-chieu).
 * KIỂU CUỘN CHẬM (mặc định): Lịch ngày TỰ CHIA CỘT + PHÓNG/THU CỠ CHỮ để hiện đủ trong 1 khung hình (đứng yên;
 *   chỉ cuộn khi chữ đã nhỏ tối thiểu vẫn không vừa); sau `ngay` phút -> Lịch tuần: dừng ở
 *   đầu, cuộn chậm tới hết, dừng ở cuối -> về Lịch ngày. Lặp mãi.
 * KIỂU SLIDE (?kieu=trang, tùy chọn): nội dung chia thành các TRANG vừa khít màn hình (đo chiều cao thẻ thật),
 * mỗi trang đứng `trang` giây + `giaythe` giây/thẻ rồi trượt sang trang sau.
 * - LỊCH NGÀY (hôm nay) trong `ngay` phút (nhiều trang -> lật vòng) -> LỊCH TUẦN: lật từng trang tới hết
 *   -> quay về LỊCH NGÀY. Lặp mãi.
 * - Cứ `lammoi` phút nạp lại dữ liệu (không làm gián đoạn đang chiếu); mất mạng -> giữ dữ liệu cũ.
 * - Tự vào bằng tài khoản KHÁCH (chỉ xem). Trang chính https://.../ không thay đổi gì.
 */
export default function TvDisplay() {
  const config = useMemo(() => tvConfigFromSearch(window.location.search), []);
  const [leaders, setLeaders] = useState([]);
  const [entries, setEntries] = useState([]);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  const load = useCallback(async () => {
    try {
      let session = await getSession();
      if (!session) {
        const { error: e } = await signInWithPassword(GUEST.email, GUEST.password);
        if (e) throw new Error('Không đăng nhập được tài khoản xem: ' + e.message);
      }
      const { from, to } = tvFetchRange(new Date());
      const [ls, es] = await Promise.all([fetchLeaders(), fetchEntries(from, to)]);
      if (ls.error) throw new Error(ls.error.message);
      if (es.error) throw new Error(es.error.message);
      setLeaders(ls.data || []);
      setEntries(es.data || []);
      setUpdatedAt(new Date());
      setError('');
    } catch (e) {
      setError(e?.message || String(e)); // giữ nguyên dữ liệu đang chiếu
    } finally {
      setReady(true);
    }
  }, []);

  // Nạp lần đầu + định kỳ. Qua ngày mới thì nạp lại ngay (đổi "hôm nay" và tuần).
  useEffect(() => {
    load();
    let last = Date.now();
    let lastDay = toISODate(new Date());
    const t = setInterval(() => {
      const now = new Date();
      const dayChanged = toISODate(now) !== lastDay;
      if (dayChanged || Date.now() - last >= config.refreshMinutes * 60000) {
        last = Date.now(); lastDay = toISODate(now);
        load();
      }
    }, 20000);
    return () => clearInterval(t);
  }, [load, config.refreshMinutes]);

  return <TvScreen leaders={leaders} entries={entries} updatedAt={updatedAt} error={error} ready={ready} config={config} />;
}

// ===================== Phần hiển thị (dùng lại được với dữ liệu giả để xem thử) =====================
export function TvScreen({ leaders, entries, updatedAt, error, ready = true, config }) {
  const now = useClock();
  const todayISO = toISODate(now);
  const today = useMemo(() => parseISO(todayISO), [todayISO]); // chỉ đổi khi sang ngày mới
  const pend = config.includePending;
  const day = useMemo(() => tvDay(entries, leaders, today, { includePending: pend }), [entries, leaders, today, pend]);
  const week = useMemo(() => tvWeek(entries, leaders, today, { includePending: pend }), [entries, leaders, today, pend]);

  // Chu kỳ: 'day' (ngay phút) -> 'week' (cuộn hết) -> 'day' ...
  const [mode, setMode] = useState('day');
  const [cycle, setCycle] = useState(0); // đổi key để cuộn lại từ đầu mỗi lượt
  const [modeStart, setModeStart] = useState(() => Date.now());
  const dayMs = config.dayMinutes * 60000;
  useEffect(() => {
    if (mode !== 'day') return undefined;
    const t = setTimeout(() => { setMode('week'); setCycle((c) => c + 1); setModeStart(Date.now()); }, dayMs);
    return () => clearTimeout(t);
  }, [mode, cycle, dayMs]);
  const backToDay = useCallback(() => { setMode('day'); setCycle((c) => c + 1); setModeStart(Date.now()); }, []);

  useWakeLock();
  const { cursorHidden, hint } = useKioskHelpers();

  return (
    <div
      className={`fixed inset-0 flex flex-col bg-gradient-to-br from-[#5b0b0b] via-[#7f1010] to-[#4a0808] text-white select-none ${cursorHidden ? 'cursor-none' : ''}`}
      style={{ fontSize: 'clamp(14px, 1.12vw, 48px)' }}
      onClick={toggleFullscreen}
    >
      <TvHeader now={now} mode={mode} />

      <div className="relative flex-1 min-h-0 mx-[1.2em] mb-[0.6em] rounded-[0.8em] bg-[#fffaf0] text-slate-900 overflow-hidden shadow-2xl">
        {!ready ? (
          <Centered>Đang tải lịch công tác…</Centered>
        ) : config.style === 'slide' ? (
          mode === 'day' ? (
            <SlideDeck key={`sd${cycle}`} kind="day" day={day} date={today} config={config} loop />
          ) : (
            <SlideDeck key={`sw${cycle}`} kind="week" week={week} todayISO={todayISO} config={config} onDone={backToDay} />
          )
        ) : mode === 'day' ? (
          <DayBoard key={`d${cycle}`} day={day} date={today} config={config} />
        ) : (
          <AutoScroller key={`w${cycle}`} config={config} onDone={backToDay}>
            <WeekBoard week={week} todayISO={todayISO} />
          </AutoScroller>
        )}
        {mode === 'day' && <TimeBar start={modeStart} ms={dayMs} key={`bar${cycle}`} />}
      </div>

      <div className="flex items-center justify-between px-[1.4em] pb-[0.5em] text-[0.8em] text-amber-100/80">
        <span>
          {mode === 'day'
            ? `Lịch hôm nay · chuyển sang Lịch tuần sau ${config.dayMinutes} phút`
            : config.style === 'slide'
              ? 'Lịch tuần · tự chuyển trang, hết tuần trở về Lịch hôm nay'
              : 'Lịch tuần · tự cuộn tới hết rồi trở về Lịch hôm nay'}
        </span>
        <span className="flex items-center gap-[0.4em]">
          {error && <span className="flex items-center gap-[0.3em] text-amber-300"><WifiOff className="w-[1.1em] h-[1.1em]" /> Mất kết nối — đang hiển thị dữ liệu đã tải</span>}
          {updatedAt && <span>Cập nhật lúc {pad(updatedAt.getHours())}:{pad(updatedAt.getMinutes())} · tự làm mới mỗi {config.refreshMinutes} phút</span>}
        </span>
      </div>

      {hint && (
        <div className="absolute bottom-[3em] left-1/2 -translate-x-1/2 px-[1.2em] py-[0.6em] rounded-full bg-black/70 text-[0.9em] text-white animate-fadeUp">
          Bấm vào màn hình (hoặc phím F11) để chiếu toàn màn hình
        </div>
      )}
    </div>
  );
}

const pad = (n) => String(n).padStart(2, '0');
const Centered = ({ children }) => <div className="h-full flex items-center justify-center text-[1.6em] text-slate-500">{children}</div>;

function TvHeader({ now, mode }) {
  return (
    <div className="flex items-center gap-[1em] px-[1.4em] py-[0.7em]">
      <img src="/quoc-huy.svg" alt="" className="w-[4.2em] h-[4.2em] drop-shadow-lg shrink-0" />
      <div className="min-w-0">
        <p className="text-[0.95em] font-semibold uppercase tracking-wide text-amber-100/90 truncate">{UNIT_NAME}</p>
        <p className="text-[2.3em] leading-tight font-extrabold uppercase text-amber-300 tracking-wide">Lịch công tác</p>
      </div>
      <div className="mx-auto flex gap-[0.5em]">
        {[['day', 'Lịch hôm nay'], ['week', 'Lịch tuần']].map(([k, label]) => (
          <span key={k} className={`px-[1em] py-[0.35em] rounded-full text-[1.05em] font-bold uppercase transition ${mode === k ? 'bg-amber-400 text-red-900 shadow-lg' : 'bg-white/10 text-white/60'}`}>{label}</span>
        ))}
      </div>
      <div className="text-right shrink-0">
        <p className="text-[2.6em] leading-none font-extrabold tabular-nums text-white">{pad(now.getHours())}:{pad(now.getMinutes())}<span className="text-[0.5em] text-white/60">:{pad(now.getSeconds())}</span></p>
        <p className="text-[1.05em] font-semibold text-amber-200 mt-[0.2em]">{dayName(now)}, {fmtDMY(now)}</p>
        <p className="text-[0.85em] text-amber-100/70">Âm lịch: {lunarLabel(now)}</p>
      </div>
    </div>
  );
}

// ---------- LỊCH NGÀY: 2 khối Sáng | Chiều — TỰ CHIA CỘT + PHÓNG/THU CỠ CHỮ cho vừa 1 khung hình ----------
/**
 * Một LỚP ĐO ẨN dựng cùng nội dung; thử mọi cách chia cột (buổi nhiều lịch được nhiều cột hơn) và dò cỡ chữ
 * lớn nhất mà vẫn vừa chiều cao khung -> hiển thị đứng yên, không cuộn. Đo lại khi đổi dữ liệu / cỡ màn hình /
 * phông chữ. Chỉ khi chữ đã nhỏ tới mức tối thiểu vẫn không vừa mới cuộn chậm (dự phòng).
 */
function DayBoard({ day, date, config }) {
  const empty = !day.morning.length && !day.afternoon.length;
  const boxRef = useRef(null);
  const measRef = useRef(null);
  const sizeKey = useBoxSizeKey(boxRef);
  const fonts = useFontsReady();
  const [fit, setFit] = useState({ cols: [1, 1], scale: 1, fits: true });

  useLayoutEffect(() => {
    const box = boxRef.current, grid = measRef.current;
    if (empty || !box || !grid) return;
    const avail = box.clientHeight;
    if (avail < 20) return;
    const lists = grid.querySelectorAll('[data-list]');
    const heightAt = (cols) => (scale) => {
      grid.style.fontSize = `${scale}em`;
      grid.style.gridTemplateColumns = gridCols(cols);
      lists[0].style.columnCount = cols[0];
      lists[1].style.columnCount = cols[1];
      return grid.offsetHeight;
    };
    const results = dayLayoutCandidates(day.morning.length, day.afternoon.length)
      .map((cols) => ({ cols, ...fitScale(heightAt(cols), avail) }));
    const best = pickDayLayout(results);
    setFit((f) => (f.cols[0] === best.cols[0] && f.cols[1] === best.cols[1] && f.fits === best.fits
      && Math.abs(f.scale - best.scale) < 0.005 ? f : best));
  }, [day, empty, sizeKey, fonts]);

  return (
    <div className="absolute inset-0 flex flex-col p-[1.2em]">
      <div className="shrink-0 flex items-center gap-[0.6em] mb-[0.8em] pb-[0.5em] border-b-[0.2em] border-red-700">
        <CalendarDays className="w-[1.9em] h-[1.9em] text-red-700" />
        <h2 className="text-[1.9em] font-extrabold text-red-800 uppercase">Lịch công tác {dayName(date)}, ngày {fmtDMY(date)}</h2>
      </div>
      {empty ? (
        <p className="py-[3em] text-center text-[1.8em] text-slate-500">Hôm nay không có lịch công tác.</p>
      ) : (
        <div ref={boxRef} className="relative flex-1 min-h-0 overflow-hidden">
          <div aria-hidden className="absolute inset-x-0 top-0 invisible pointer-events-none">
            <SessionGrid day={day} cols={[1, 1]} scale={1} gridRef={measRef} />
          </div>
          {fit.fits ? (
            <SessionGrid day={day} cols={fit.cols} scale={fit.scale} />
          ) : (
            <AutoScroller loop config={config}>
              <SessionGrid day={day} cols={fit.cols} scale={fit.scale} />
            </AutoScroller>
          )}
        </div>
      )}
    </div>
  );
}

const gridCols = (cols) => `minmax(0, ${cols[0]}fr) minmax(0, ${cols[1]}fr)`;

// Khối Sáng | Chiều: mỗi buổi chia `cols` cột (thẻ xếp dọc từng cột theo thứ tự, không cắt đôi thẻ)
function SessionGrid({ day, cols, scale, gridRef }) {
  return (
    <div ref={gridRef} className="grid gap-x-[1.2em]" style={{ fontSize: `${scale}em`, gridTemplateColumns: gridCols(cols) }}>
      {[['SÁNG', day.morning, cols[0]], ['CHIỀU', day.afternoon, cols[1]]].map(([label, cards, n]) => (
        <section key={label} className="min-w-0">
          <h3 className="mb-[0.6em] px-[0.8em] py-[0.3em] inline-block rounded-[0.4em] bg-red-700 text-white text-[1.4em] font-extrabold tracking-wider">{label}</h3>
          <div data-list={label} style={{ columnCount: n, columnGap: '0.8em' }}>
            {cards.length
              ? cards.map((c) => <TvCard key={c.key} c={c} big className="mb-[0.8em] [break-inside:avoid]" />)
              : <p className="text-[1.3em] text-slate-400 italic px-[0.4em]">Không có lịch</p>}
          </div>
        </section>
      ))}
    </div>
  );
}

// ---------- LỊCH TUẦN (gọn): mỗi ngày 1 băng tiêu đề + thẻ lịch 3 cột ----------
function WeekBoard({ week, todayISO }) {
  return (
    <div className="p-[1.2em] space-y-[1.1em]">
      {week.map(({ date, iso, cards }) => {
        const isToday = iso === todayISO;
        return (
          <section key={iso} className={`rounded-[0.7em] overflow-hidden border-[0.15em] ${isToday ? 'border-amber-400' : 'border-red-200'}`}>
            <div className={`flex items-center gap-[0.6em] px-[0.9em] py-[0.45em] ${isToday ? 'bg-gradient-to-r from-amber-300 to-amber-200 text-red-900' : 'bg-gradient-to-r from-red-800 to-red-600 text-white'}`}>
              <CalendarDays className="w-[1.5em] h-[1.5em]" />
              <span className="text-[1.5em] font-extrabold">{dayName(date)}</span>
              <span className="text-[1.3em] font-bold opacity-90">{fmtDM(date)}</span>
              {isToday && <span className="ml-auto px-[0.7em] py-[0.1em] rounded-full bg-red-700 text-white text-[0.9em] font-bold">HÔM NAY</span>}
            </div>
            {cards.length ? (
              <div className="grid grid-cols-3 gap-[0.7em] p-[0.7em] bg-white">
                {cards.map((c) => <TvCard key={c.key} c={c} />)}
              </div>
            ) : (
              <p className="px-[1em] py-[0.5em] bg-white text-[1.05em] text-slate-400 italic">Không có lịch công tác</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

// ===================== KIỂU SLIDE =====================
/**
 * Bộ trình chiếu slide. Một LỚP ĐO ẨN dựng toàn bộ nội dung bằng CHÍNH bố cục của trang slide -> đọc chiều
 * cao thẻ / khối ngày / vùng chứa -> xếp trang (packDayPages / packWeekPages). Đo lại khi đổi dữ liệu, đổi cỡ
 * màn hình, phông chữ nạp xong.
 * loop: lật vòng mãi (Lịch ngày); không loop: lật tới trang cuối rồi onDone() (Lịch tuần).
 */
function SlideDeck({ kind, day, week, date, todayISO, config, loop = false, onDone }) {
  const measureRef = useRef(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const [pages, setPages] = useState(null); // null = chưa đo
  const [idx, setIdx] = useState(0);
  const [slideStart, setSlideStart] = useState(() => Date.now());
  const sizeKey = useBoxSizeKey(measureRef);
  const fontsTick = useFontsReady();

  useLayoutEffect(() => {
    const root = measureRef.current;
    if (!root) return;
    setPages(kind === 'day' ? measureDayPages(root) : measureWeekPages(root, week));
  }, [kind, day, week, sizeKey, fontsTick]);

  const n = pages?.length || 1;
  const cur = Math.min(idx, n - 1);
  const measured = pages != null;

  // Nội dung trang đang chiếu
  const view = useMemo(() => {
    if (kind === 'day') {
      const p = pages?.[cur];
      if (!p) return { day, count: day.morning.length + day.afternoon.length };
      const d = { morning: p.morning.map((i) => day.morning[i]), afternoon: p.afternoon.map((i) => day.afternoon[i]) };
      return { day: d, count: d.morning.length + d.afternoon.length };
    }
    const byIso = Object.fromEntries(week.map((w) => [w.iso, w]));
    const secs = pages?.[cur]
      ? pages[cur].map((s) => ({ ...byIso[s.key], cards: byIso[s.key].cards.slice(s.from * WEEK_COLS, s.to * WEEK_COLS), cont: s.cont }))
      : week.map((w) => ({ ...w, cont: false }));
    return { sections: secs, count: secs.reduce((t, s) => t + s.cards.length, 0) };
  }, [kind, day, week, pages, cur]);

  const ms = slideDurationMs(view.count, config);
  const still = loop && n <= 1; // Lịch ngày vừa 1 trang -> đứng yên

  useEffect(() => {
    if (!measured || still) return undefined;
    const t = setTimeout(() => {
      if (cur + 1 < n) { setIdx(cur + 1); setSlideStart(Date.now()); }
      else if (loop) { setIdx(0); setSlideStart(Date.now()); }
      else doneRef.current?.();
    }, ms);
    return () => clearTimeout(t);
  }, [measured, still, cur, n, loop, ms]);

  const render = (measure) => (kind === 'day'
    ? <DaySlide day={measure ? day : view.day} date={date} page={cur} total={n} measure={measure} />
    : <WeekSlide sections={measure ? week.map((w) => ({ ...w, cont: false })) : view.sections} week={week} todayISO={todayISO} page={cur} total={n} />);

  return (
    <div className="absolute inset-0">
      <div key={`${kind}-${cur}`} className="absolute inset-0 animate-tvSlideIn">{render(false)}</div>
      <div ref={measureRef} aria-hidden className="absolute inset-0 invisible pointer-events-none overflow-hidden">{render(true)}</div>
      {!still && (
        <div className="absolute right-[1.2em] bottom-[0.7em] flex items-center gap-[0.6em] text-[0.95em] font-semibold text-red-800">
          {n > 1 && (
            <span className="flex gap-[0.35em]">
              {Array.from({ length: n }, (_, i) => (
                <span key={i} className={`h-[0.55em] rounded-full transition-all duration-500 ${i === cur ? 'w-[1.8em] bg-red-700' : 'w-[0.55em] bg-red-200'}`} />
              ))}
            </span>
          )}
          <span className="tabular-nums">Trang {cur + 1}/{n}</span>
        </div>
      )}
      {/* Lịch tuần: thanh thời gian của trang. Lịch ngày đã có thanh "còn bao lâu sang Lịch tuần" bên ngoài. */}
      {!loop && <TimeBar key={`tb${cur}-${slideStart}`} start={slideStart} ms={ms} />}
    </div>
  );
}

// Đo Lịch ngày: chiều cao vùng chứa thẻ của mỗi cột + chiều cao từng thẻ -> trang
function measureDayPages(root) {
  const col = (k) => root.querySelector(`[data-list="${k}"]`);
  const m = col('sang'), a = col('chieu');
  if (!m || !a) return [{ morning: [], afternoon: [] }];
  const hs = (el) => [...el.querySelectorAll(':scope > [data-card]')].map((c) => c.getBoundingClientRect().height);
  const gap = parseFloat(getComputedStyle(m).rowGap) || 0;
  return packDayPages({ morning: hs(m), afternoon: hs(a) }, m.clientHeight, gap);
}

// Đo Lịch tuần: vùng chứa, từng khối ngày (phần cố định + chiều cao các hàng thẻ) -> trang
function measureWeekPages(root, week) {
  const area = root.querySelector('[data-area]');
  if (!area) return [[]];
  const sectionGap = parseFloat(getComputedStyle(area).rowGap) || 0;
  const days = week.map((w) => {
    const sec = area.querySelector(`[data-sec="${w.iso}"]`);
    const full = sec ? sec.getBoundingClientRect().height : 0;
    const grid = sec?.querySelector('[data-grid]');
    if (!grid) return { key: w.iso, overhead: full, rows: [], rowGap: 0 };
    const rows = rowHeights([...grid.querySelectorAll(':scope > [data-card]')].map((c) => c.getBoundingClientRect().height), WEEK_COLS);
    const rowGap = parseFloat(getComputedStyle(grid).rowGap) || 0;
    const rowsTotal = rows.reduce((s, h) => s + h, 0) + Math.max(0, rows.length - 1) * rowGap;
    return { key: w.iso, overhead: full - rowsTotal, rows, rowGap };
  });
  return packWeekPages(days, area.clientHeight, sectionGap);
}

// Trang slide LỊCH NGÀY: tiêu đề + 2 cột Sáng | Chiều (vùng thẻ cao cố định -> đo được chỗ trống)
function DaySlide({ day, date, page, total, measure }) {
  const empty = !day.morning.length && !day.afternoon.length && page === 0;
  return (
    <div className="h-full flex flex-col p-[1.2em] pb-[2.4em]">
      <div className="shrink-0 flex items-center gap-[0.6em] mb-[0.8em] pb-[0.5em] border-b-[0.2em] border-red-700">
        <CalendarDays className="w-[1.9em] h-[1.9em] text-red-700" />
        <h2 className="text-[1.9em] font-extrabold text-red-800 uppercase">Lịch công tác {dayName(date)}, ngày {fmtDMY(date)}</h2>
        {!measure && total > 1 && <span className="ml-auto text-[1.2em] font-bold text-red-700/80">({page + 1}/{total})</span>}
      </div>
      {empty && !measure ? (
        <div className="flex-1 flex items-center justify-center text-[2em] text-slate-500">Hôm nay không có lịch công tác.</div>
      ) : (
        <div className="flex-1 min-h-0 grid grid-cols-2 gap-[1.2em]">
          {[['sang', 'SÁNG', day.morning], ['chieu', 'CHIỀU', day.afternoon]].map(([k, label, cards]) => (
            <section key={k} className="min-h-0 flex flex-col">
              <div className="shrink-0 mb-[0.6em]">
                <h3 className="inline-block px-[0.8em] py-[0.3em] rounded-[0.4em] bg-red-700 text-white text-[1.4em] font-extrabold tracking-wider">{label}{page > 0 && !measure ? ' (tiếp)' : ''}</h3>
              </div>
              <div data-list={k} className="flex-1 min-h-0 overflow-hidden flex flex-col gap-[0.8em]">
                {cards.length
                  ? cards.map((c) => <TvCard key={c.key} c={c} big data-card="" className="shrink-0" />)
                  : page === 0 && <p className="text-[1.3em] text-slate-400 italic px-[0.4em]">Không có lịch</p>}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

// Trang slide LỊCH TUẦN: tiêu đề tuần + các khối ngày (băng tiêu đề + lưới 3 cột)
function WeekSlide({ sections, week, todayISO, page, total }) {
  const first = week[0]?.date, last = week[week.length - 1]?.date;
  return (
    <div className="h-full flex flex-col p-[1.2em] pb-[2.4em]">
      <div className="shrink-0 flex items-center gap-[0.6em] mb-[0.7em] pb-[0.4em] border-b-[0.2em] border-red-700">
        <CalendarDays className="w-[1.7em] h-[1.7em] text-red-700" />
        <h2 className="text-[1.7em] font-extrabold text-red-800 uppercase">Lịch công tác tuần{first ? ` ${fmtDM(first)} – ${fmtDMY(last)}` : ''}</h2>
        {total > 1 && <span className="ml-auto text-[1.2em] font-bold text-red-700/80">({page + 1}/{total})</span>}
      </div>
      <div data-area="" className="flex-1 min-h-0 overflow-hidden flex flex-col gap-[0.9em]">
        {sections.map(({ date, iso, cards, cont }) => {
          const isToday = iso === todayISO;
          return (
            <section key={iso} data-sec={iso} className={`shrink-0 rounded-[0.7em] overflow-hidden border-[0.15em] ${isToday ? 'border-amber-400' : 'border-red-200'}`}>
              <div className={`flex items-center gap-[0.6em] px-[0.9em] py-[0.4em] ${isToday ? 'bg-gradient-to-r from-amber-300 to-amber-200 text-red-900' : 'bg-gradient-to-r from-red-800 to-red-600 text-white'}`}>
                <CalendarDays className="w-[1.4em] h-[1.4em]" />
                <span className="text-[1.45em] font-extrabold">{dayName(date)}</span>
                <span className="text-[1.25em] font-bold opacity-90">{fmtDM(date)}</span>
                {cont && <span className="text-[1.05em] font-semibold opacity-90">(tiếp)</span>}
                {isToday && <span className="ml-auto px-[0.7em] py-[0.1em] rounded-full bg-red-700 text-white text-[0.9em] font-bold">HÔM NAY</span>}
              </div>
              {cards.length ? (
                <div data-grid="" className="grid grid-cols-3 gap-[0.7em] p-[0.7em] bg-white">
                  {cards.map((c) => <TvCard key={c.key} c={c} data-card="" />)}
                </div>
              ) : (
                <p className="px-[1em] py-[0.45em] bg-white text-[1.05em] text-slate-400 italic">Không có lịch công tác</p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

// Khóa kích thước khung (đổi -> đo lại)
function useBoxSizeKey(ref) {
  const [key, setKey] = useState('');
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => setKey(`${Math.round(e.contentRect.width)}x${Math.round(e.contentRect.height)}`));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return key;
}

// Phông chữ web nạp xong -> chiều cao chữ đổi -> đo lại
function useFontsReady() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    document.fonts?.ready?.then(() => { if (alive) setTick((t) => t + 1); });
    return () => { alive = false; };
  }, []);
  return tick;
}

function TvCard({ c, big, className = '', ...rest }) {
  return (
    <div {...rest} className={`rounded-[0.6em] border-[0.12em] ${c.atOffice ? 'border-amber-300 bg-amber-50/60' : 'border-emerald-300 bg-emerald-50/50'} ${big ? 'p-[0.8em]' : 'p-[0.6em]'} ${className}`}>
      <p className={`${big ? 'text-[1.45em]' : 'text-[1.12em]'} leading-snug font-bold text-slate-900`}>
        <span className="inline-flex items-center gap-[0.25em] mr-[0.45em] px-[0.45em] rounded-[0.35em] bg-white border border-red-300 text-red-700 font-extrabold align-[0.08em]">
          <Clock className="w-[0.9em] h-[0.9em]" />{c.time}
        </span>
        {c.content}
        {c.pending && <span className="ml-[0.4em] text-[0.75em] font-bold text-amber-700">(chờ duyệt)</span>}
      </p>
      {c.who && <p className={`${big ? 'text-[1.2em]' : 'text-[0.98em]'} mt-[0.3em] font-semibold text-red-800 flex gap-[0.35em]`}><Users className="w-[1em] h-[1em] mt-[0.2em] shrink-0" />{c.who}</p>}
      {c.atOffice ? (
        <p className={`${big ? 'text-[1.15em]' : 'text-[0.95em]'} mt-[0.3em] font-bold text-amber-800 flex gap-[0.35em]`}><Building2 className="w-[1em] h-[1em] mt-[0.2em] shrink-0" />Làm việc tại cơ quan</p>
      ) : c.location ? (
        <p className={`${big ? 'text-[1.15em]' : 'text-[0.95em]'} mt-[0.3em] text-slate-700 flex gap-[0.35em]`}><MapPin className="w-[1em] h-[1em] mt-[0.2em] shrink-0" />{c.location}</p>
      ) : null}
      {big && c.participants && <p className="mt-[0.3em] text-[1.05em] text-slate-600">Thành phần: {c.participants}</p>}
      {c.note && <p className="mt-[0.3em] text-[0.95em] italic text-sky-800">Điều chỉnh: {c.note}</p>}
    </div>
  );
}

// Thanh thời gian còn lại của Lịch ngày (mảnh, ở đáy khung)
function TimeBar({ start, ms }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setP(Math.min(1, (Date.now() - start) / ms)), 1000);
    return () => clearInterval(t);
  }, [start, ms]);
  return <div className="absolute left-0 bottom-0 h-[0.25em] bg-amber-400/80 transition-[width] duration-1000 ease-linear" style={{ width: `${p * 100}%` }} />;
}

/**
 * CUỘN TỰ ĐỘNG mượt (dịch chuyển nội dung bằng transform, không giật từng điểm ảnh):
 * dừng ở đầu -> cuộn chậm tới cuối -> dừng ở cuối -> loop ? về đầu và lặp : onDone().
 * Nội dung vừa màn hình (không cần cuộn): loop -> đứng yên; không loop -> giữ 45 giây rồi onDone().
 */
function AutoScroller({ children, config, loop = false, onDone }) {
  const outer = useRef(null);
  const inner = useRef(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const [fade, setFade] = useState(false);

  useEffect(() => {
    let raf = 0, timer = 0, stopped = false;
    let pos = 0, last = 0;
    const pauseMs = config.pauseSeconds * 1000;
    const maxScroll = () => Math.max(0, (inner.current?.scrollHeight || 0) - (outer.current?.clientHeight || 0));
    const apply = () => { if (inner.current) inner.current.style.transform = `translate3d(0, ${-pos}px, 0)`; };

    const finish = () => {
      if (stopped) return;
      if (loop) {
        setFade(true);
        timer = setTimeout(() => { pos = 0; apply(); setFade(false); timer = setTimeout(startScroll, pauseMs); }, 700);
      } else {
        doneRef.current?.();
      }
    };
    const step = (t) => {
      if (stopped) return;
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; // chặn nhảy cóc khi tab bị treo
      last = t;
      const max = maxScroll();
      pos = Math.min(max, pos + dt * scaledSpeed(config.speed, window.innerHeight));
      apply();
      if (pos >= max) { timer = setTimeout(finish, pauseMs); return; }
      raf = requestAnimationFrame(step);
    };
    const startScroll = () => {
      if (stopped) return;
      if (maxScroll() < 4) { // vừa màn hình
        if (!loop) timer = setTimeout(() => doneRef.current?.(), Math.max(45000 - pauseMs, 5000));
        else timer = setTimeout(startScroll, 30000); // kiểm tra lại (dữ liệu có thể vừa nạp thêm)
        return;
      }
      last = 0;
      raf = requestAnimationFrame(step);
    };
    pos = 0; apply();
    timer = setTimeout(startScroll, pauseMs);
    return () => { stopped = true; cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [config.pauseSeconds, config.speed, loop]);

  return (
    <div ref={outer} className="absolute inset-0 overflow-hidden">
      <div ref={inner} className={`will-change-transform transition-opacity duration-700 ${fade ? 'opacity-0' : 'opacity-100'}`}>{children}</div>
    </div>
  );
}

// ---------- tiện ích chạy màn hình ----------
function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return now;
}

// Giữ màn hình luôn sáng (Screen Wake Lock — Chrome/Edge trên trang https)
function useWakeLock() {
  useEffect(() => {
    let lock = null;
    const req = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* không hỗ trợ */ } };
    const onVis = () => { if (document.visibilityState === 'visible') req(); };
    req();
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); lock?.release?.().catch(() => {}); };
  }, []);
}

// Ẩn con trỏ chuột khi không động tới; nhắc bấm để chiếu toàn màn hình trong 10 giây đầu
function useKioskHelpers() {
  const [cursorHidden, setCursorHidden] = useState(true);
  const [hint, setHint] = useState(() => !document.fullscreenElement);
  useEffect(() => {
    let t = 0;
    const move = () => { setCursorHidden(false); clearTimeout(t); t = setTimeout(() => setCursorHidden(true), 3000); };
    window.addEventListener('mousemove', move);
    const h = setTimeout(() => setHint(false), 10000);
    return () => { window.removeEventListener('mousemove', move); clearTimeout(t); clearTimeout(h); };
  }, []);
  return { cursorHidden, hint };
}

function toggleFullscreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  } catch { /* bỏ qua */ }
}
