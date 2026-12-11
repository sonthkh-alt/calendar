# Kiến trúc & nơi sửa

Một trang (SPA), tabs bằng state trong `src/App.jsx` (không react-router).
Riêng đường link TRÌNH CHIẾU `/trinh-chieu` (màn hình LED): `main.jsx` xét pathname -> nạp động
`components/TvDisplay.jsx` thay App; `vercel.json` rewrites `/trinh-chieu` -> `/index.html`. Trang `/` không đổi.

## src/lib/
- `supabase.js` — createClient từ env (null nếu chưa cấu hình)
- `auth.js` — getSession/onAuthChange/signInWithOtp/signInWithPassword/setPassword(pw_set)/getMyProfile
- `api.js` — toàn bộ CRUD (entries, leaders, vehicles, profiles); mọi hàm trả `{data, error}`.
  Kho tệp phiếu đã ký số: `uploadSignedSlip` / `getSignedSlipUrl` / `deleteSignedSlip`
  (Supabase Storage, bucket riêng tư `phieu-dieu-xe`)
- `permissions.js` — ma trận quyền: canCreateFor / canEditEntry / canReview / canAssignVehicle / canSeeEntry / initialStatus
- `dates.js` — "tuần công tác" = Thứ Bảy → Chủ nhật tuần sau (9 ngày: cuối tuần trước + T2–T6 +
  cuối tuần sau); ngày cuối tuần (T7/CN) tính thuộc tuần làm việc KẾ TIẾP (workWeekMonday). weekStart/
  weekEnd/weekDays(9)/weekLabel theo cửa sổ này; monthGrid vẫn tuần ISO T2–CN. `sessionsOverlap` (trùng buổi/giờ)
- `constants.js` — BOOTSTRAP_ADMIN_EMAILS, ROLES, STATUS (màu), SESSIONS, VEHICLE_TYPES,
  VEHICLE_STATUS (trạng thái phiếu điều xe), VEHICLE_SLIP (mẫu phiếu), DEFAULT_DEPARTURE,
  isPrivateVehicle / hasVehicleRequest
- `vehicleSlip.js` — `buildVehicleSlipHtml` (HÀM THUẦN, dựng "Phiếu đề nghị sử dụng xe ô tô
  công vụ" theo mẫu docs/Đề nghị sử dụng xe oto.docx: A4 dọc, Times New Roman, lề 1.5/2/1/3cm)
  + `printVehicleSlip` (mở cửa sổ in riêng) + `makeSignCode`. Test: scripts/test-vehicle-slip.mjs
  (npm run test:slip)
- `vehicleSlipData.js` — HÀM THUẦN dựng dữ liệu điền phiếu, dùng CHUNG cho hộp chi tiết lịch và
  bảng Điều xe: `sameEventEntries` / `chairLeaderOf` (người đề nghị = lãnh đạo chủ trì) /
  `slipVehiclesOf` / `buildSlipPayload` / `digitalSignInfo`. Test: npm run test:slip-data
- `vehicleSlipPdf.js` — CÙNG phiếu nhưng dựng PDF THẬT bằng pdfmake (nạp động pdfmake + pdfFonts):
  `buildVehicleSlipDocDefinition` (hàm thuần), `downloadVehicleSlipPdf`, `getVehicleSlipPdfBlob`
  (dành cho tích hợp ký số trực tiếp sau này). Test: scripts/test-slip-pdf.mjs (npm run test:slip-pdf)
- `exporters.js` — `exportWeekDocx` xuất .docx (NẠP ĐỘNG docx + file-saver); bảng công văn
  A4 dọc như WeekPrintSheet; thêm "Đồng chí" trước tên cán bộ (withComrade), in đậm "(chờ
  duyệt)". `buildWeekPdfDocDefinition` (hàm thuần) + `exportWeekPdf` xuất .pdf MỘT CÚ BẤM
  bằng pdfmake (NẠP ĐỘNG pdfmake + vfs_fonts; Roboto kèm theo đủ glyph tiếng Việt; chuẩn
  hóa NFC). WeekView: "Xuất PDF" cho MỌI tài khoản; "Xuất Word" chỉ với email trong
  constants.DOCX_EXPORT_EMAILS (canExportDocx). Test: scripts/test-pdf.mjs (npm run test:pdf).

