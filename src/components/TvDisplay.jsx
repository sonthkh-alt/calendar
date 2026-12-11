import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Users, UserRound, Landmark, Building2, PhoneCall, WifiOff } from 'lucide-react';
import { getSession, signInWithPassword, GUEST } from '../lib/auth';
import { fetchEntries, fetchLeaders } from '../lib/api';
import { UNIT_NAME } from '../lib/constants';
import { dayName, fmtDMY, fmtDM, toISODate, parseISO } from '../lib/dates';
import {
  tvConfigFromSearch, tvDay, tvWeek, tvWeekSections, tvWeekNumber, tvDayTitle, tvTidyList, tvDaySplits, tvFetchRange, lunarLabel, scaledSpeed,
  slideDurationMs, packDayPages, packWeekPages, rowHeights,
  dayLayoutCandidates, fitScale, pickDayLayout,
} from '../lib/tvDisplay';

const WEEK_COLS = 2; // số cột thẻ lịch mỗi ngày ở Lịch tuần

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
// GIAO DIỆN THEO MẪU TRÌNH CHIẾU "LICH_TUAN.pptx": nền kem + hoa văn trống đồng mờ, đỏ đô / xanh navy / vàng
// đồng, thẻ trắng bo góc đổ bóng nhẹ, trục thời gian chấm vàng, hai nửa Sáng (kem) | Chiều (hồng nhạt), ruy băng
// "Tuần NN", khung "TRỰC LÃNH ĐẠO VĂN PHÒNG". Bảng màu:
//   kem #f7f1e2 · hồng #f8e3df · navy #102a5c · đỏ đô #a5142f · đỏ sẫm #7d1529 · vàng #c8a24a (nhãn #b08a3c)
export function TvScreen({ leaders, entries, updatedAt, error, ready = true, config }) {
  const now = useClock();
  const todayISO = toISODate(now);
  const today = useMemo(() => parseISO(todayISO), [todayISO]); // chỉ đổi khi sang ngày mới
  const pend = config.includePending, full = config.full; // full (?daydu=1) = không rút gọn nội dung / thành phần
  const day = useMemo(() => tvDay(entries, leaders, today, { includePending: pend, full }), [entries, leaders, today, pend, full]);
  const dayBalanced = useMemo(() => tvDaySplits(day)[0], [day]); // kiểu lật trang: lịch cả ngày chia cân 2 bên
  const week = useMemo(() => tvWeek(entries, leaders, today, { includePending: pend, full }), [entries, leaders, today, pend, full]);
  const sections = useMemo(() => tvWeekSections(week), [week]); // các ngày (xen kẽ màu) + khối TRỰC nếu có
  const weekNo = useMemo(() => tvWeekNumber(today), [today]);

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

  const title = mode === 'day'
    ? `Lịch công tác ${tvDayTitle(today)}`
    : `Lịch công tác tuần${week.length ? ` (${fmtDM(week[0].date)} – ${fmtDM(week[week.length - 1].date)})` : ''}`;

  return (
    <div
      className={`fixed inset-0 flex flex-col overflow-hidden bg-[#f7f1e2] text-[#2d2a26] select-none ${cursorHidden ? 'cursor-none' : ''}`}
      style={{ fontSize: 'clamp(14px, 1.12vw, 48px)' }}
      onClick={toggleFullscreen}
    >
      <DrumWatermark />
      <TvHeader now={now} title={title} weekNo={weekNo} />

      <div className="relative flex-1 min-h-0 overflow-hidden">
        {!ready ? (
          <Centered>Đang tải lịch công tác…</Centered>
        ) : config.style === 'slide' ? (
          mode === 'day' ? (
            <SlideDeck key={`sd${cycle}`} kind="day" day={dayBalanced} config={config} loop />
          ) : (
            <SlideDeck key={`sw${cycle}`} kind="week" sections={sections} todayISO={todayISO} config={config} onDone={backToDay} />
          )
        ) : mode === 'day' ? (
          <DayBoard key={`d${cycle}`} day={day} config={config} />
        ) : (
          <AutoScroller key={`w${cycle}`} config={config} onDone={backToDay}>
            <WeekBoard sections={sections} todayISO={todayISO} />
          </AutoScroller>
        )}
        {mode === 'day' && <TimeBar start={modeStart} ms={dayMs} key={`bar${cycle}`} />}
      </div>

      <div className="relative flex items-center justify-between px-[1.6em] py-[0.35em] border-t-[0.12em] border-[#e3d2a4] text-[0.78em] text-[#8a7b60]">
        <span>
          {mode === 'day'
            ? `Lịch hôm nay · chuyển sang Lịch tuần sau ${config.dayMinutes} phút`
            : config.style === 'slide'
              ? 'Lịch tuần · tự chuyển trang, hết tuần trở về Lịch hôm nay'
              : 'Lịch tuần · tự cuộn tới hết rồi trở về Lịch hôm nay'}
        </span>
        <span className="flex items-center gap-[0.4em]">
          {error && <span className="flex items-center gap-[0.3em] font-semibold text-[#a5142f]"><WifiOff className="w-[1.1em] h-[1.1em]" /> Mất kết nối — đang hiển thị dữ liệu đã tải</span>}
          {updatedAt && <span>Cập nhật lúc {pad(updatedAt.getHours())}:{pad(updatedAt.getMinutes())} · tự làm mới mỗi {config.refreshMinutes} phút</span>}
        </span>
      </div>

      {hint && (
        <div className="absolute bottom-[3em] left-1/2 -translate-x-1/2 px-[1.2em] py-[0.6em] rounded-full bg-[#102a5c] text-[0.9em] text-white animate-fadeUp">
          Bấm vào màn hình (hoặc phím F11) để chiếu toàn màn hình
        </div>
      )}
    </div>
  );
}