- `scheduleImport.js` — NHẬP LỊCH TỪ FILE (HÀM THUẦN): `docxTablesFromXml` (bảng Word: ô gộp dọc chép
  lại chữ, gộp ngang thêm ô rỗng), `mapColumns`/`findHeader`/`pickTable` (nhận cột theo từ khóa tiêu đề, có thứ
  tự ưu tiên), `parseDateCell` (dd/mm[/yyyy], số Excel, "ngày … tháng …", không năm -> năm gần hôm nay),
  `parseTimeCell` (Sáng/Chiều/Cả ngày, 7h30–11h00, số Excel), `splitLeadingTime`, `matchLeaders` (NGUYÊN họ tên /
  tên nhóm thành phần, không dấu, bỏ kính ngữ), `parseRows` (ô ngày trống = ngày dòng trên; dòng tiêu đề buổi),
  `assignLeaders` (cột Lãnh đạo -> suy từ Thành phần/Nội dung trong phạm vi được nhập -> lãnh đạo mặc định),
  `validateRows` (lỗi chặn / cảnh báo; trùng lịch đã có hoặc trùng dòng trong file -> bỏ chọn sẵn; PCT/Đoàn
  trùng buổi), `toCreatePayload` (đúng như ScheduleForm thêm mới: initialStatus, at_office, đề nghị xe),
  `buildTemplateSheets`. Test: npm run test:import
- `scheduleImportFile.js` — đọc tệp trong trình duyệt (NẠP ĐỘNG xlsx cho .xlsx/.xls/.csv, jszip cho .docx;
  .doc/.pdf báo lỗi rõ) + `downloadImportTemplate` (file mẫu: sheet Lich — cột ngày/giờ dạng chữ để Excel không
  đảo dd/mm —, Huong dan, Danh sach lanh dao theo quyền người tải)
- `tvDisplay.js` — TRÌNH CHIẾU LED (HÀM THUẦN): `tvConfigFromSearch` (?ngay= phút Lịch ngày, ?tocdo= px/giây
  quy về màn 1080, ?lammoi= phút nạp lại, ?dung= giây dừng đầu/cuối, ?cho=1 hiện cả chờ duyệt, ?daydu=1 hiện ĐẦY ĐỦ nội dung/thành phần (mặc định RÚT GỌN để chữ to nhất: `tvSummarize` tóm tắt nội dung > 90 ký tự, `tvMainWho` = thành phần chủ chốt) — mặc định CHỈ
  da_duyet/da_dieu_chinh), `tvCardsForDay`/`tvDay` (Sáng|Chiều)/`tvWeek` (displayWeekDays) — sắp + gộp như Lịch tuần,
  `tvFetchRange`, `lunarLabel` (âm lịch + Can Chi), `scaledSpeed`. GIAO DIỆN THEO MẪU pptx: `tvHour` (07h30'), `tvDayTitle` ("Thứ 2 (07/12)"), `tvWeekNumber` (ruy băng "Tuần NN"), `tvWeekSections` (khối ngày xen kẽ màu + tách lịch TRỰC — `isDutyContent` — thành khối cuối), `tvTidyList` (gọn Thành phần nhiều dòng). CHIA TRANG SLIDE: `packColumn` / `packDayPages` (2 cột
  Sáng|Chiều) / `rowHeights` / `packWeekPages` (khối ngày không cắt đôi nếu vừa 1 trang, dài hơn thì cắt theo hàng + "(tiếp)",
  bỏ trang chỉ toàn ngày trống), `slideDurationMs` (?trang giây + ?giaythe giây/thẻ, trần 90s) — CHỈ khi ?kieu=trang; mặc định là CUỘN CHẬM. LỊCH NGÀY VỪA 1 KHUNG: `dayLayoutCandidates` (chia cột Sáng|Chiều) / `fitScale` (dò cỡ chữ lớn nhất còn vừa) / `pickDayLayout` (TV_FIT); `tvDaySplits` (phân lịch CẢ NGÀY sang cả 2 bên Sáng | Chiều cho cân — trả vài phương án để màn hình đo, chọn cỡ chữ lớn nhất). Test: npm run test:tv
- `stats.js` — THỐNG KÊ (HÀM THUẦN): kỳ báo cáo `periodRange`/`shiftAnchor`/`comparisonRange`
  (tuần/tháng/quý/6 tháng/9 tháng/năm/tùy chọn ≤5 năm; so kỳ liền trước | cùng kỳ năm trước),
  `classifyActivity` (loại hoạt động theo từ khóa, có THỨ TỰ ưu tiên — `ACTIVITY_CATEGORIES`),
  `buildStatsReport` -> MÔ HÌNH BÁO CÁO `{ meta, kpis, sections[] }` (mỗi section: columns/rows/
  total/notes/printColumns). Gom SỰ KIỆN bằng union-find (chung group_id HOẶC ngày+buổi+nội dung+
  địa điểm). Thêm bảng = thêm 1 section ở đây, màn hình + Excel/PDF/Word tự có. Test: npm run test:stats
- `statsExport.js` — xuất mô hình báo cáo: `buildStatsWorkbook` (xlsx, mỗi bảng 1 sheet, số/ngày/%
  là kiểu thật), `buildStatsPdfDocDefinition` (pdfmake, quốc hiệu + lề Nghị định 30, Trang x/y,
  khối chữ ký), `buildStatsDocx` (docx, Times New Roman). Thư viện NẠP ĐỘNG khi bấm xuất.
- `vehicleLog.js` — NHẬT TRÌNH XE (HÀM THUẦN) trên các LẦN GHI ODO (vehicle_odo_readings):
  `buildLogbook` gom theo xe/ngày, nối chuỗi ODO (không ghi xuất phát -> lấy lần ghi trước), km ngày,
  km từng lần ghi (`delta`), loại lần ghi "không tính" khỏi số liệu nhưng vẫn trả về để hiển thị,
  đối chiếu chuyến công tác (`tripsByDate`), cảnh báo (lùi số, chênh km, >800 km/ngày, quên ghi lúc
  về, có chuyến mà chưa ghi); `suggestKind`; nhắc thay dầu `lastOilChange` + `oilStatus` (book.oil;
  buildLogbook nhận `oilReadings` = các lần thay dầu ngoài khoảng nạp, api.fetchOilChanges); `buildLogbookWorkbook` (Excel: Tổng hợp + mỗi xe 1 sheet
  + "Chi tiết các lần ghi"). Test: npm run test:logbook
- `fuel.js` — NHIÊN LIỆU & ĐỊNH MỨC (HÀM THUẦN): `buildFuelReport` (km = quãng đường theo ĐỒNG HỒ ODO
  trong kỳ = odoLast − odoFirst của sổ nhật trình, KHÔNG phải tổng km ngày; lít hóa đơn, lít theo định
  mức, tiêu hao thực tế, % vượt, tiền vượt; cảnh báo trùng số HĐ, vượt bình, sai loại, đơn giá lệch,
  thành tiền sai, biển số khác, đổ ngày không chạy, lái xe khai lệch HĐ...) + `buildFuelWorkbook`
  (Excel 3 sheet). Test: npm run test:fuel
- `ocrImage.js` — TIỀN XỬ LÝ ẢNH (HÀM THUẦN trên RGBA): `toGray`/`stretch`/`otsu`/`binarize` (tự đảo chiều chữ
  sáng nền tối)/`cleanBinary` (xóa viền khung chạm ≥2 mép, đốm nhỏ)/`findDigitRows` (TỰ DÒ dãy chữ số: ngưỡng thích
  nghi, 3 cách nới điểm, nối mảng cao bằng nhau thẳng hàng ≥4 ký tự, gộp vùng chồng nhau)/`decodeSevenSegment`
  (GIẢI MÃ CHỮ SỐ 7 ĐOẠN không cần mô hình, kiểu ssocr)/`rectToPixels`/`scaleFor`. Test: npm run test:device-ocr
- `deviceOcr.js` — ĐỌC TRÊN THIẾT BỊ (nạp động, chỉ trình duyệt): worker Tesseract.js dùng lại + tự giải phóng
  sau 2 phút ('eng', 'vie' từ CDN jsDelivr; 'ssd_int' = chữ số 7 đoạn tự host ở public/tessdata, Apache-2.0);
  `readOdoOnDevice` (vùng khoanh | vùng đã nhớ -> vùng tự dò -> cả ảnh; mỗi vùng nhiều lượt odoPassPlan, dừng
  sớm khi hợp lý so với lần ghi trước, không thì bỏ phiếu); `readInvoiceOnDevice` (XML -> parseInvoiceXml;
  PDF -> pdf.js legacy lấy chữ (`pdfTextFromData`, gom theo dòng) / XML đính kèm / PDF scan vẽ trang 1 rồi
  nhận dạng; ảnh -> Tesseract 'vie')