const pad = (n) => String(n).padStart(2, '0');
const Centered = ({ children }) => <div className="h-full flex items-center justify-center text-[1.6em] text-[#8a7b60]">{children}</div>;

// Màu theo khối xen kẽ (như mẫu: nửa trái kem + chữ navy, nửa phải hồng nhạt + chữ đỏ đô)
const ALT_BG = 'bg-[#f8e3df]';
const headColor = (alt) => (alt ? 'text-[#a5142f]' : 'text-[#102a5c]');
const CARD = 'bg-white border-[0.08em] border-[#e3d2a4] shadow-[0_0.18em_0.55em_rgba(122,92,30,0.16)]';

// Hoa văn trống đồng (nét mảnh, rất mờ) làm nền như mẫu
function DrumWatermark() {
  const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn((i * 360) / n));
  const star = Array.from({ length: 28 }, (_, i) => {
    const r = i % 2 ? 26 : 66, a = (i * Math.PI) / 14;
    return `${(r * Math.sin(a)).toFixed(1)},${(-r * Math.cos(a)).toFixed(1)}`;
  }).join(' ');
  return (
    <svg
      aria-hidden viewBox="-500 -500 1000 1000" fill="none" stroke="#b8923f" strokeWidth="2.5"
      className="absolute left-1/2 top-1/2 w-[150vh] h-[150vh] -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-[0.13]"
    >
      {[70, 118, 126, 190, 198, 268, 276, 350, 358, 430, 438, 492].map((r) => <circle key={r} r={r} />)}
      <polygon points={star} />
      {ring(56, (a) => <line key={`t${a}`} x1="0" y1="-134" x2="0" y2="-182" transform={`rotate(${a})`} />)}
      {ring(18, (a) => <path key={`b${a}`} d="M-26 -222 L0 -250 L26 -222 M0 -250 L0 -212" transform={`rotate(${a})`} />)}
      {ring(36, (a) => <circle key={`c${a}`} cx="0" cy="-313" r="12" transform={`rotate(${a})`} />)}
      {ring(48, (a) => <path key={`z${a}`} d="M-26 -366 L0 -422 L26 -366" transform={`rotate(${a})`} />)}
    </svg>
  );
}