- `invoiceParse.js` — ĐỌC HÓA ĐƠN (HÀM THUẦN): `parseInvoiceXml` (XML hóa đơn điện tử TT78: SHDon, NLap, NBan/Ten,
  HHDVu nhiên liệu, TgTTTBSo, biển số), `parseInvoiceText` (văn bản PDF/ảnh: số HĐ, ngày, đơn vị bán, loại, biển
  số), `solveFuelTriple` (GIẢI BỘ BA lít × đơn giá (×VAT) ≈ thành tiền — xử lý số VN mơ hồ "45,500"; ưu tiên
  nhãn, thứ tự cột), `vnNumberReadings`, `findPlate`, `detectFuelType`. Test: npm run test:device-ocr
- `images.js` — `compressImage` (nén ảnh chụp đồng hồ ≤1600px JPEG trước khi tải lên)
- `odoOcr.js` — ĐỌC SỐ ODO / HÓA ĐƠN, ƯU TIÊN TRÊN MÁY (miễn phí): `recognizeOdo(blob, {lastOdo, rect, saved})`
  -> deviceOcr; CHỈ khi máy không ra số hợp lý mới hỏi `/api/ocr-odo` (Claude, tùy chọn — không có khóa thì 501,
  bỏ qua); trả `rect` vùng đọc ra số để nhớ. `readInvoice(file)` tương tự (XML không bao giờ gọi máy chủ).
  Hàm thuần `pickOdoCandidate` (bỏ TRIP; dò CHUỖI CON hợp lý khi viền dính số; dãy 7 số bỏ mép trái),
  `voteOdo`, `odoPassPlan`, `odoRegions`, `padDetected`, `checkPlausible`; vùng ODO nhớ theo xe trong
  localStorage (`loadOdoRect`/`saveOdoRect`). Test: npm run test:logbook + test:device-ocr

## api/ (Vercel Serverless — KHÔNG chạy ở vite dev)
- `admin-create-user.js` — tạo tài khoản (service_role)
- `_auth.js` — dùng chung: xác thực JWT + vai trò (tệp "_" không thành endpoint)
- `ocr-invoice.js` — đọc HÓA ĐƠN NHIÊN LIỆU (ảnh hoặc PDF -> content block `document`), chỉ
  van_phong_xe/quan_tri; JSON schema {invoice_no, invoice_date, seller, fuel_type, liters, unit_price,
  amount, plate}. maxDuration 60s (vercel.json). Test giả lập trong npm run test:ocr
- `ocr-odo.js` — (TÙY CHỌN, chỉ dùng khi máy không đọc được) đọc số ODO: xác thực JWT + vai trò module, gửi ảnh tới Claude `claude-opus-5-5`
  (@anthropic-ai/sdk, `client.beta.messages.create`, `output_config.format` JSON schema, effort `low`,
  `fallbacks: "default"`). Cần env `ANTHROPIC_API_KEY`; thiếu -> 501 (client chuyển Tesseract).
  `vercel.json` đặt maxDuration 30s. Test giả lập: npm run test:ocr
- `signAgent.js` — gọi TRỢ LÝ KÝ SỐ chạy trên máy có USB token (`http://127.0.0.1:7878`):
  `probeAgent` (dò nhanh 2,5s), `listAgentCerts`, `signPdfViaAgent` (chờ tối đa 4 phút vì phải nhập PIN).
  Đổi địa chỉ không cần build lại: `localStorage.kySoAgentUrl`.

## tools/ky-so-agent/  (chạy trên máy Lãnh đạo Văn phòng, KHÔNG deploy lên web)
- `agent.mjs` — HTTP cục bộ /health /certs /sign; CORS + Private Network Access; chỉ nghe 127.0.0.1
- `pdfsign.mjs` — @signpdf: chèn ô chữ ký + nhúng PKCS#7 vào PDF
- `winsign.mjs` + `winsign.ps1` — .NET SignedCms ký qua CSP/KSP SafeNet (hộp nhập PIN do SafeNet hiện)
- `test-local.mjs` — kiểm thử toàn bộ bằng chứng thư TỰ KÝ tạm, không cần token (`npm test`)
- README.md — hướng dẫn cài Node.js, chạy nền khi khởi động Windows, cấu hình allowOrigins