function TvHeader({ now, title, weekNo }) {
  return (
    <>
      <div className="relative flex items-center gap-[1em] pl-[1.6em] pr-[10.6em] py-[0.4em]">
        <img src="/quoc-huy.svg" alt="" className="w-[3.7em] h-[3.7em] shrink-0" />
        <div className="min-w-0">
          <p className="text-[0.9em] font-bold uppercase tracking-wide text-[#102a5c] truncate">{UNIT_NAME}</p>
          <p className="text-[2.2em] leading-[1.15] font-extrabold text-[#a5142f] truncate">{title}</p>
        </div>
        <div className="ml-auto flex items-center gap-[1.4em] shrink-0">
          <div className="flex items-center gap-[0.9em]">
            <p className="text-[2.7em] leading-none font-extrabold tabular-nums text-[#102a5c]">{pad(now.getHours())}:{pad(now.getMinutes())}<span className="text-[0.5em] text-[#b08a3c]">:{pad(now.getSeconds())}</span></p>
            <div className="pl-[0.9em] border-l-[0.14em] border-[#c8a24a]">
              <p className="text-[1.05em] leading-snug font-semibold text-[#102a5c]">{dayName(now)}, {fmtDMY(now)}</p>
              <p className="text-[0.85em] leading-snug text-[#8a7b60]">Âm lịch: {lunarLabel(now)}</p>
            </div>
          </div>
        </div>
        {/* Ruy băng "Tuần NN" treo ở góc trên phải (như mẫu): viền vàng 2 bên, đuôi chẻ */}
        <div className="absolute right-[1.6em] top-0 w-[7.8em] h-[4.75em] bg-[#c8a24a] [clip-path:polygon(0_0,100%_0,100%_100%,50%_80%,0_100%)]">
          <div className="absolute inset-y-0 left-[0.22em] right-[0.22em] bg-[#a5142f] flex items-start justify-center pt-[0.8em] [clip-path:polygon(0_0,100%_0,100%_97%,50%_77%,0_97%)]">
            <span className="text-[1.45em] font-extrabold text-white whitespace-nowrap">Tuần {weekNo}</span>
          </div>
        </div>
      </div>
      <div className="relative h-[0.22em] bg-[#c8a24a]" />
    </>
  );
}

// ---------- LỊCH NGÀY: 2 nửa Sáng | Chiều — TỰ CHIA CỘT + PHÓNG/THU CỠ CHỮ cho vừa 1 khung hình ----------
/**
 * Một LỚP ĐO ẨN dựng cùng nội dung; thử mọi cách chia cột (buổi nhiều lịch được nhiều cột hơn) và dò cỡ chữ
 * lớn nhất mà vẫn vừa chiều cao khung -> hiển thị đứng yên, không cuộn. Đo lại khi đổi dữ liệu / cỡ màn hình /
 * phông chữ. Chỉ khi chữ đã nhỏ tới mức tối thiểu vẫn không vừa mới cuộn chậm (dự phòng).
 */
function DayBoard({ day, config }) {
  const empty = !day.morning.length && !day.afternoon.length;
  const boxRef = useRef(null);
  const measRefs = useRef([]);
  const sizeKey = useBoxSizeKey(boxRef);
  const fonts = useFontsReady();
  // Các phương án PHÂN LỊCH CẢ NGÀY sang 2 bên (đầu tiên = cân nhất); đo thật từng phương án × từng cách chia cột
  const variants = useMemo(() => tvDaySplits(day), [day]);
  const [fit, setFit] = useState({ v: 0, cols: [1, 1], scale: 1, fits: true });

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (empty || !box) return;
    const avail = box.clientHeight;
    if (avail < 20) return;
    const results = [];
    variants.forEach((va, v) => {
      const grid = measRefs.current[v];
      if (!grid) return;
      const lists = grid.querySelectorAll('[data-list]');
      const heightAt = (cols) => (scale) => {
        grid.style.fontSize = `${scale}em`;
        grid.style.gridTemplateColumns = gridCols(cols);
        lists[0].style.columnCount = cols[0];
        lists[1].style.columnCount = cols[1];
        return grid.offsetHeight;
      };
      for (const cols of dayLayoutCandidates(va.morning.length, va.afternoon.length)) results.push({ v, cols, ...fitScale(heightAt(cols), avail) });
    });
    if (!results.length) return;
    const best = pickDayLayout(results);
    setFit((f) => (f.v === best.v && f.cols[0] === best.cols[0] && f.cols[1] === best.cols[1] && f.fits === best.fits
      && Math.abs(f.scale - best.scale) < 0.005 ? f : best));
  }, [variants, empty, sizeKey, fonts]);
  const shown = variants[fit.v] || variants[0];

  return (
    <div ref={boxRef} className="absolute inset-0 overflow-hidden">
      {empty ? <EmptyDay /> : (
        <>
          <div aria-hidden className="absolute inset-x-0 top-0 invisible pointer-events-none">
            {variants.map((va, v) => (
              <SessionGrid key={v} day={va} cols={[1, 1]} scale={1} gridRef={(el) => { measRefs.current[v] = el; }} />
            ))}
          </div>
          {fit.fits ? (
            <div className="absolute inset-0"><SessionGrid day={shown} cols={fit.cols} scale={fit.scale} fill /></div>
          ) : (
            <AutoScroller loop config={config}>
              <SessionGrid day={shown} cols={fit.cols} scale={fit.scale} />
            </AutoScroller>
          )}
        </>
      )}
    </div>
  );
}

// Ngày không có lịch: 1 thẻ trắng lớn, chữ giữa (như ô "làm việc tại cơ quan" của mẫu)
const EmptyDay = () => (
  <div className="absolute inset-0 flex items-center justify-center p-[2em]">
    <div className={`${CARD} rounded-[1.4em] px-[3em] py-[2.2em] text-[2.1em] font-bold text-[#4a443a] text-center`}>Hôm nay không có lịch công tác.</div>
  </div>
);

const gridCols = (cols) => `minmax(0, ${cols[0]}fr) minmax(0, ${cols[1]}fr)`;
const PANEL_PAD = 'px-[1.4em] pt-[0.5em]';
const PANEL_HEAD = 'mb-[0.3em] text-[1.9em] leading-tight font-extrabold';

// Hai nửa Sáng (kem) | Chiều (hồng nhạt): mỗi buổi chia `cols` cột trục thời gian (mục xếp dọc theo thứ tự,
// không cắt đôi). fill = kéo nền 2 nửa cao hết khung.
function SessionGrid({ day, cols, scale, gridRef, fill }) {
  return (
    <div ref={gridRef} className={`grid ${fill ? 'min-h-full' : ''}`} style={{ fontSize: `${scale}em`, gridTemplateColumns: gridCols(cols) }}>
      {[['Sáng', day.morning, cols[0], false], ['Chiều', day.afternoon, cols[1], true]].map(([label, cards, n, alt]) => (
        <section key={label} className={`min-w-0 ${PANEL_PAD} ${alt ? ALT_BG : ''}`}>
          <h3 className={`${PANEL_HEAD} ${headColor(alt)}`}>{label}</h3>
          <div data-list={label} style={{ columnCount: n, columnGap: '1.2em' }}>
            {cards.length
              ? cards.map((c) => <TimelineItem key={c.key} c={c} hideTime={c.time === label} />)
              : <p className="text-[1.3em] text-[#8a7b60] italic pb-[0.9em]">Không có lịch</p>}
          </div>
        </section>
      ))}
    </div>
  );
}

// Một mốc trên TRỤC THỜI GIAN: chấm vàng + nhãn giờ, thẻ lịch bên dưới; đường vàng chạy suốt chiều cao mục.
// hideTime: nhãn giờ trùng tên buổi (vd "Sáng" trong nửa Sáng) -> bỏ nhãn, chấm vàng đứng cạnh thẻ.
function TimelineItem({ c, hideTime, className = '', ...rest }) {
  return (
    <div {...rest} className={`relative pl-[1.7em] pb-[0.7em] [break-inside:avoid] ${className}`}>
      <span className="absolute left-[0.47em] top-[0.5em] bottom-0 w-[0.16em] bg-[#c8a24a]" />
      <span className={`absolute left-0 ${hideTime ? 'top-[0.75em]' : 'top-[0.12em]'} w-[1.1em] h-[1.1em] rounded-full bg-[#c8a24a]`} />
      {!hideTime && <p className="mb-[0.3em] text-[1.3em] leading-[1.05] font-bold text-[#3b352b]">{c.time}</p>}
      <TvCard c={c} big />
    </div>
  );
}