## src/components/
- `WeekView.jsx` — màn chính: bảng ngày×(Sáng/Chiều)×cột lãnh đạo; chế độ Đầy đủ/Gọn; nút In
- `ImportSchedule.jsx` — hộp **Nhập lịch từ file** (nút "Nhập từ file" cạnh "Thêm lịch" ở Lịch tuần, ai
  có canCreateAny): tải mẫu / chọn tệp -> nạp lịch đã có theo khoảng ngày của file (so trùng) -> bảng xem trước
  (lỗi, cảnh báo, chọn lại lãnh đạo từng dòng, lãnh đạo mặc định) -> tạo lần lượt từng sự kiện (createEntries)
- `TvDisplay.jsx` — trang TRÌNH CHIẾU, giao diện theo mẫu LICH_TUAN.pptx (nền kem + hoa văn trống đồng `DrumWatermark`, đỏ đô / navy / vàng đồng, ruy băng "Tuần NN", thẻ trắng `TvCard` + dòng `Row` có biểu tượng, trục thời gian chấm vàng `TimelineItem`, Lịch ngày 2 nửa Sáng kem | Chiều hồng, Lịch tuần `WeekSection` xen kẽ màu 2 cột thẻ, khung trực `DutySection`; bảng màu ghi ở đầu phần hiển thị) (mặc định CUỘN CHẬM bằng AutoScroller; tùy chọn ?kieu=trang = KIỂU SLIDE: `SlideDeck` dựng LỚP ĐO ẨN bằng chính bố cục trang `DaySlide`/`WeekSlide`
  -> đo chiều cao thẻ/khối ngày/vùng chứa -> chia trang; đo lại khi đổi dữ liệu/cỡ màn hình/phông; trượt trang + chấm chỉ trang): tự đăng nhập KHÁCH, nạp tuần hiển thị, nạp lại theo ?lammoi (và khi
  sang ngày mới; mất mạng giữ dữ liệu cũ). `TvScreen` (hiển thị, nhận dữ liệu — xem thử bằng dữ liệu giả):
  Lịch NGÀY (Sáng|Chiều; `DayBoard` đo ẩn -> TỰ CHIA CỘT + PHÓNG/THU CỠ CHỮ vừa 1 khung hình, đứng yên; chỉ cuộn khi cỡ tối thiểu vẫn không vừa) `ngay` phút -> Lịch TUẦN gọn (dừng đầu, cuộn chậm tới hết, dừng cuối)
  -> về Lịch ngày. `AutoScroller` cuộn bằng transform + requestAnimationFrame (mượt, không giật). Giữ màn hình
  sáng (Wake Lock), ẩn chuột, bấm = toàn màn hình. Chữ theo vw (clamp) để to rõ trên LED.
- `MonthView.jsx` / `DayView.jsx` — lưới tháng (click ngày → DayView), ngày chia 2 khối Sáng/Chiều
- `ScheduleForm.jsx` — modal thêm/sửa; multi-leader (1 dòng/người, chung group_id); cảnh báo mềm trùng lịch
- `ApprovalQueue.jsx` — hàng chờ PCT: Duyệt / Điều chỉnh (form inline + ghi chú bắt buộc) / Từ chối; "Duyệt cả tuần"
- `VehicleBoard.jsx` — bảng xe×tuần + panel "Đề nghị bố trí xe" (CHỈ chuyến chuyên viên đã tick
  đề nghị); phân xe -> `da_phan_xe`, Quản trị phê duyệt -> `da_duyet`; xe RIÊNG chỉ Quản trị thấy
  trong danh sách chọn; cảnh báo trùng xe (confirm) qua `findConflicts`.
  HÀNG LOẠT: chọn khoảng ngày (từ/đến, mặc định tuần đang xem) + tick nhiều chuyến ->
  `bulkAssign` (1 xe cho N chuyến) và `bulkApprove` (duyệt N phiếu + ký số lần lượt qua trợ lý)
- `AdminUsers/AdminLeaders/AdminVehicles.jsx` — tab Quản trị. AdminUsers: TẠO tài khoản (form
  + tick vai trò/Ban) gọi `api/admin-create-user.js` (Vercel Serverless, service_role) +
  phân quyền tài khoản đã có. Cần env `SUPABASE_SERVICE_ROLE_KEY` trên Vercel.
- `StatsView.jsx` — tab **Thống kê**: chọn kỳ + so sánh + phạm vi (đơn vị/lãnh đạo/trạng thái), TỰ
  NẠP dữ liệu theo kỳ (fetchEntries, độc lập với năm đang xem), thẻ chỉ tiêu, thẻ con theo nhóm
  bảng (STAT_GROUPS), biểu đồ đơn sắc, danh sách chi tiết bấm mở EntryDetail; nút Excel / PDF /
  Word (Word theo canExportDocx) + chọn bảng đưa vào bản in.