// ---------- LỊCH TUẦN: mỗi ngày 1 khối xen kẽ kem / hồng, tiêu đề "Thứ 2 (07/12)", trục vàng + thẻ 2 cột ----------
function WeekBoard({ sections, todayISO }) {
  return (
    <div>
      {sections.map((s) => (s.duty ? <DutySection key={s.iso} s={s} /> : <WeekSection key={s.iso} s={s} isToday={s.iso === todayISO} />))}
    </div>
  );
}

function WeekSection({ s, isToday }) {
  const { date, iso, cards, alt, cont } = s;
  return (
    <section data-sec={iso} className={`shrink-0 px-[1.6em] pt-[0.6em] pb-[0.9em] ${alt ? ALT_BG : ''}`}>
      <div className="flex items-center gap-[0.7em] mb-[0.45em]">
        <h3 className={`text-[1.9em] leading-tight font-extrabold ${headColor(alt)}`}>{tvDayTitle(date)}</h3>
        {cont && <span className={`text-[1.15em] font-semibold ${headColor(alt)}`}>(tiếp)</span>}
        {isToday && <span className="px-[0.8em] py-[0.12em] border-x-[0.22em] border-[#c8a24a] bg-[#a5142f] text-white text-[0.95em] font-extrabold tracking-wide">HÔM NAY</span>}
      </div>
      <div className="relative pl-[2em]">
        <span className="absolute left-[0.47em] top-[0.4em] bottom-0 w-[0.16em] bg-[#c8a24a]" />
        <span className="absolute left-0 top-0 w-[1.1em] h-[1.1em] rounded-full bg-[#c8a24a]" />
        {cards.length ? (
          <div data-grid="" className="grid grid-cols-2 gap-[0.7em]">
            {cards.map((c) => <TvCard key={c.key} c={c} data-card="" />)}
          </div>
        ) : (
          <p className="text-[1.1em] leading-[1.1] text-[#8a7b60] italic">Không có lịch công tác</p>
        )}
      </div>
    </section>
  );
}