- `VehicleLogView.jsx` — tab **Nhật trình xe** (chỉ lai_xe / van_phong_xe / quan_tri; là tab MẶC ĐỊNH
  và đứng đầu với lái xe — App.tab = tabSel ?? theo vai trò). Lái xe: chọn xe (mặc định
  profiles.vehicle_id) -> form ghi ODO HÔM NAY + "Đã ghi hôm nay" + lịch sử 30 ngày (mở xem từng lần).
  Lái xe MƯỢN xe: nút "Mượn xe khác" -> chọn xe -> lần ghi tính cho xe đi (borrowed + ghi chú).
  HC-TC-QT / Quản trị: "Hôm nay x/7 xe đã ghi", tổng hợp các xe theo kỳ, sổ từng xe với mọi lần ghi +
  ảnh, "Ghi hộ lái xe", "Không tính" lần ghi nhầm (có lý do), xuất Excel. Realtime: tự nạp lại khi có
  lần ghi mới.
- `OdoForm.jsx` — `OdoReadingForm`: MỘT lần ghi = loại (CHỈ 2: Xuất phát — kèm hành trình, nhiên liệu,
  ghi chú / Ghi thêm — cũng có hành trình, nhiên liệu, ghi chú) + CHỤP ẢNH đồng hồ (bắt buộc) -> TỰ ĐỌC SỐ TRÊN MÁY (odoOcr); `OdoCropper` = KHOANH VÙNG dãy số
  trên ảnh (kéo khung, máy đọc lại trong khung + nhớ vùng theo xe); không đọc được hoặc
  lái xe báo sai -> gõ tay (lưu `odo_source` nhap_tay/sua_so + `odo_ocr`); số máy đọc bất thường phải tick
  "Đúng số này". `borrowed`/`ownerName` -> ghi chú mượn xe tự sinh. Lưu ngay, không sửa/xóa. Người quản
  lý ghi hộ: chọn ngày, giờ, lái xe. `OdoPhoto` = ảnh thu nhỏ qua link có hạn.
- `FuelPanel.jsx` — thẻ con "Nhiên liệu & định mức" của Nhật trình xe (người quản lý): ô chỉ tiêu, bảng
  từng xe + SỬA ĐỊNH MỨC tại chỗ (vehicle_fuel_norms), cảnh báo, danh sách hóa đơn (xem tệp, Sửa/Xóa
  có lý do), `InvoiceForm` (tải XML / PDF / ảnh -> máy đọc trên thiết bị (tệp gốc) -> kiểm tra -> lưu; chặn trùng
  số HĐ), xuất Excel.
- `VehicleLogAudit.jsx` — `VehicleLogAudit` (thẻ con "Lịch sử sửa/xóa": cũ -> mới từng trường, lý do,
  ảnh gốc) + `ReadingEditForm` (sửa 1 lần ghi ODO, bắt buộc lý do -> rpc edit_odo_reading).
- `FilterBar.jsx` — điều hướng tuần/tháng/ngày + lọc Ban/lãnh đạo/trạng thái
- `EntryCard.jsx` / `StatusBadge.jsx` — ô lịch + huy hiệu trạng thái dùng chung. EntryCard nhận
  `vehicles` (mảng xe của chuyến, đã lọc bỏ xe riêng) -> dòng "Xe:"; chế độ Gọn chỉ hiện dòng này
  khi lịch có đề nghị bố trí xe; kèm chip trạng thái phiếu xe
- `EntryDetail.jsx` — chi tiết lịch; khối "Đề nghị bố trí xe" (trạng thái/số người/nơi xuất phát/
  xe/ý kiến), nút Phê duyệt điều xe (Quản trị) và **In Phiếu điều xe** (sau khi duyệt)

## Nạp dữ liệu (App.jsx)
- Khoảng fetch = lưới tháng chứa `anchor` (luôn phủ tuần/ngày đang xem); refetch sau mỗi mutation (không realtime)
- Badge "Chờ duyệt" đếm entries `cho_duyet` trong khoảng đã nạp

## In ấn
- `@media print` trong `src/index.css`: A4 ngang, Times New Roman, đen trắng
- Vùng in: phần tử `.print-root`; tiêu đề `.print-header` chỉ hiện khi in; `.no-print` ẩn khi in