// Khung "TRỰC LÃNH ĐẠO VĂN PHÒNG (12/12 – 13/12)" — viền đỏ sẫm, nền vàng kem, biểu tượng điện thoại 24/7
function DutySection({ s }) {
  return (
    <section data-sec={s.iso} className="shrink-0 px-[1.6em] py-[0.9em]">
      <div className="flex items-center gap-[1.3em] rounded-[1.1em] border-[0.28em] border-[#7d1529] bg-[#f6e8bd] px-[1.5em] py-[0.8em]">
        <div className="shrink-0 flex items-center gap-[0.3em] text-[#7d1529]">
          <PhoneCall className="w-[3.4em] h-[3.4em]" strokeWidth={1.8} />
          <span className="text-[1.9em] font-extrabold">24/7</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[1.9em] leading-tight font-extrabold uppercase text-[#7d1529]">{s.duty.title} ({s.duty.range}){s.cont ? ' (tiếp)' : ''}</p>
          <div data-grid="" className="grid grid-cols-1">
            {s.cards.map((l) => <p key={l.key} data-card="" className="text-[1.4em] leading-snug text-[#1f1b16]"><b className="font-bold">{l.label}:</b> {l.text}</p>)}
          </div>
        </div>
      </div>
    </section>
  );
}

// ===================== KIỂU SLIDE =====================
/**
 * Bộ trình chiếu slide. Một LỚP ĐO ẨN dựng toàn bộ nội dung bằng CHÍNH bố cục của trang slide -> đọc chiều
 * cao thẻ / khối ngày / vùng chứa -> xếp trang (packDayPages / packWeekPages). Đo lại khi đổi dữ liệu, đổi cỡ
 * màn hình, phông chữ nạp xong.
 * loop: lật vòng mãi (Lịch ngày); không loop: lật tới trang cuối rồi onDone() (Lịch tuần).
 */
function SlideDeck({ kind, day, sections, todayISO, config, loop = false, onDone }) {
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
    setPages(kind === 'day' ? measureDayPages(root) : measureWeekPages(root, sections));
  }, [kind, day, sections, sizeKey, fontsTick]);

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
    const byIso = Object.fromEntries(sections.map((w) => [w.iso, w]));
    const secs = pages?.[cur]
      ? pages[cur].filter((p) => byIso[p.key]).map((p) => {
        const w = byIso[p.key], k = secCols(w);
        return { ...w, cards: w.cards.slice(p.from * k, p.to * k), cont: p.cont };
      })
      : sections;
    return { sections: secs, count: secs.reduce((t, x) => t + x.cards.length, 0) };
  }, [kind, day, sections, pages, cur]);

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
    ? <DaySlide day={measure ? day : view.day} page={cur} measure={measure} />
    : <WeekSlide sections={measure ? sections : view.sections} todayISO={todayISO} />);

  return (
    <div className="absolute inset-0">
      <div key={`${kind}-${cur}`} className="absolute inset-0 animate-tvSlideIn">{render(false)}</div>
      <div ref={measureRef} aria-hidden className="absolute inset-0 invisible pointer-events-none overflow-hidden">{render(true)}</div>
      {!still && (
        <div className="absolute right-[1.6em] bottom-[0.6em] flex items-center gap-[0.6em] text-[0.95em] font-bold text-[#102a5c]">
          {n > 1 && (
            <span className="flex gap-[0.35em]">
              {Array.from({ length: n }, (_, i) => (
                <span key={i} className={`h-[0.55em] rounded-full transition-all duration-500 ${i === cur ? 'w-[1.8em] bg-[#a5142f]' : 'w-[0.55em] bg-[#c8a24a]'}`} />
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

// Số cột lưới của 1 khối Lịch tuần (khối TRỰC: mỗi dòng 1 hàng)
const secCols = (s) => (s.duty ? 1 : WEEK_COLS);

// Đo Lịch ngày: chiều cao vùng chứa của mỗi nửa + chiều cao từng mục -> trang
function measureDayPages(root) {
  const col = (k) => root.querySelector(`[data-list="${k}"]`);
  const m = col('sang'), a = col('chieu');
  if (!m || !a) return [{ morning: [], afternoon: [] }];
  const hs = (el) => [...el.querySelectorAll(':scope > [data-card]')].map((c) => c.getBoundingClientRect().height);
  const gap = parseFloat(getComputedStyle(m).rowGap) || 0;
  return packDayPages({ morning: hs(m), afternoon: hs(a) }, m.clientHeight, gap);
}

// Đo Lịch tuần: vùng chứa, từng khối (phần cố định + chiều cao các hàng thẻ) -> trang
function measureWeekPages(root, sections) {
  const area = root.querySelector('[data-area]');
  if (!area) return [[]];
  const sectionGap = parseFloat(getComputedStyle(area).rowGap) || 0;
  const days = sections.map((w) => {
    const sec = area.querySelector(`[data-sec="${w.iso}"]`);
    const full = sec ? sec.getBoundingClientRect().height : 0;
    const grid = sec?.querySelector('[data-grid]');
    if (!grid) return { key: w.iso, overhead: full, rows: [], rowGap: 0 };
    const rows = rowHeights([...grid.querySelectorAll(':scope > [data-card]')].map((c) => c.getBoundingClientRect().height), secCols(w));
    const rowGap = parseFloat(getComputedStyle(grid).rowGap) || 0;
    const rowsTotal = rows.reduce((t, h) => t + h, 0) + Math.max(0, rows.length - 1) * rowGap;
    return { key: w.iso, overhead: full - rowsTotal, rows, rowGap };
  });
  return packWeekPages(days, area.clientHeight, sectionGap);
}

// Trang slide LỊCH NGÀY: 2 nửa Sáng | Chiều (vùng mục cao cố định -> đo được chỗ trống)
function DaySlide({ day, page, measure }) {
  const empty = !day.morning.length && !day.afternoon.length && page === 0;
  if (empty && !measure) return <EmptyDay />;
  return (
    <div className="h-full grid grid-cols-2">
      {[['sang', 'Sáng', day.morning, false], ['chieu', 'Chiều', day.afternoon, true]].map(([k, label, cards, alt]) => (
        <section key={k} className={`min-h-0 flex flex-col ${PANEL_PAD} pb-[2.2em] ${alt ? ALT_BG : ''}`}>
          <h3 className={`shrink-0 ${PANEL_HEAD} ${headColor(alt)}`}>{label}{page > 0 && !measure ? ' (tiếp)' : ''}</h3>
          <div data-list={k} className="flex-1 min-h-0 overflow-hidden flex flex-col">
            {cards.length
              ? cards.map((c) => <TimelineItem key={c.key} c={c} hideTime={c.time === label} data-card="" className="shrink-0" />)
              : page === 0 && <p className="text-[1.3em] text-[#8a7b60] italic">Không có lịch</p>}
          </div>
        </section>
      ))}
    </div>
  );
}

// Trang slide LỊCH TUẦN: các khối ngày (và khối TRỰC) xếp dọc
function WeekSlide({ sections, todayISO }) {
  return (
    <div className="h-full flex flex-col pb-[2.2em]">
      <div data-area="" className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {sections.map((s) => (s.duty ? <DutySection key={s.iso} s={s} /> : <WeekSection key={s.iso} s={s} isToday={s.iso === todayISO} />))}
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

// Một dòng thông tin trong thẻ: biểu tượng đỏ sẫm + nhãn đậm + nội dung (như mẫu: "Địa điểm: …", "Thành phần: …")
function Row({ icon, label, big, children }) {
  const Icon = icon;
  return (
    <p className={`${big ? 'text-[1.15em]' : 'text-[1.12em]'} mt-[0.3em] flex gap-[0.45em] leading-snug text-[#2d2a26]`}>
      <Icon className="w-[1.15em] h-[1.15em] mt-[0.12em] shrink-0 text-[#7d1529]" />
      <span className="min-w-0"><b className="font-bold">{label}</b> {children}</span>
    </p>
  );
}

// Thẻ lịch trắng bo góc. big = Lịch ngày (giờ nằm trên trục thời gian, có Thành phần);
// gọn = Lịch tuần (giờ là nhãn vàng đầu dòng).
function TvCard({ c, big, className = '', ...rest }) {
  return (
    <div {...rest} className={`${CARD} rounded-[0.9em] ${big ? 'px-[0.9em] py-[0.6em]' : 'px-[0.85em] py-[0.6em]'} ${className}`}>
      <p className={`${big ? 'text-[1.4em]' : 'text-[1.3em]'} leading-snug font-bold text-[#102a5c]`}>
        {!big && <span className="inline-block mr-[0.5em] px-[0.5em] rounded-[0.35em] bg-[#b08a3c] text-white">{c.time}</span>}
        {c.content}
        {c.pending && <span className="ml-[0.4em] text-[0.75em] font-bold text-[#a5142f]">(chờ duyệt)</span>}
      </p>
      {c.atOffice ? (
        <p className={`${big ? 'text-[1.1em]' : 'text-[1.05em]'} mt-[0.35em]`}>
          <span className="inline-flex items-center gap-[0.4em] px-[0.7em] py-[0.1em] border-y-[0.14em] border-[#c8a24a] bg-[#102a5c] font-bold text-white">
            <Building2 className="w-[1em] h-[1em] shrink-0 text-[#e3c676]" />Làm việc tại cơ quan
          </span>
        </p>
      ) : c.location ? (
        <Row icon={MapPin} label="Địa điểm:" big={big}>{c.location}</Row>
      ) : null}
      {c.brief ? (
        c.main && <Row icon={Users} label="Thành phần:" big={big}>{c.main}</Row>
      ) : (
        <>
          {c.who && <Row icon={c.groupLabel ? Landmark : UserRound} label={c.groupLabel ? 'Đơn vị:' : 'Lãnh đạo:'} big={big}>{c.who}</Row>}
          {big && c.participants && <Row icon={Users} label="Thành phần:" big>{tvTidyList(c.participants)}</Row>}
        </>
      )}
      {c.note && <p className={`${big ? 'text-[1.05em]' : 'text-[1em]'} mt-[0.3em] italic text-[#a5142f]`}>Điều chỉnh: {c.note}</p>}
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
  return <div className="absolute left-0 bottom-0 h-[0.25em] bg-[#c8a24a] transition-[width] duration-1000 ease-linear" style={{ width: `${p * 100}%` }} />;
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
