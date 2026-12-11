# Nhật ký dự án

## 2026-12-11 (sau nữa) — Trình chiếu LED: lịch "CẢ NGÀY" được phân sang CẢ 2 BÊN Sáng | Chiều
- Trước: lịch cả ngày nằm hết bên Sáng -> bên Sáng chật (3 cột hẹp), bên Chiều gần trống, chữ nhỏ.
- Nay (`tvDaySplits`): các lịch cả ngày Ở CUỐI (ưu tiên thấp hơn) được chuyển sang ĐẦU bên Chiều cho 2 bên cân nhau
  (cân theo ước lượng số dòng chữ của thẻ, không chỉ đếm thẻ); thẻ vẫn mang nhãn "Cả ngày". Lịch buổi sáng / buổi chiều
  / có giờ giữ nguyên bên của mình. Chỉ 1 lịch cả ngày, hoặc bên Chiều đã nhiều hơn -> không chuyển.
- Màn hình đo thật 3 phương án (cân nhất, chuyển ít hơn 1 thẻ, nhiều hơn 1 thẻ) × mọi cách chia cột rồi chọn phương
  án cho CỠ CHỮ LỚN NHẤT (`DayBoard`: mỗi phương án 1 lớp đo ẩn). Kiểu lật trang (?kieu=trang) dùng phương án cân nhất.
- Kiểm chứng (Chrome thật, dữ liệu giả tuần 50, 7 lịch trong đó 5 cả ngày): trước 6 | 1 thẻ, 3+1 cột; nay 4 | 3 thẻ,
  2+2 cột, tiêu đề thẻ ~32px -> ~34px và các dòng phụ không còn bị xuống dòng; 1920×1080 và 1366×768 đều vừa khít, 0
  thẻ bị cắt; kiểu lật trang không tràn. test:tv 71/71.

## 2026-12-11 (sau) — Trình chiếu LED: RÚT GỌN nội dung để CHỮ TO NHẤT
- Yêu cầu: chữ trên màn hình to nhất có thể; nội dung dài thì tóm tắt; Thành phần chỉ ghi thành phần chủ chốt / chung
  nhất / lãnh đạo cao nhất.
- Mặc định /trinh-chieu nay là bản RÚT GỌN (xem đầy đủ như cũ: `?daydu=1`):
  - Nội dung dài hơn 90 ký tự được tóm tắt (`tvSummarize`): giữ các vế đầu (ngăn bởi ";") còn vừa; vế đầu quá dài thì
    cắt ở ranh giới từ; có cắt thì thêm "…". Nội dung ngắn giữ nguyên văn.
  - Mỗi thẻ chỉ còn MỘT dòng "Thành phần:" (`tvMainWho`): tên nhóm/đơn vị nếu lịch nhập theo nhóm (gộp từ 3 nhóm trở
    lên -> "Thường trực HĐND tỉnh và các thành phần khác"); không thì lãnh đạo cao nhất (STT nhỏ nhất): 1 người ->
    "Đ/c Họ tên, chức danh chính", nhiều người -> "Đ/c … và N đ/c khác". Bỏ dòng "Đơn vị:/Lãnh đạo:" riêng và danh sách
    Thành phần dài (văn bản tự do) khỏi màn hình.
- Nhường chỗ cho nội dung: đầu trang thấp hơn (đồng hồ nằm ngang với ngày/âm lịch, bỏ 2 nút "Lịch hôm nay | Lịch tuần"
  — tiêu đề đã nói rõ; sửa luôn tiêu đề Lịch tuần bị cắt "…"); Lịch ngày bỏ nhãn giờ trùng tên buổi ("Sáng" trong nửa
  Sáng); lề thẻ gọn hơn. Cỡ chữ tối đa của Lịch ngày nới 1,5 -> 2,25 lần (ngày ít lịch chữ rất to). Lịch tuần: tiêu đề
  thẻ 1,12 -> 1,3em, dòng phụ 0,98 -> 1,12em.
- Kết quả đo (Chrome thật, dữ liệu giả theo tuần 50, 1920×1080): Lịch ngày 7 lịch — chữ tiêu đề thẻ ~25px -> ~32px,
  vừa khít, 0 thẻ bị cắt; kiểu lật trang: Lịch ngày 4 trang -> 2 trang, không tràn. test:tv 63/63.
- Thẻ giữ `contentFull` (nguyên văn) + `main` + cờ `brief`; khung TRỰC vẫn ghi đủ họ tên, chức vụ.

## 2026-12-11 — Trình chiếu LED: giao diện theo MẪU TRÌNH CHIẾU "LICH_TUAN_50.pptx" (form, màu, cách xem lịch)
- Theo yêu cầu: bỏ giao diện xanh navy tối (09/12), dựng lại /trinh-chieu giống file mẫu: nền KEM (#f7f1e2) + hoa văn
  trống đồng nét mảnh rất mờ, tiêu đề ĐỎ ĐÔ (#a5142f), chữ/tiêu đề phụ XANH NAVY (#102a5c), điểm nhấn VÀNG ĐỒNG
  (#c8a24a), thẻ lịch TRẮNG bo góc viền vàng nhạt + bóng nhẹ, phông Be Vietnam Pro (vốn đã nạp ở index.html).
- Đầu trang: quốc huy + tên cơ quan + tiêu đề "Lịch công tác Thứ 6 (11/12)" / "Lịch công tác tuần (07/12 – 13/12)",
  đồng hồ + âm lịch, RUY BĂNG "Tuần 50" treo góc trên phải, vạch vàng dưới đầu trang.
- LỊCH NGÀY: hai nửa Sáng (nền kem, chữ navy) | Chiều (nền hồng nhạt #f8e3df, chữ đỏ đô) như slide 2 của mẫu; mỗi
  lịch là 1 mốc trên TRỤC THỜI GIAN (chấm vàng + nhãn giờ, thẻ bên dưới); trong thẻ: nội dung đậm + các dòng có biểu
  tượng "Địa điểm:", "Đơn vị:/Lãnh đạo:", "Thành phần:". Vẫn tự chia cột + phóng/thu cỡ chữ vừa 1 khung hình.
- LỊCH TUẦN: mỗi ngày 1 khối xen kẽ kem / hồng, tiêu đề "Thứ 2 (07/12)" (navy / đỏ đô xen kẽ), nhãn "HÔM NAY", trục
  vàng bên trái, thẻ 2 cột (trước 3 cột) với giờ là nhãn vàng đầu dòng. "Làm việc tại cơ quan" = dải navy viền vàng.
- Giờ viết kiểu lịch công tác `07h30'` (trước 07:30). Thành phần nhập nhiều dòng gạch đầu dòng được nối thành 1 đoạn.
- KHUNG "TRỰC LÃNH ĐẠO VĂN PHÒNG (12/12 – 13/12)" như slide 4: lịch có nội dung bắt đầu bằng "Trực lãnh đạo / Trực cơ
  quan / Trực Văn phòng" được tách khỏi ngày, gom vào khung viền đỏ sẫm cuối Lịch tuần (điện thoại 24/7, mỗi ngày 1
  dòng "Thứ Bảy, ngày 12/12: Đ/c …, chức vụ"). Không có lịch trực thì không hiện khung.
- Hàm thuần mới (tvDisplay.js): `tvHour`, `isDutyContent`, `tvWeekSections`, `tvDayTitle`, `tvWeekNumber`, `tvTidyList`;
  thẻ có thêm `duty`, `whoFull`. Kiểu lật trang (?kieu=trang) dùng chung giao diện mới.
- Kiểm chứng: test:tv 51/51; Chrome thật dữ liệu giả theo đúng tuần 50: Lịch ngày vừa khít 1920×1080 và 1366×768 (0 mục
  bị cắt), kiểu lật trang 4 trang ngày + 5 trang tuần không trang nào tràn, đủ 20 thẻ + khung trực; Lịch tuần cuộn được.
- LƯU Ý: nền sáng diện tích lớn từng bị đánh giá là chói trên bảng LED chất lượng thấp (xem mục 09/12) — nếu chói,
  giảm độ sáng bảng LED hoặc báo lại để làm thêm tùy chọn nền tối.

## 2026-12-09 — Trình chiếu LED: giao diện XANH hiện đại, dịu mắt cho bảng LED chất lượng thấp
- Nền xanh navy tối đặc (#0a1628, khung #0f2139) thay nền đỏ + khung trắng ngà: nền sáng diện tích lớn trên LED
  rẻ gây chói, loang sáng, lộ lệch màu giữa các module. Chữ trắng ngà (#e6edf5), không trắng tinh.
- Bỏ gradient (LED độ sâu màu thấp hiện thành sọc) và viền mảnh 1px (nhòe/răng cưa theo bước điểm ảnh);
  thẻ lịch dùng vạch trái dày 0,3em: xanh da trời = lịch thường, vàng dịu = làm việc tại cơ quan.
- Nhấn màu bão hòa vừa phải: tiêu đề/giờ #7cc8f2, lãnh đạo #9cc8f0, địa điểm #b8c7d9, "HÔM NAY" nền vàng #e9c46a.
- Đã chụp ảnh 1920×1080 Lịch ngày + Lịch tuần (dữ liệu giả).

## 2026-12-04 (tối, sau) — Trình chiếu LED: Lịch ngày 3 phút rồi chuyển Lịch tuần (trước 5 phút)
- TV_DEFAULTS.dayMinutes 5 -> 3; vẫn chỉnh được bằng ?ngay=.

## 2026-12-04 (tối) — Trình chiếu LED: LỊCH NGÀY tự sắp cột + phóng/thu cỡ chữ cho vừa 1 khung hình
- Lịch ngày (kiểu cuộn mặc định) không cuộn nữa: lớp đo ẩn thử mọi cách chia cột (Sáng/Chiều, tổng 2–5 cột, buổi
  nhiều lịch được nhiều cột hơn; thẻ xếp dọc theo thứ tự, không cắt đôi) và dò cỡ chữ lớn nhất còn vừa khung
  (hệ số 0,55–1,5 so với cỡ chuẩn; ngang nhau thì chọn ít cột). Ít lịch -> chữ to; nhiều lịch -> nhiều cột, chữ nhỏ
  lại. Đo lại khi đổi dữ liệu / cỡ màn hình / phông. Chỉ khi chữ đã nhỏ tối thiểu vẫn không vừa mới cuộn chậm.
- Hàm thuần tvDisplay: `dayLayoutCandidates`, `fitScale`, `pickDayLayout` (TV_FIT). test:tv 41/41.
- Kiểm chứng Chrome thật (dữ liệu giả): 1920×1080 — 2 lịch: chữ tối đa; 7 lịch: 2+2 cột; 11 lịch (9 sáng): 4+1 cột;
  1366×768 — 10 lịch: 3+2 cột; đều vừa khít, 0 thẻ bị cắt. 26 lịch/ngày -> chuyển sang cuộn.

## 2026-12-04 (chiều, cuối) — Trình chiếu LED: dừng 5 giây ở đầu và cuối trang (trước 10 giây)
- TV_DEFAULTS.pauseSeconds 10 -> 5; vẫn chỉnh được bằng ?dung=.

## 2026-12-04 (chiều, sau) — Trình chiếu LED trở lại MẶC ĐỊNH CUỘN CHẬM
- Theo yêu cầu: không lật trang nữa. /trinh-chieu mặc định cuộn chậm như bản đầu (Lịch ngày -> sau 5 phút Lịch
  tuần cuộn từ đầu tới hết -> về Lịch ngày). Kiểu slide giữ lại làm TÙY CHỌN: ?kieu=trang.

## 2026-12-04 (chiều) — Trình chiếu LED chuyển sang KIỂU SLIDE (lật trang)
- /trinh-chieu mặc định chia nội dung thành các TRANG VỪA KHÍT MÀN HÌNH (đo chiều cao thẻ thật trên lớp ẩn, đúng
  bố cục trang), mỗi trang trượt vào nhẹ, đứng yên để đọc rồi sang trang sau; có chấm chỉ trang + "Trang i/n" +
  thanh thời gian. Không còn chữ chạy -> dễ đọc từ xa.
- Lịch ngày: 2 cột Sáng | Chiều chia trang độc lập; vừa 1 trang thì đứng yên, nhiều trang thì lật vòng; sau
  ?ngay phút -> Lịch tuần lật từng trang tới hết -> về Lịch ngày. Ngày vừa 1 trang KHÔNG bị cắt đôi; ngày dài hơn
  1 trang cắt theo hàng, ghi "(tiếp)"; trang chỉ toàn ngày không có lịch bị bỏ.
- Thời gian 1 trang = ?trang (mặc định 12 giây) + ?giaythe (mặc định 3 giây) × số thẻ, tối đa 90 giây.
  Kiểu cuộn cũ vẫn dùng được: ?kieu=cuon.
- Kiểm chứng: test:tv 31/31; Chrome thật dữ liệu giả 1920×1080 và 1366×768: đủ 12/12 thẻ ngày, 34/34 thẻ tuần,
  không trang nào tràn, vòng ngày -> tuần -> ngày đúng nhịp.

## 2026-12-04 — Đường link TRÌNH CHIẾU cho màn hình LED tầng 1: /trinh-chieu
- https://calendar-beta-lac.vercel.app/trinh-chieu (trang chính "/" giữ nguyên để nhập / xem).
- Mặc định LỊCH NGÀY (hôm nay, 2 khối Sáng | Chiều, chữ lớn); sau 5 phút -> LỊCH TUẦN (gọn): dừng 10 giây ở
  đầu, cuộn CHẬM (~22 px/giây trên màn 1080, tự tỉ lệ theo chiều cao màn) tới hết, dừng 10 giây, rồi về Lịch
  ngày; lặp mãi. Lịch ngày dài hơn màn hình cũng tự cuộn chậm, lặp lại. Nạp lại dữ liệu mỗi 60 phút (và
  ngay khi sang ngày mới) mà không làm gián đoạn; mất mạng thì giữ dữ liệu đang chiếu + báo nhỏ ở chân trang.
- Đầu trang: quốc huy, tên cơ quan, đồng hồ, thứ/ngày, âm lịch (Can Chi). Chỉ chiếu lịch ĐÃ DUYỆT / ĐÃ ĐIỀU
  CHỈNH (màn hình công cộng); `?cho=1` để hiện cả chờ duyệt. Không hiện thông tin xe.
- Chỉnh không cần sửa mã: `?ngay=5&tocdo=22&lammoi=60&dung=10`.
- Tự vào bằng tài khoản KHÁCH; giữ màn hình sáng (Wake Lock), ẩn con trỏ chuột, bấm vào màn hình = toàn màn
  hình (hoặc chạy Chrome `--kiosk`).
- Kiểm chứng: `npm run test:tv` 15/15 (bắt được lỗi ?dung trống bị hiểu thành 0 giây — đã sửa); ảnh 1920×1080
  cả 2 chế độ; đo THẬT trong Chrome qua DevTools: cuộn đều ~20 px/giây, tới cuối dừng rồi về Lịch ngày, lặp.

## 2026-11-30 — NHẬP LỊCH TỪ FILE cho cán bộ các Ban / Văn phòng
- Nút **"Nhập từ file"** (Lịch tuần, cạnh "Thêm lịch"; ai có quyền nhập lịch đều thấy) -> hộp nhập 3 bước:
  chọn tệp (hoặc **Tải file mẫu Excel**) -> **bảng xem trước** từng dòng -> "Nhập N lịch".
- Nhận: **Excel theo mẫu** (.xlsx/.xls/.csv — Ngày, Buổi, Từ giờ, Đến giờ, Lãnh đạo/Nhóm, Nội dung, Địa điểm,
  Thành phần, Làm việc tại cơ quan, Đề nghị xe, Số người, Nơi xuất phát, Chuyên viên đề nghị) và **Word lịch
  tuần dạng bảng** (.docx — Ngày | Thời gian | Nội dung | Địa điểm | Thành phần, như bản "Xuất Word"; ô Ngày
  gộp dọc, ngày trống gộp ngang đều đọc đúng; bỏ hậu tố "(chờ duyệt)"). Cột nhận theo TỪ KHÓA tiêu đề nên file
  tự soạn có tên cột khác chút vẫn đọc được; tiêu đề có thể nằm dưới phần tên văn bản.
- Lãnh đạo mỗi dòng: cột Lãnh đạo (họ tên hoặc tên Nhóm thành phần -> group_label) -> không có thì tìm họ tên
  trong Thành phần/Nội dung (chỉ trong phạm vi mình được nhập) -> lãnh đạo mặc định chọn trên hộp; sửa được từng
  dòng trong bảng xem trước.
- Kiểm tra: LỖI (không nhập) = thiếu/sai ngày, thiếu nội dung, thiếu địa điểm (trừ tại cơ quan), không rõ lãnh
  đạo, lãnh đạo ngoài quyền; CẢNH BÁO = ngày đã qua, không rõ buổi (tạm Cả ngày), lãnh đạo suy đoán, PCT/Đoàn
  trùng buổi, bỏ lãnh đạo ngoài quyền; TRÙNG lịch đã có (nạp theo khoảng ngày của file) hoặc trùng dòng trước ->
  bỏ chọn sẵn. Mỗi dòng = 1 sự kiện (group_id riêng), trạng thái theo đúng quy trình (permissions.initialStatus;
  tại cơ quan -> da_duyet; đề nghị xe -> de_xuat).
- File mẫu: ví dụ + sheet "Danh sach lanh dao" theo đúng quyền người tải; cột ngày/giờ định dạng CHỮ để Excel
  máy cài kiểu Mỹ không đảo 08/12 thành 12/08.
- Thêm phụ thuộc trực tiếp `jszip` (vốn có sẵn qua docx) để đọc .docx; xlsx/jszip nạp động.
- Kiểm chứng: `npm run test:import` 71/71 (ngày/giờ, nhận cột, khớp tên, quyền cb_ban/cb_tonghop, trùng,
  payload; tệp THẬT: Word dựng bằng thư viện docx, file mẫu xlsx ghi rồi đọc lại, CSV UTF-8 BOM). Đã xem ảnh
  giao diện bảng xem trước (Chrome headless). Lint + build xanh.

## 2026-10-16 (chiều) — ĐỌC SỐ ODO + HÓA ĐƠN MIỄN PHÍ, NGAY TRÊN ĐIỆN THOẠI / MÁY TÍNH
- Yêu cầu: không dùng khóa API trả phí; xử lý bằng tài nguyên thiết bị. Khóa AI giờ chỉ là TÙY CHỌN (chỉ gọi
  khi máy không ra số hợp lý); không đặt `ANTHROPIC_API_KEY` thì không tốn gì.
- **ODO:** `deviceOcr.readOdoOnDevice` — vùng lái xe khoanh | vùng đã nhớ của xe -> TỰ DÒ dãy chữ số
  (`ocrImage.findDigitRows`) -> cả ảnh; mỗi vùng: GIẢI MÃ 7 ĐOẠN không mô hình (`decodeSevenSegment`, kiểu ssocr)
  + Tesseract mô hình chữ số 7 đoạn `ssd_int` (public/tessdata, Apache-2.0) + mô hình 'eng', ảnh xám / nhị phân
  (tự đảo chiều, xóa viền); dừng sớm khi số hợp lý so với lần ghi trước, không thì bỏ phiếu. `pickOdoCandidate`
  dò chuỗi con khi viền dính vào số. Giao diện: nút **"Khoanh vùng số để máy đọc lại"** (kéo khung trên ảnh) —
  vùng được NHỚ theo xe (localStorage) nên lần sau máy tự đọc đúng; nhãn "đọc trên máy".
- **Hóa đơn:** nhận thêm tệp **XML hóa đơn điện tử** (TT78 — đọc chính xác tuyệt đối, tức thì); PDF -> pdf.js lấy
  chữ trong tệp (cả XML đính kèm; PDF scan thì vẽ trang rồi nhận dạng); ảnh -> Tesseract tiếng Việt. Số lít /
  đơn giá / thành tiền tìm bằng GIẢI BỘ BA lít × đơn giá (×VAT) ≈ thành tiền (xử lý số mơ hồ "45,500"). Đọc được
  một phần vẫn điền sẵn phần đã đọc.
- Đo trên 16 ảnh đồng hồ mô phỏng (LCD 7 đoạn, LCD cam, TFT; cả bảng / chụp gần; nhiễu, mờ, nghiêng, lóa):
  KHÔNG khoanh vùng tự đọc đúng 13/16 lượt (Tesseract nguyên bản trước đây: 0/8 với ảnh cả bảng đồng hồ);
  khoanh vùng: đúng 4/4 ảnh khi có lần ghi trước. Số sai vẫn bị chặn bởi đối chiếu lần ghi trước (bắt xác nhận / gõ tay).
- Kiểm chứng: `npm run test:device-ocr` (chọn số, tiền xử lý, XML, văn bản, PDF thật qua pdf.js, Tesseract
  THẬT trên ảnh mô phỏng); chạy THẬT trong Chrome: ảnh đồng hồ -> tự đọc 55.330 (~2 giây), khoanh vùng -> đọc
  đúng, chụp lại -> dùng vùng đã nhớ; hóa đơn XML 12 ms / PDF 1,1 s / ảnh phiếu in 2 s đều đúng mọi trường.

## 2026-10-16 — Nhật trình xe: NHIÊN LIỆU & ĐỊNH MỨC, sửa/xóa có lưu vết, lái xe xuất sổ
- **(1) Nhiên liệu & định mức** (thẻ con mới, chỉ Phòng HC-TC-QT / Quản trị): định mức lít/100 km + loại
  nhiên liệu + dung tích bình cho từng xe (bảng `vehicle_fuel_norms`, sửa tại chỗ); TẢI HÓA ĐƠN ảnh/PDF
  -> `api/ocr-invoice.js` (Claude) tự đọc số HĐ, ngày, đơn vị bán, loại, lít, đơn giá, thành tiền, biển số
  -> người nhập kiểm tra -> lưu (`fuel_invoices`, tệp gốc trong kho, kết quả máy đọc giữ ở ocr_data);
  chưa có ANTHROPIC_API_KEY thì nhập tay. Tổng hợp theo kỳ: km theo ĐỒNG HỒ ODO, lít theo định mức, lít
  HĐ, lít lái xe khai, tiêu hao thực tế, % vượt, thành tiền, tiền vượt định mức. 11 loại cảnh báo (vượt
  định mức 10%/20%, trùng số HĐ kể cả HĐ năm trước, vượt dung tích bình, nhiều HĐ/ngày vượt bình, sai
  loại NL, đơn giá lệch >15% mức phổ biến, thành tiền ≠ lít × đơn giá, biển số trên HĐ khác xe (gợi ý xe
  đúng), đổ NL ngày xe không ghi ODO, lái xe khai lệch HĐ, khai đổ NL nhưng chưa có HĐ / chạy nhiều
  không có HĐ, chưa có định mức). Xuất Excel "Báo cáo nhiên liệu" (tổng hợp / hóa đơn / cảnh báo).
- **(2) Sửa / xóa nhật trình có lưu vết:** người quản lý có nút Sửa / Xóa trên từng lần ghi (và trên hóa
  đơn) — BẮT BUỘC lý do (rpc edit_* / delete_*). Trigger CSDL ghi mọi UPDATE/DELETE vào
  `vehicle_log_audit` (nội dung cũ + mới, lý do, người, lúc) — không bỏ qua được, không ai xóa được lịch
  sử; ảnh/tệp gốc giữ lại. Nhãn "Đã sửa" trên lần ghi; thẻ con "Lịch sử sửa/xóa" đối chiếu cũ → mới
  từng trường + ảnh gốc.
- **(3) Lái xe xuất sổ nhật trình:** nút "Xuất sổ" ở mục 30 ngày gần nhất -> chọn tháng -> Excel sổ của
  xe đang chọn (cùng mẫu sổ quản lý).
- Phát hiện khi test: km để tính nhiên liệu PHẢI là quãng đường theo đồng hồ ODO trong kỳ (gồm quãng
  giữa các ngày), không phải tổng km ngày của nhật trình.
- Kiểm chứng: test:fuel 31/31, test:ocr 23/23 (thêm đọc hóa đơn), các bộ cũ xanh; PGlite: lái xe/PCT bị
  chặn sửa/xóa/định mức/hóa đơn, thiếu lý do bị chặn, lịch sử ghi đủ cũ/mới (cả sửa thẳng REST), không xóa
  được lịch sử; ảnh giao diện 3 thẻ con.

## 2026-10-15 (tối) — "Ghi thêm" cũng có Hành trình, Nhiên liệu, Ghi chú
- OdoForm: ba ô Hành trình / Nhiên liệu đổ / Ghi chú hiện cho CẢ "Xuất phát" lẫn "Ghi thêm" (trước chỉ
  Xuất phát); lưu route / fuel_liters / note cho mọi loại lần ghi. Sổ nhật trình vốn đã cộng nhiên liệu và
  gom hành trình của mọi lần ghi trong ngày nên không đổi gì thêm.

## 2026-10-15 (chiều) — Nhắc THAY DẦU mỗi 5.000 km (tính năng phụ, không làm rối màn hình)
- Mốc thay dầu: lái xe tick **"Lần ghi này là lúc thay dầu"** ngay trong form ghi ODO (cột mới
  `vehicle_odo_readings.oil_change`); mốc ban đầu do Quản trị nhập ở Quản trị → Xe công vụ (cột mới
  `vehicles.oil_change_odo`). Mốc dùng = số ODO lớn hơn; lần ghi bị "Không tính" thì bỏ qua.
- Hiển thị tối giản: dưới 4.500 km KHÔNG hiện gì. Từ 4.500 km: lái xe thấy 1 dòng vàng "Sắp đến hạn
  thay dầu" + ô tick thay dầu nổi màu; từ 5.000 km: dòng đỏ "Đến hạn thay dầu". Phòng HC-TC-QT: nhãn nhỏ
  trên thẻ xe ở ô "Hôm nay" + cột "Thay dầu" trong bảng tổng hợp; nhãn "Thay dầu" trên lần ghi; Excel
  thêm cột ODO thay dầu / km từ lần thay dầu / Thay dầu (chi tiết).
- Mốc cũ nằm ngoài khoảng ngày đang xem vẫn đúng nhờ `api.fetchOilChanges` (nạp riêng các lần thay dầu).
- Kiểm chứng: test:logbook 73/73 (mốc, ngưỡng, mốc ngoài kỳ, lần không tính); PGlite: lái xe đánh dấu
  được, chỉ Quản trị sửa mốc trên bảng xe; ảnh giao diện lái xe + quản lý.

## 2026-10-15 — Nhật trình xe: TỰ ĐỌC SỐ ODO TỪ ẢNH, mượn xe, chỉ 2 loại ghi
- **Đọc số tự động:** lái xe chỉ CHỤP ẢNH đồng hồ, không gõ số. `api/ocr-odo.js` (Vercel) gửi ảnh tới
  Claude `claude-opus-5-5` (@anthropic-ai/sdk 0.130, JSON schema {found, odo, unit, note}, effort low,
  `fallbacks: "default"`), lời nhắc: chỉ lấy ODO tổng, bỏ TRIP/giờ/nhiệt độ/quãng đường còn lại, không
  đoán. Cần env **ANTHROPIC_API_KEY** trên Vercel; chưa có -> trình duyệt tự dùng **Tesseract.js**
  (dự phòng, chọn số hợp lý so với lần ghi trước). Không đọc được -> BẮT gõ tay; lái xe thấy số sai
  -> "Gõ lại số". Số bất thường (lùi / nhảy >2.000 km) phải tick "Đúng số này".
- **Lưu vết nguồn số:** cột mới `odo_source` (may_doc | nhap_tay | sua_so) + `odo_ocr`; sổ nhật trình
  cảnh báo "lái xe sửa số máy đọc (máy đọc X → ghi Y)" và ghi chú "số nhập tay"; nhãn trên từng lần ghi;
  Excel thêm cột Nguồn số ODO.
- **Mượn xe:** nút "Mượn xe khác" -> chọn xe; lần ghi tính vào nhật trình XE ĐI, cột `borrowed` + ghi
  chú tự sinh "Lái xe Chân mượn xe 36A-00342 (xe của lái xe Châu)"; thanh tiêu đề chuyển màu cam; nhãn
  "Mượn xe" trong sổ + cột Mượn xe trong Excel.
- **Chỉ 2 loại ghi:** Xuất phát (kèm nội dung hành trình, nhiên liệu, ghi chú) và Ghi thêm (chỉ ảnh).
  Loại "Về" chỉ còn ở dữ liệu cũ. Cảnh báo mới: ngày đã qua mà lần ghi cuối vẫn là Xuất phát.
- Kiểm chứng: test:logbook 60/60 (gồm chọn số ODO từ văn bản, mượn xe, nguồn số); test:ocr 17/17 (hàm
  máy chủ với SDK + Supabase giả lập: xác thực, phân quyền, tham số gửi Claude, đọc kết quả, lỗi);
  Tesseract thật đọc đúng 55.266 trên ảnh đồng hồ dựng sẵn (bỏ TRIP 123,4); PGlite: cột mới + check
  nguồn số; ảnh giao diện 3 trạng thái (máy đọc được / không đọc được / mượn xe).
- CHƯA gọi Claude thật (máy dev không có khóa API) — cần thử với ảnh đồng hồ thật sau khi đặt khóa.

## 2026-10-14 (chiều) — Nhật trình xe: BẮT BUỘC số ODO + ảnh, ghi nhận mọi lần, không chờ duyệt
- Yêu cầu: lái xe vào thẳng module; mỗi lần cập nhật phải VỪA nhập ODO VỪA chụp ảnh; mọi dữ liệu
  trong ngày được ghi lại và hiển thị ngay không chờ phê duyệt; lái xe không xóa được cái đã ghi.
- **Mô hình mới:** bảng `vehicle_odo_readings` — mỗi lần ghi 1 dòng (Xuất phát / Về / Ghi thêm), check
  constraint bắt buộc `odo` + `photo_path`; RLS cho lái xe CHỈ INSERT (đúng ngày hôm nay giờ VN, giờ ghi
  ±15 phút, đứng tên mình); không UPDATE/DELETE; kho ảnh: lái xe không xóa/sửa ảnh được. Bỏ trạng thái
  chờ xác nhận. Người quản lý không xóa, chỉ đánh dấu "Không tính" lần ghi nhầm (giữ + hiển thị gạch
  ngang, có lý do) và "Ghi hộ lái xe" (chọn ngày, giờ, lái xe; vẫn bắt buộc số + ảnh).
- Dữ liệu `vehicle_logs` (mô hình sáng nay) được chuyển sang bảng mới trong schema.sql (idempotent);
  bảng cũ giữ lại, không còn dùng.
- **App:** tab mặc định theo vai trò (`tabSel ?? (lai_xe ? 'logbook' : 'week')`) -> lái xe vào thẳng
  Nhật trình xe, không chớp qua Lịch tuần; với lái xe tab này đứng đầu. Quản lý tự cập nhật (realtime).
- Excel thêm sheet "Chi tiết các lần ghi" (kể cả lần không tính + lý do).
- Kiểm chứng: test:logbook 44/44; chạy THẬT schema + migration trên PGlite: thiếu ảnh / thiếu số bị
  chặn, lái xe ghi lùi ngày / tự đặt giờ bị chặn, lái xe sửa / xóa / tự hủy = 0 dòng, quản lý đánh dấu
  không tính + ghi hộ được, dữ liệu cũ chuyển đúng 1 lần qua 2 lượt chạy. Đã xem ảnh giao diện.

## 2026-10-14 — 7 TÀI KHOẢN LÁI XE + module NHẬT TRÌNH XE (cập nhật ODO hằng ngày)
- **Tài khoản:** migration `2026-10-14-tai-khoan-lai-xe.sql` tạo chau / quyet / dung / quang / chan / tu /
  tien (@thanhhoa.gov.vn, mật khẩu `123`, vai trò mới `lai_xe`), gắn xe theo `vehicles.driver_name`
  (dự phòng theo biển số; danh sách lấy từ bản sao lưu 29/09/2026). Chỉ ghi lúc tạo mới.
- **Đăng nhập bằng tên ngắn:** gõ "chan" -> chan@thanhhoa.gov.vn (áp dụng mọi tài khoản cùng tên miền);
  ô đăng nhập đổi thành "Email hoặc tên đăng nhập".
- **schema.sql:** vai trò `lai_xe`; `profiles.vehicle_id`; bảng `vehicle_logs` + RLS theo vai trò
  (`can_use_vehicle_log`, `is_vehicle_log_manager`); bucket riêng tư `nhat-trinh-xe`; realtime.
  `is_app_writer()` (migration audit-log-rls) loại `lai_xe` -> lái xe không ghi được lịch công tác.
- **Tab "Nhật trình xe"** (chỉ lái xe / HC-TC-QT / Quản trị; lái xe đăng nhập vào thẳng tab này):
  lái xe nhập ODO lúc xuất phát + lúc về bằng GÕ SỐ hoặc CHỤP/CHỌN ẢNH (tự nén ≤1600px), hành trình
  gợi ý từ chuyến được phân trên lịch, nhiên liệu; tự sửa trong 7 ngày khi chưa xác nhận.
  HC-TC-QT/Quản trị: "Hôm nay x/7 xe đã cập nhật", tổng hợp các xe theo kỳ (km, ngày chạy, chuyến,
  nhiên liệu, lít/100 km), sổ từng xe với cảnh báo, đọc số từ ảnh, xác nhận lẻ/hàng loạt, xuất Excel.
- Quản trị → Tài khoản: vai trò Lái xe có ô chọn xe phụ trách. Lái xe không thấy tab Thống kê.
- Kiểm chứng: `npm run test:logbook` 36/36; chạy THẬT schema.sql + toàn bộ migration 2 lượt trên
  PGlite (Postgres giả lập auth/storage): 7 tài khoản đúng xe, mật khẩu 123 khớp, RLS chặn lái xe tự
  xác nhận / sửa dòng đã xác nhận, PCT không đọc được nhật trình. Đã xem ảnh giao diện (điện thoại 375px).

## 2026-10-13 — Tab THỐNG KÊ: số liệu + xuất báo cáo Excel / PDF / Word
- Tab mới **"Thống kê"** (trước Quản trị) cho mọi tài khoản làm việc (không cho khách/người xem).
- **Kỳ báo cáo** theo thông lệ cơ quan: Tuần / Tháng / Quý / 6 tháng / 9 tháng / Năm / Tùy chọn (≤5
  năm), nút kỳ trước/sau/kỳ hiện tại; **so sánh** kỳ liền trước hoặc cùng kỳ năm trước (9 tháng luôn
  so cùng kỳ). Phạm vi: chọn nhiều đơn vị (như bộ lọc lịch, gồm "Trưởng các Ban"), một lãnh đạo,
  lịch được tính (đã duyệt + chờ duyệt | chỉ đã duyệt | cả từ chối). Tab TỰ NẠP dữ liệu theo kỳ.
- **Bảng số liệu:** tổng hợp 19 chỉ tiêu (có tăng/giảm), theo đơn vị, theo lãnh đạo (sự kiện/buổi/
  ngày/sáng-chiều/ngoài-tại cơ quan/cuối tuần/giám sát/khảo sát/TXCT/tiếp dân), theo loại hoạt
  động (14 loại, phân loại tự động theo từ khóa có ưu tiên; "phối hợp" không bị nhầm "họp", "lễ tân"
  không nhầm "lễ"), diễn biến theo ngày/tuần/tháng (tự chọn theo độ dài kỳ) + thứ/buổi, địa bàn
  xã/phường (dùng chung `constants.communeKey` với cảnh báo trùng địa điểm — tách khỏi App.jsx),
  địa điểm; duyệt lịch (trạng thái, người duyệt + thời gian xử lý, người nhập + tỉ lệ ĐÚNG HẠN);
  điều xe (trạng thái phiếu, tần suất từng xe, nhu cầu theo đơn vị); **cảnh báo** (chờ duyệt quá
  hạn, thiếu địa điểm, lãnh đạo trùng giờ, phiếu xe quá hạn/sắp đi chưa phân xe/chưa ký số);
  danh sách chi tiết (lọc, bấm mở chi tiết lịch).
- **Xuất:** Excel (mỗi bảng 1 sheet + sheet thông tin & phương pháp; số, %, ngày là kiểu thật; có
  bộ lọc), PDF (quốc hiệu, địa danh-ngày theo NĐ30, lề 3/2/1,5/2 cm, đánh số mục La Mã, Trang x/y,
  khối chữ ký Người lập biểu / Lãnh đạo Văn phòng, ghi chú phương pháp), Word (cùng bố cục, Times New
  Roman; chỉ email trong DOCX_EXPORT_EMAILS). Chọn bảng đưa vào bản in (mặc định bỏ Danh sách chi
  tiết + Địa điểm). Bản in tự lược cột cho vừa A4 dọc; Excel luôn đủ cột.
- Kiểm chứng: `npm run test:stats` 91/91 (kỳ báo cáo, phân loại, cách đếm, phạm vi, quyền, cảnh báo,
  xuất thật PDF->pdf-parse, xlsx đọc lại, docx->document.xml). Đã xem ảnh trang PDF + giao diện.

## 2026-08-20 — SỬA LỖI: Phòng HC-TC-QT không thấy chuyến có đề nghị xe khi lịch còn chờ duyệt
- Triệu chứng: tài khoản điều xe thấy huy hiệu tab "Điều xe = 3" nhưng danh sách chỉ có 1 chuyến;
  lịch "Tham dự Đoàn công tác..." (Ban, trạng thái Chờ duyệt, đã tick đề nghị xe) KHÔNG hiện ra.
- Nguyên nhân: `permissions.entryNeedsVehicleOk` yêu cầu lịch phải `da_duyet`/`da_dieu_chinh` mới
  vào bảng điều xe (quy tắc có từ trước khi có quy trình phiếu xe), trong khi huy hiệu
  `vehicleTodoCounts` lại đếm theo `vehicle_status` -> hai chỗ lệch nhau.
- Sửa: đã có ĐỀ NGHỊ BỐ TRÍ XE (`vehicle_status != 'none'`) thì vào bảng điều xe NGAY, kể cả lịch
  còn chờ duyệt (lịch bị TỪ CHỐI vẫn bị loại như cũ). Chuyến như vậy có thêm nhãn vàng
  **"Lịch chờ duyệt"** để Phòng HC-TC-QT biết mà cân nhắc. Huy hiệu và danh sách nay khớp nhau.
- Test mới `npm run test:rules` (13/13) khoá quy tắc này + cách đếm việc theo SỰ KIỆN của từng vai trò.

## 2026-08-19 — Phiếu điều xe ghi tên CHUYÊN VIÊN ĐỀ NGHỊ (đầy đủ họ tên)
- Khối "Đề nghị bố trí xe" trong ScheduleForm (hiện cả khi THÊM và khi SỬA lịch — chỉ ẩn khi tick
  "Làm việc tại cơ quan") thêm ô **Chuyên viên đề nghị (họ và tên)**, bắt buộc khi có đề nghị xe.
  Mặc định điền họ tên tài khoản đang nhập, SỬA ĐƯỢC (nhập hộ đồng chí khác / tài khoản dùng chung).
- schema.sql: `schedule_entries.vehicle_requester_name text`.
- Phiếu in ra (cả PDF ký số lẫn bản in nhanh) có dòng **"Chuyên viên đề nghị: <họ tên>"** ngay dưới
  Địa điểm xuất phát — khác với "Tên tôi là" (là LÃNH ĐẠO CHỦ TRÌ). Không nhập tay thì lấy họ tên
  hồ sơ tài khoản đã đề nghị/tạo lịch.
- Hiển thị thêm: hộp chi tiết lịch ("Chuyên viên đề nghị: …") và danh sách ở tab Điều xe
  ("CV đề nghị: …") để Phòng HC-TC-QT biết liên hệ ai.
- Sửa tên chuyên viên trên lịch ĐÃ DUYỆT phiếu -> tính là đổi thông tin chuyến, phiếu quay lại
  "chờ Lãnh đạo Văn phòng duyệt" để ký lại (tránh bản PDF đã ký ghi sai người).
- Test: test:slip-data 22/22, test:slip-pdf 21/21, test:slip 15/15.

## 2026-08-19 — Phân xe & phê duyệt HÀNG LOẠT cho nhiều ngày (tab Điều xe)
- **Khoảng ngày:** panel "Đề nghị bố trí xe" thêm ô *Từ ngày … đến ngày …* (mặc định = tuần đang
  xem, đổi tuần thì tự bám theo cho tới khi người dùng tự chỉnh; có nút "Về tuần đang xem").
  Lưới xe×ngày phía trên vẫn theo tuần.
- **Chọn nhiều chuyến:** ô tick trên từng chuyến + chọn nhanh "Tất cả chờ phân xe (N)" /
  "Tất cả chờ duyệt (M)" / "Chọn tất cả" / "Bỏ chọn".
- **Phân xe hàng loạt:** chọn 1 xe -> gán cho mọi chuyến đã chọn (mỗi chuyến áp cho CẢ NHÓM đơn vị),
  cảnh báo gộp số chuyến bị trùng giờ trước khi chạy; có thanh tiến trình "Đang phân xe i/N".
- **Phê duyệt + ký số hàng loạt (Quản trị):** nhập ý kiến MỘT lần -> ghi phê duyệt (mỗi phiếu một mã
  xác thực riêng) -> hỏi ký số ngay: nếu Trợ lý ký số đang chạy thì ký lần lượt từng phiếu
  (SafeNet có thể hỏi PIN mỗi phiếu), tải bản đã ký lên Storage. Phiếu nào ký lỗi vẫn GIỮ trạng thái
  đã phê duyệt + báo danh sách để ký lại từng cái.
- **Tách lib dùng chung `src/lib/vehicleSlipData.js`** (hàm thuần): `sameEventEntries`,
  `chairLeaderOf`, `slipVehiclesOf`, `buildSlipPayload`, `digitalSignInfo`. EntryDetail bỏ bản sao
  nội bộ, dùng chung với VehicleBoard -> phiếu ký lẻ và ký hàng loạt luôn giống hệt nhau.
  Test mới: `npm run test:slip-data` — 19/19 đạt.

## 2026-08-19 — Ô lịch hiện THÔNG TIN XE PHỤC VỤ với lịch có đề nghị bố trí xe
- Yêu cầu: xem lịch là thấy luôn chuyến đó đi xe nào.
- EntryCard: thêm prop `vehicles` (mảng) thay cho `vehicle` lẻ; dòng "Xe:" hiện
  - chế độ ĐẦY ĐỦ (Lịch ngày): luôn hiện như trước, liệt kê ĐỦ các xe;
  - chế độ GỌN (Lịch tuần): CHỈ hiện khi lịch có đề nghị bố trí xe -> "36A-1234 · Lái xe A"
    (nhiều xe: 2 xe đầu + "(+N xe)"), chưa phân xe -> "chờ Phòng HC-TC-QT bố trí" (vàng),
    từ chối -> "không bố trí được xe". Có xe -> chữ xanh lá.
- WeekView.mergeEntries: gom xe theo `vehicle_ids` (trước chỉ lấy `vehicle_id` nên chuyến
  nhiều xe chỉ thấy 1 xe); DayView cũng liệt kê đủ xe.
- Xe RIÊNG vẫn KHÔNG hiển thị. Lịch TTr HĐND / Đoàn ĐBQH vẫn để trống ô lái xe như quy định
  cũ, TRỪ KHI chuyến đó đi qua quy trình phiếu điều xe (có vehicle_status) -> hiện bình thường.

## 2026-08-19 — Ô "ĐÃ KÝ SỐ" hiện trên phiếu + nhắc việc điều xe cho HC-TC-QT / Lãnh đạo VP
- **Ô ký số nhìn thấy được:** chữ ký mật mã vốn "vô hình" (nhiều trình xem PDF không mở bảng
  Signatures nên người dùng tưởng không có chứng thư — đã kiểm chứng: CMS luôn KÈM chứng thư,
  `CheckSignature` hợp lệ). Nay TRƯỚC khi ký, hệ thống hỏi trợ lý lấy thông tin chứng thư
  (`signAgent.signingCertInfo`) rồi VẼ vào ô Lãnh đạo Văn phòng khung xanh **ĐÃ KÝ SỐ / Ký bởi /
  Cơ quan / Chứng thư do … cấp / Ký ngày / Mã xác thực** -> chữ ký phủ luôn phần hiển thị này.
- Bố cục phiếu chỉnh cho LUÔN gọn 1 trang A4: ảnh chữ ký dùng `fit [rộng, CAO]` (trước chỉ chặn
  chiều rộng nên ảnh cao làm tràn sang trang 2 — lỗi có sẵn), bỏ khoảng trống ký tay khi đã có ô
  ký số, gộp mã xác thực vào ô ký số. test:slip-pdf 20/20 (có 4 ca kiểm tra SỐ TRANG).
- **Nhắc việc điều xe:** `permissions.vehicleTodoCounts(entries, profile)` đếm theo SỰ KIỆN:
  `de_xuat` = chờ Phòng HC-TC-QT phân xe, `da_phan_xe` = chờ Lãnh đạo Văn phòng ký duyệt.
  - Huy hiệu số trên tab "Điều xe" (đếm việc ĐẾN LƯỢT MÌNH).
  - Băng vàng trên đầu nội dung (mọi tab trừ tab Điều xe): nêu rõ số chuyến chờ phân xe / số phiếu
    chờ ký duyệt + ghi "đến lượt bạn xử lý" + nút "Mở tab Điều xe".
  - EntryCard: chip trạng thái phiếu xe (Chờ phân xe / Chờ duyệt xe / Đã duyệt xe / Không bố trí xe).

## 2026-08-19 — Đã CÀI trợ lý ký số lên máy Lãnh đạo Văn phòng
- Cài tại `C:\ky-so-agent` (ngoài OneDrive), Node.js v24.15.0 có sẵn; chép mã nguồn + node_modules.
- `config.json`: cổng 7878, allowOrigins = calendar-beta-lac.vercel.app + localhost:5173,
  **ghim chứng thư** `3AE33E7147F770076C21B4192D056EA5585D5DB7` (Hà Ngọc Sơn, hết hạn 01/07/2028).
- `chay-tro-ly.bat` + lối tắt "Tro ly ky so" trong Startup (cửa sổ thu nhỏ) -> tự chạy khi bật máy.
- Đã khởi động và kiểm tra: `/health` trả `{"ok":true}`, `/certs` thấy đúng chứng thư trên token
  (canSignDocument = true). Cách gỡ/đổi chứng thư ghi trong docs/KY-SO.md mục 3.5.

## 2026-08-19 — TRỢ LÝ KÝ SỐ: bấm Phê duyệt là ký bằng USB token, ra PDF đã ký
- Token của Văn phòng: SafeNet eToken 5110, chứng thư "Hà Ngọc Sơn" do *CA phục vụ các cơ quan Nhà
  nước G2* cấp, Key Usage có **DigitalSignature + NonRepudiation** -> ký văn bản hợp lệ (đã kiểm tra).
- **tools/ky-so-agent/** (mới) — chương trình chạy trên máy có token, KHÔNG deploy lên web:
  `agent.mjs` mở HTTP `127.0.0.1:7878` (/health, /certs, /sign) với CORS + `Access-Control-Allow-
  Private-Network` (trang HTTPS gọi được 127.0.0.1); `pdfsign.mjs` dùng @signpdf chèn ô chữ ký + nhúng
  PKCS#7; `winsign.ps1` ký detached SHA-256 bằng .NET SignedCms qua CSP/KSP SafeNet (SafeNet hiện hộp
  PIN). KHÔNG dùng thư viện native -> cài nhẹ (chỉ cần Node.js).
- **src/lib/signAgent.js** — phía web dò trợ lý + gửi PDF đi ký (chờ tối đa 4 phút cho khâu nhập PIN).
- EntryDetail: "Phê duyệt & ký số" -> ghi phê duyệt -> nếu trợ lý đang chạy thì KÝ LUÔN, tải bản đã ký
  lên Storage, chuyên viên tải về ngay; trợ lý không chạy/ký lỗi -> TỰ quay về cách thủ công (tải PDF
  về ký bằng phần mềm máy trạm rồi tải lên). Thêm nút "Ký số bằng USB token" + dòng trạng thái từng bước.
- KIỂM CHỨNG THẬT trên Windows: `npm test` trong tools/ky-so-agent — 11/11 đạt (dùng chứng thư TỰ KÝ
  tạm, tự xóa sau khi test): PDF hợp lệ, /adbe.pkcs7.detached, ByteRange tính đúng, .NET CheckSignature
  xác nhận chữ ký hợp lệ + detached + SHA-256 + đúng chứng thư. Thử luôn HTTP /sign: 200 + PDF có chữ
  ký; nguồn lạ bị chặn 403.
- LƯU Ý: chữ ký là loại KHÔNG hiển thị (bảng Signatures của trình đọc PDF); phần nhìn thấy trên giấy
  vẫn là ảnh chữ ký + mã xác thực in sẵn trong phiếu.

## 2026-08-19 — Điều xe: siết TRÌNH TỰ + người đề nghị là lãnh đạo chủ trì + mở cho lãnh đạo VP
- **Trình tự:** nút "Phê duyệt & ký số" CHỈ hiện khi phiếu ở `da_phan_xe` (Phòng HC-TC-QT đã xem xét,
  phân bổ xe). Ở bước `de_xuat`, Lãnh đạo Văn phòng thấy dòng nhắc "Chờ lãnh đạo Phòng HC-TC-QT xem
  xét, phân bổ xe…" và chỉ còn nút "Không bố trí xe" (canRefuseVeh).
- **Người đề nghị trên phiếu** = LÃNH ĐẠO CHỦ TRÌ cao nhất của lịch (chairLeader = sort_order nhỏ nhất
  trong các mục đã gộp) -> điền "Tên tôi là / Chức vụ / NGƯỜI BÁO XE" theo `leaders.full_name/position`,
  KHÔNG lấy hồ sơ chuyên viên nhập lịch nữa. Hộp chi tiết hiện thêm dòng "Người đề nghị (chủ trì)".
- **Lãnh đạo Văn phòng:** permissions.entryNeedsVehicleOk thêm `vanphong` -> lịch của các đ/c lãnh đạo
  Văn phòng đề nghị xe được như pct/doan, vào thẳng bảng điều xe của Phòng HC-TC-QT (không chờ duyệt lịch).

## 2026-08-19 — KÝ SỐ phiếu điều xe bằng USB token (sản phẩm là PDF đã ký)
- Yêu cầu: admin phê duyệt là làm luôn thủ tục ký số; sản phẩm là **file PDF đã ký số**;
  chuyên viên chỉ vào tải file.
- `src/lib/vehicleSlipPdf.js`: dựng PHIẾU dạng PDF THẬT bằng pdfmake (lề 3/1.5/2/1cm như mẫu Word,
  phông Roboto tự nhúng đủ dấu tiếng Việt). `buildVehicleSlipDocDefinition` (hàm thuần) +
  `downloadVehicleSlipPdf` + `getVehicleSlipPdfBlob` (để sau này gửi thẳng sang dịch vụ ký).
  Test: npm run test:slip-pdf — render bằng PdfPrinter + pdf-parse, 12/12 đạt.
- EntryDetail: nút "Phê duyệt điều xe" -> **"Phê duyệt & ký số"**: ghi phê duyệt (mã xác thực,
  người/thời điểm) rồi TỰ TẢI tệp PDF về máy; hiện khối hướng dẫn 3 bước + nút **"Tải phiếu ĐÃ KÝ SỐ lên"**.
  Có tệp đã ký -> mọi tài khoản làm việc thấy nút **"Tải phiếu đã ký số (PDF)"** (link có hạn 1 giờ);
  chưa ký -> vẫn "Xuất PDF phiếu" + "In giấy".
- Kho tệp: Supabase Storage bucket RIÊNG TƯ `phieu-dieu-xe`; api.js thêm uploadSignedSlip /
  getSignedSlipUrl / deleteSignedSlip. schema.sql tự tạo bucket + policy (bọc EXCEPTION: thiếu quyền
  chỉ cảnh báo, không làm hỏng lần cập nhật CSDL -> khi đó tạo tay trong Dashboard).
- schema.sql: thêm `vehicle_signed_path/_name/_at/_by` trên schedule_entries.
- docs/KY-SO.md: viết lại mục 3 theo luồng thực tế (cài driver/phần mềm/Root CA -> phê duyệt ->
  ký -> tải lên -> chuyên viên tải về) + việc cần chuẩn bị nếu muốn ký thẳng từ web.

## 2026-08-19 — ĐỀ XUẤT / ĐIỀU XE THEO PHIẾU + in Phiếu đề nghị sử dụng xe ô tô công vụ
- **(1) Ô tick khi nhập lịch:** ScheduleForm thêm "Đề nghị bố trí xe ô tô công vụ" (ẩn khi
  "Làm việc tại cơ quan"); tick -> hiện **Số người** + **Địa điểm xuất phát** (mặc định trụ sở).
  KHÔNG tick = mặc định không cần xe (`no_vehicle = true`, `vehicle_status='none'`).
- **(2) Luồng duyệt:** `vehicle_status` none -> `de_xuat` (chuyên viên) -> `da_phan_xe` (Phòng
  HC-TC-QT gán xe trong tab Điều xe / hộp chi tiết) -> `da_duyet` (Quản trị = Lãnh đạo Văn phòng
  phê duyệt, nhập ý kiến) | `tu_choi`. Sửa lịch đã duyệt phiếu mà đổi thông tin chuyến -> quay lại
  `da_phan_xe` (duyệt lại). VehicleBoard chỉ liệt kê chuyến CÓ đề nghị (dữ liệu cũ đã gán xe vẫn hiện).
- **(3) In phiếu:** `src/lib/vehicleSlip.js` — buildVehicleSlipHtml (hàm thuần) dựng đúng mẫu
  docs/Đề nghị sử dụng xe oto.docx (A4 dọc, Times New Roman, lề 1.5/2/1/3cm, bảng 2 cột không kẻ
  viền); printVehicleSlip mở CỬA SỔ IN RIÊNG (không lẫn CSS ứng dụng). Nút "In Phiếu điều xe" trong
  EntryDetail, hiện khi phiếu `da_duyet` (trừ tài khoản `nguoi_xem`). Test: npm run test:slip (14/14).
- **(4) Xe riêng:** KHÔNG còn hiển thị trên Lịch tuần / Lịch ngày / chi tiết (bỏ luôn gợi ý "xe riêng
  mặc định" theo lãnh đạo); chỉ `quan_tri` chọn được xe riêng khi điều (canDispatchPrivateVehicle).
- **(5) Ký số:** đã làm mức "chữ ký ảnh + mã xác thực": `profiles.signature_data` (tải ảnh chữ ký ở
  Quản trị → Tài khoản, tự thu nhỏ ≤400px), khi duyệt sinh `vehicle_sign_code` (XXXX-XXXX) + ghi
  người/thời điểm; phiếu in kèm ảnh chữ ký và dòng xác thực. Phương án USB token của Ban Cơ yếu và ký
  số từ xa (điều kiện, luồng, việc phải làm): **docs/KY-SO.md**.
- schema.sql: thêm cột vehicle_requested / rider_count / departure_place / vehicle_status (+check) /
  vehicle_requested_by/_at / vehicle_approve_note / vehicle_approved_by/_at / vehicle_sign_code +
  profiles.signature_data; chuyến CŨ đã gán xe -> đánh dấu đã đề nghị + đã duyệt để không mất dữ liệu.

## 2026-08-06 — SỬA LỖI: lịch mới nhập KHÔNG hiện (bị cắt ở dòng thứ 1000)
- Triệu chứng: lịch vừa tạo (vd 10–12/08/2026) không thấy trên Lịch tuần; bấm thông báo ->
  "Lịch trong thông báo này không còn (có thể đã bị xóa) hoặc nằm ngoài phạm vi đang tải."
- Nguyên nhân: App nạp CẢ NĂM qua fetchEntries, nhưng Supabase/PostgREST giới hạn "Max rows"
  (mặc định 1000) cho mỗi lần gọi. Dữ liệu năm 2026 đã vượt 1000 dòng -> vì sắp xếp theo ngày
  TĂNG DẦN nên các mục NGÀY CUỐI (tức lịch mới nhập) bị cắt âm thầm, không báo lỗi.
- Sửa api.fetchEntries: nạp theo TRANG bằng .range(from, from+999), lặp tới khi trang rỗng
  (cộng dồn theo số dòng THỰC nhận, phòng khi máy chủ đặt Max rows nhỏ hơn); thêm .order('id')
  làm khóa sắp xếp phụ để thứ tự ổn định giữa các trang; chốt an toàn 50.000 dòng. Lint + build xanh.

## 2026-08-06 — Tài khoản cán bộ Ban Dân tộc
- supabase/migrations/2026-08-06-tai-khoan-ban-dan-toc.sql: bandt@thanhhoa.gov.vn / mật khẩu `6`,
  vai trò `cb_ban`, ban_ids = Ban Dân tộc (tra theo `bans.name ilike '%Dân tộc%'`).
- Theo pattern tài khoản cũ: chèn thẳng auth.users + auth.identities, token = '' (NULL gây lỗi
  "Database error querying schema"), user_metadata.pw_set = true -> đăng nhập ngay bằng email + mật khẩu.
- An toàn khi Actions chạy lại mỗi deploy: cờ `created` -> CHỈ ghi role/full_name/position/ban_ids
  lúc tạo mới, không ghi đè phân quyền quản trị viên đã sửa trên web.

## 2026-07-06 — Thêm lịch: chọn "Từ ngày … đến ngày …" (nhiều ngày liên tiếp)
- Yêu cầu: khi THÊM lịch công tác, cho phép nhập lịch trải nhiều ngày liên tiếp (vd giám sát 3 ngày).
- Cách làm (không đổi schema): mỗi ngày vẫn là mục lịch riêng. Nhập "nhiều ngày" -> tạo một bộ
  mục CHO MỖI NGÀY trong khoảng [date, endDate]; mỗi ngày có group_id RIÊNG (createEntries không
  truyền group_id) nên gộp nhiều lãnh đạo trong ngày + hiển thị/in/xuất/cảnh báo vẫn đúng như cũ.
- dates.js: thêm datesInRange(startISO, endISO, cap=60) — liệt kê ISO 2 đầu; [] nếu end<start; cắt tối đa 60.
- ScheduleForm: state multiDay + endDate; allowMultiDay = !edit (CHỈ khi thêm mới, kể cả nhân bản;
  KHÔNG khi sửa/điều chỉnh). Checkbox "Nhiều ngày liên tiếp" -> hiện ô "Đến ngày" + xem trước số ngày.
  Nhãn "Ngày" đổi thành "Từ ngày" khi bật. Validate khoảng hợp lệ (>=, tối đa 60). Nhánh tạo mới
  lặp rangeDays -> Promise.all(createEntries({...base, date:d}, pairs)). Lint + build xanh.

## 2026-06-28 — Lịch tuần (màn hình): 7 ngày khi hôm nay là T2–T6, 9 ngày khi T7/CN
- Yêu cầu: nếu NGÀY HIỆN TẠI là Thứ Hai..Thứ Sáu thì lịch tuần hiện 7 ngày T2–CN bình thường;
  còn lại (Thứ Bảy/Chủ nhật) giữ 9 ngày (T7 trước -> CN sau) để xem trước tuần kế.
- dates.js: thêm isCompactWeek(today) (T2..T6) + displayWeekDays(anchor, today=new Date()) ->
  workWeekDays (7) nếu T2–T5, ngược lại weekDays (9).
- WeekView: dùng displayWeekDays(anchor) thay weekDays. CHỈ áp dụng cho màn hình Lịch tuần;
  VehicleBoard (tab Điều xe) + WeekPrintSheet (bản in) vẫn 9 ngày; PDF/Word vẫn 7 ngày.

## 2026-06-28 — Xuất PDF/Word: CHỈ 7 ngày T2–CN của tuần đang hiển thị
- Yêu cầu: file PDF chỉ in đúng tuần đang xem và CHỈ 7 ngày (không kèm 2 ngày cuối tuần
  kề như lưới lịch 9 ngày).
- dates.js: thêm workWeekStart(d) (= Thứ Hai tuần làm việc) + workWeekDays(d) (7 ngày T2–CN).
- exporters.js: buildWeekPdfDocDefinition + pdfFileName + exportWeekDocx dùng workWeekDays/
  workWeekStart thay weekDays/weekStart (9 ngày/Thứ Bảy). Tiêu đề + tên file lấy lại đúng số
  tuần (getISOWeek của Thứ Hai) — sửa luôn lỗi số tuần lệch (26 -> 27) do đổi weekStart trước đó.
  Áp dụng CẢ Word cho nhất quán (cùng là công văn lịch tuần). test:pdf 12/12 đạt, lint+build xanh.

## 2026-06-28 — "Tuần công tác" = Thứ Bảy → Chủ nhật tuần sau (9 ngày)
- Yêu cầu: lịch tuần hiển thị cả cuối tuần TRƯỚC và cuối tuần SAU. Vd hôm nay 28/6/2026 (CN)
  -> tuần hiển thị 27/06 → 05/07/2026 (T7, CN, T2..T6, T7, CN = 9 ngày).
- dates.js: thêm workWeekMonday(d) — Thứ Hai của tuần làm việc; ngày CUỐI TUẦN (T7/CN) tính
  thuộc tuần làm việc KẾ TIẾP. weekStart = workWeekMonday - 2 (Thứ Bảy trước), weekEnd =
  workWeekMonday + 6 (Chủ nhật sau), weekDays = 9 ngày. weekLabel: số tuần theo getISOWeek của
  workWeekMonday. RIÊNG dòng text rút gọn về tuần làm việc T2–CN 7 ngày: khoảng = workWeekMonday
  -> Chủ nhật (vd "Tuần 27: 29/06 – 05/07/2026") dù lưới lịch vẫn 9 ngày.
- monthGrid TÁCH KHỎI weekStart/weekEnd (đã đổi nghĩa) -> dùng thẳng startOfWeek/endOfWeek ISO
  (T2–CN) để lưới THÁNG giữ nguyên 7 ngày/tuần.
- Mọi consumer dùng weekDays/weekStart/weekEnd tự động theo cửa sổ mới: WeekView (9 dòng/cột
  ngày), VehicleBoard, WeekPrintSheet, exporters (PDF/Word), ApprovalQueue "Duyệt cả tuần",
  App.weekKey (cảnh báo trùng địa điểm trong tuần). "Tuần sau" (addWeeks +1) nhảy đúng 1 tuần
  làm việc. Lint + build xanh.

## 2026-06-21 — Quản trị: TẠO tài khoản + phân quyền bằng tick (serverless service_role)
- api/admin-create-user.js (Vercel Serverless): dùng SUPABASE_SERVICE_ROLE_KEY tạo user qua
  Admin API (email_confirm=true, user_metadata.pw_set=true) -> đăng nhập ngay bằng email+mk.
  Bảo mật: xác thực JWT người gọi + chỉ cho Quản trị (email bootstrap hoặc profiles.role=quan_tri).
  Upsert profiles (role/full_name/position/ban_ids). VALID_ROLES kiểm tra đầu vào.
- api.js: adminCreateUser({...}) -> fetch POST /api/admin-create-user kèm Bearer access_token.
- AdminUsers.jsx: thêm form "Tạo tài khoản mới" — email/mật khẩu/họ tên/chức vụ + TICK vai trò
  (radio) + TICK các Ban (cho cb_ban); giữ bảng phân quyền tài khoản đã có (đổi role/ban/leader).
- CẦN CẤU HÌNH 1 LẦN: Vercel → Settings → Environment Variables thêm SUPABASE_SERVICE_ROLE_KEY
  (Supabase → Project Settings → API → service_role). Không có biến này thì nút tạo báo lỗi rõ.
- Lưu ý: /api chỉ chạy trên bản deploy Vercel (vite dev không có); Vite KHÔNG bundle /api.

## 2026-06-21 — cb_tonghop (thttdn) full quyền nhập + sửa MỌI lịch
- permissions.canCreateFor: cb_tonghop -> true (nhập lịch cho MỌI đối tượng, không chỉ PCT/Đoàn)
- Kéo theo canEditEntry: cb_tonghop sửa được MỌI lịch (nhánh "canCreateFor && cb_tonghop -> true")
- initialStatus giữ nguyên: lịch PCT/Đoàn -> da_duyet, lịch Ban/VP -> cho_duyet (PCT duyệt)
- KHÔNG cấp quyền quản trị hệ thống (khác quan_tri); không cần migration (thttdn vốn là cb_tonghop)

## 2026-06-19 — Lịch ngày sắp xếp theo ưu tiên lãnh đạo (giống Lịch tuần)
- DayView: dùng makeEntrySorter(leaders) thay vì chỉ sort theo start_time. Mỗi khối
  Sáng/Chiều: `mergeEntries([...list].sort(entrySorter))` -> trong buổi xếp theo STT
  lãnh đạo (PCT trước, rồi các Ban...). Đồng nhất với WeekView.

## 2026-06-19 — Tìm kiếm thành Ô GÕ TRỰC TIẾP cạnh "Tuần sau" (bỏ tab)
- Bỏ tab "Tìm kiếm"; thay bằng SearchBox.jsx — ô gõ trực tiếp đặt trong FilterBar ngay cạnh
  nút "Tuần sau" (placeholder mờ "Tìm kiếm", icon kính lúp, nút X xóa).
- Kết quả XỔ XUỐNG ngay dưới ô (dropdown absolute, backdrop đóng khi bấm ra ngoài); cùng
  logic tìm/sắp xếp như cũ (api.searchEntries; Hôm nay&Sắp tới tăng dần rồi Đã qua; gộp
  group_id). Bấm 1 kết quả -> onView mở EntryDetail + đóng dropdown.
- FilterBar nhận prop onView; App truyền onView={setViewing} (cả 2 chỗ FilterBar). Xóa
  SearchView.jsx + tab 'search' + import Search trong App.

## 2026-06-19 — Tab "Tìm kiếm" lịch toàn hệ thống
- Tab mới "Tìm kiếm" (icon Search) cho MỌI tài khoản. SearchView.jsx: ô search debounce
  300ms; khớp Nội dung/Địa điểm/Thành phần/Tên nhóm (DB ilike) + Tên lãnh đạo (suy leaderIds
  ở bộ nhớ rồi thêm leader_id.in). Tìm TOÀN BỘ (mọi năm, mọi trạng thái).
- api.searchEntries(term, leaderIds): .or(content/location/participants/group_label ilike
  + leader_id.in); làm sạch ký tự phá .or() (, ( ) % *); limit 500.
- Gộp theo group_id -> 1 kết quả/sự kiện. Sắp xếp: HÔM NAY & SẮP TỚI (tăng dần) trước,
  rồi ĐÃ QUA (gần nhất trước) — 2 mục riêng. Bấm 1 kết quả -> mở EntryDetail (onView).
- App: tab 'search' (sau Lịch ngày), không hiện FilterBar; render SearchView leaders+onView.

## 2026-06-19 — Nút "Hôm nay" cuộn tới đúng vị trí hôm nay (lịch tuần)
- App: goToday() = setAnchor(now) + bump todayTick; truyền onToday vào FilterBar (cả 2 chỗ),
  todayTick vào WeekView.
- FilterBar: nút "Hôm nay" gọi onToday nếu có (fallback onAnchor(new Date())).
- WeekView: todayRef gắn vào ô hôm nay (chế độ Đầy đủ: <tr> dòng Sáng si===0) và khối hôm
  nay (chế độ Gọn: <div>); effect theo todayTick -> setTimeout 80ms -> scrollIntoView
  {behavior:'smooth', block:'center'} (chờ view cập nhật tuần mới trước khi cuộn).
- Month/Day không cần cuộn (anchor=hôm nay đã hiển thị đúng).

## 2026-06-16 — Đếm lượt truy cập (góc dưới phải) + thống kê khách trong Quản trị
- Ghi login_log cho MỌI tài khoản kể cả KHÁCH (trước bỏ qua khách) -> dùng làm nguồn đếm.
  App: effect ghi 1 dòng/phiên (sessionStorage chống trùng) rồi nạp fetchLoginCount() ->
  visitCount; badge "N lượt truy cập" cố định góc dưới phải (no-print, ai cũng thấy, kể cả khách).
- api: fetchLoginCount(email?) đếm head exact (email=null -> tổng; =GUEST.email -> lượt khách);
  fetchLoginLog(limit, excludeEmail?) loại 1 email khỏi danh sách.
- AdminLoginLog: 3 thẻ thống kê (Tổng lượt / Khách chỉ xem / Tài khoản thật = tổng - khách);
  bảng đăng nhập loại tài khoản khách (fetchLoginLog 300, exclude GUEST.email) cho gọn.
- KHÔNG cần migration mới (dùng lại bảng login_log; khách có auth.uid() nên ghi được).

## 2026-06-16 — Bộ lọc đơn vị thêm "Trưởng các Ban HĐND tỉnh"
- Thêm 1 lựa chọn trong dropdown "Tất cả đơn vị": lọc riêng lịch của các đ/c Trưởng Ban.
- Nguồn thành viên = nhóm thành phần cùng tên "Trưởng các Ban HĐND tỉnh" (groupLeaderIds)
  -> admin tự quản lý danh sách qua tab Nhóm thành phần. Chỉ hiện tùy chọn khi nhóm có TV.
- constants: TRUONG_BAN_GROUP_NAME, TRUONG_BAN_FILTER_KEY ('grp:truong_ban'),
  truongBanLeaderIds(groups,leaders); leaderInUnit/leaderInUnits nhận thêm ctx
  {truongBanIds} -> khóa 'grp:truong_ban' khớp leader.id thuộc tập đó.
- App: truongBanIds = useMemo(truongBanLeaderIds(pGroups, leaders)); truyền xuống
  FilterBar (cả 2 chỗ) + WeekView/MonthView/DayView.
- FilterBar: thêm tùy chọn (sau 4 Ban, trước Văn phòng); leaderInUnits truyền unitCtx.
- WeekView.units: wantTruongBan -> hiện các cột Ban nhưng chỉ giữ lãnh đạo là Trưởng Ban
  (Ban được chọn riêng vẫn hiện đầy đủ). Month/Day lọc qua leaderInUnits + ctx.

## 2026-06-16 — Bấm thông báo xem chi tiết lịch + Nhật ký ĐĂNG NHẬP (Quản trị)
- **#1 Bấm thông báo -> chi tiết lịch:** NotificationBell mỗi mục thành nút bấm (trừ mục
  'delete' — lịch đã xóa, vô hiệu). Bấm -> onSelect(a) + đóng panel. App.onOpenActivity
  tra entry theo entry_id (dự phòng group_id) trong entries -> setViewing (mở EntryDetail);
  không tìm thấy (đã xóa / ngoài phạm vi) -> alert nhẹ. Truyền onSelect vào NotificationBell.
- **#2 Nhật ký đăng nhập:** bảng login_log mới + tab Quản trị "Đăng nhập".
  - supabase/migrations/2026-06-16-login-log.sql: bảng login_log (at, user_id, email,
    full_name, role); RLS đọc=authenticated, ghi (insert) chốt auth.uid()=user_id;
    grant select,insert. Idempotent (chạy lại mỗi deploy).
  - api.js: recordLogin({user_id,email,full_name,role}) + fetchLoginLog(limit).
  - App.jsx: effect ghi 1 dòng/phiên (bỏ qua tài khoản khách), chống trùng bằng
    sessionStorage key login_logged_<uid> (đóng/mở lại tab = phiên mới = lần đăng nhập mới).
  - src/components/AdminLoginLog.jsx: bảng 300 lần đăng nhập gần nhất (thời gian / họ tên /
    email / vai trò). Thêm tab admin 'logins' (icon LogIn) trong App.

## 2026-06-16 — Vào thẳng trang chủ (chế độ KHÁCH), đăng nhập qua nút góc phải
- Yêu cầu: không bắt đăng nhập trước; mặc định vào trang chủ CHỈ XEM; cần đăng nhập thì
  bấm nút ở góc trên bên phải.
- App.jsx: boot — chưa có phiên -> TỰ signInWithPassword(GUEST) để vào thẳng trang chủ;
  nếu lỗi (chưa tạo tài khoản khách) -> session null -> hiện màn Login đầy đủ (dự phòng).
  - state showLogin (modal); header: nếu isGuestEmail -> nút "Đăng nhập" (LogIn) góc phải
    mở modal; nếu tài khoản thật -> giữ thông tin user + đổi mật khẩu + đăng xuất.
  - handleSignOut: đăng xuất tài khoản thật -> tự đăng nhập KHÁCH lại (quay về trang chủ
    chỉ xem, không rơi về màn login). Effect: đăng nhập thật thành công -> đóng modal.
- Login.jsx: prop onClose -> chế độ MODAL (fixed inset-0 z-[60] + nút X đóng); email/mật
  khẩu mặc định rỗng (thay vì điền sẵn khách); ẩn ô "Tài khoản khách" trong modal. Không
  có onClose -> màn đăng nhập đầy đủ như cũ.

## 2026-06-16 — Chuông THÔNG BÁO cho người duyệt + thu gọn chọn Lãnh đạo
- **#1 Thông báo:** chuông trên header (chỉ người duyệt: pct/quan_tri/pho_truong_doan).
  Nguồn = bảng activity_log có sẵn (trigger ghi mọi tạo/duyệt/sửa/điều xe/xóa).
  - src/lib/notifications.js: mốc "đã xem" lưu localStorage theo user (getNotifSeen/
    setNotifSeen); requestNotifyPermission + showOsNotification (ưu tiên SW
    registration.showNotification -> hiện cả khi tab nền; fallback new Notification).
  - src/components/NotificationBell.jsx: huy hiệu đếm mục có at > mốc đã xem; bấm chuông
    -> đặt mốc = now -> huy hiệu biến mất. Panel liệt kê 50 mục gần nhất (badge "mới").
    Nút "Bật thông báo trên thiết bị" khi chưa cấp quyền. Mục mới đến (qua realtime) ->
    bắn OS notification (gom nhiều mục thành 1).
  - App.jsx: state activity + loadActivity(80) (chỉ nạp khi canReview); realtime
    bumpEntries nạp lại cả activity; relevantActivity lọc bỏ thao tác của chính mình,
    pho_truong_doan chỉ nhận lịch Đoàn (tra leader_type qua entry/group). Đặt chuông
    sau DeviceSelect (hiện cả PC lẫn mobile).
  - public/sw.js: + notificationclick (focus/mở app); CACHE v5 -> v6.
  - GIỚI HẠN: OS notification chỉ chạy khi TRÌNH DUYỆT CÒN MỞ (kể cả tab nền). Thông báo
    khi đã ĐÓNG HẲN trình duyệt cần Web Push + máy chủ đẩy (VAPID) — chưa triển khai.
- **#2 Thu gọn chọn Lãnh đạo:** ScheduleForm — "Chọn nhanh theo nhóm" và danh sách
  "Lãnh đạo" thành 2 khối THU GỌN (mặc định đóng), bấm mũi tên (ChevronDown) để mở danh
  sách tick. Header hiện tóm tắt đã chọn (số lượng + vài tên đầu). Lưu khi chưa chọn
  lãnh đạo -> tự mở danh sách. groupOpen/leaderOpen state.

## 2026-06-15 — Icon PWA cho iOS (cài "Thêm vào màn hình chính" hiển thị quốc huy)
- iOS KHÔNG render SVG cho apple-touch-icon -> trước đây icon trên màn hình chính bị
  trắng/ảnh chụp trang. Bổ sung icon PNG nền trắng đục (chuẩn Apple).
- public/: thêm apple-touch-icon.png (180), icon-192.png, icon-512.png — rasterize từ
  quoc-huy.svg bằng Chrome headless (nền #fff, căn giữa, padding ~8%)
- index.html: apple-touch-icon -> /apple-touch-icon.png (sizes 180x180)
- manifest.webmanifest: icons thêm 192/512 PNG (purpose any) + 512 maskable; giữ SVG cuối
- sw.js: CACHE 'lichcongtac-v1' -> 'v2' (dọn cache cũ, lấy manifest mới) + thêm 3 PNG vào APP_SHELL
- Cài trên iPhone/iPad: mở Safari -> Chia sẻ -> "Thêm vào Màn hình chính" (PWA, không cần App Store)
- LƯU Ý: chưa chạy npm build (máy hiện tại chưa cài Node); thay đổi chỉ là asset tĩnh +
  HTML/JSON, không đụng JS bundle. JSON manifest đã validate hợp lệ

## 2026-06-15 — Ghi chú Demo + liên hệ ở chân trang & màn hình Login
- constants: DEMO_NOTICE ("Đây là bản Demo thử nghiệm") + CONTACT_INFO
  ("Chi tiết xin liên hệ Hà Ngọc Sơn, PCVP Đoàn ĐBQH và HĐND tỉnh")
- App footer: thêm dòng Demo (đậm amber) + liên hệ + © đơn vị
- Login: thay dòng liên hệ cũ bằng CONTACT_INFO + thêm dòng Demo

## 2026-06-15 — Sắp xếp: LUÔN theo STT lãnh đạo cao nhất (bỏ thang STT nhóm)
- Lỗi: makeEntrySorter.prio dùng STT NHÓM khi group_label khớp 1 nhóm đơn lẻ, nhưng dùng
  STT lãnh đạo khi group_label gộp NHIỀU nhóm (vd "Hội nghị giao ban" = Thường trực + các
  Ban + Văn phòng) -> 2 thang đo lệch nhau -> "Làm việc tại cơ quan" (Đoàn) xếp TRƯỚC sự
  kiện có Thường trực HĐND tỉnh
- Sửa: bỏ hẳn nhánh groupSort; comparator chỉ dùng leaderPrio (STT nhỏ nhất trong _leaderIds
  với mục đã gộp, hoặc STT lãnh đạo của mục lẻ). makeEntrySorter(leaders) — bỏ tham số groups
  (caller truyền dư vô hại). test:pdf 12/12 đạt

## 2026-06-15 — Người tạo lịch sửa được lịch ĐÃ DUYỆT (nêu lý do -> chờ duyệt lại)
- permissions.canEditEntry: người có canCreateFor sửa được MỌI LÚC (kể cả da_duyet/da_dieu_chinh)
- schema: + cột schedule_entries.edit_note (lý do chỉnh sửa) — ALTER idempotent
- ScheduleForm: isReEdit = sửa (editing) lịch da_duyet/da_dieu_chinh bởi người KHÔNG phải
  người duyệt & KHÔNG at_office -> hiện ô "Lý do chỉnh sửa" (bắt buộc); statusFor -> cho_duyet;
  patch lưu edit_note + xóa review_note/reviewed_by/reviewed_at (chờ duyệt lại)
- EntryDetail: hiện "Lý do chỉnh sửa (chờ duyệt lại)" khi status cho_duyet; ApprovalQueue:
  hiện badge "Lý do chỉnh sửa" trên mục chờ để người duyệt nắm
- Người duyệt vẫn dùng "Điều chỉnh" (isAdjust) như cũ; nút Sửa vẫn ẩn với người duyệt mục đó

## 2026-06-15 — ScheduleForm: "Chọn nhanh theo nhóm" cho phép chọn NHIỀU nhóm
- Trước: groupLabel giữ 1 tên nhóm -> chọn nhóm mới bỏ nhóm cũ
- Nay: groupLabel = các tên nhóm nối "; "; isGroupSelected(g) = tên g có trong groupLabel
- toggleLeaderGroup: chọn -> hợp leaderIds + thêm members + nối tên; BỎ chọn -> chỉ gỡ
  lãnh đạo KHÔNG thuộc nhóm khác còn chọn (keepIds), gỡ members + tên nhóm khỏi nhãn
- Lưu group_label = nhãn gộp -> EntryCard/PDF/Word hiển thị đúng các nhóm đã chọn

## 2026-06-15 — Lọc "đơn vị" CHỌN NHIỀU cùng lúc (vd TTr HĐND + Đoàn ĐBQH)
- filters.banId (chọn 1) -> filters.banIds (MẢNG khóa: 'grp:pct'|'grp:doan'|'grp:vanphong'|UUID Ban)
- constants.leaderInUnits(leader, unitKeys): rỗng -> mọi đơn vị; ngược lại khớp BẤT KỲ khóa nào
- FilterBar: nút dropdown + danh sách CHECKBOX đơn vị (badge đếm số đã chọn, "Bỏ chọn tất cả");
  đổi chọn -> reset leaderId. visibleLeaders lọc theo leaderInUnits
- WeekView.units: wantGroup/ban lọc theo banIds (mảng); MonthView/DayView dùng leaderInUnits
- App: filters mặc định { banIds: [], leaderId, status }; "Xóa lọc" -> banIds: []

## 2026-06-15 — Sắp lịch theo ƯU TIÊN lãnh đạo cao nhất của sự kiện (PDF/Word/In)
- Lỗi: mục đã GỘP (PDF/Word/bản in gộp trước rồi sắp) dùng STT của lãnh đạo DÒNG ĐẦU
  (theo thứ tự DB) -> sự kiện có đ/c Lê Tiến Lam (STT1) bị xếp sau "Cả ngày" của Ban
- Sửa constants.makeEntrySorter: thêm leaderPrio(e) — mục có _leaderIds (đã gộp) lấy
  STT NHỎ NHẤT trong các thành viên; prio + tie-break dùng leaderPrio. Áp dụng cho mọi
  nơi sắp qua makeEntrySorter trên mục đã gộp (exporters PDF + Word, WeekPrintSheet)
- WeekView (sắp entry THÔ rồi mới gộp) không có _leaderIds -> giữ nguyên, vẫn đúng
- test-pdf.mjs: thêm ca "Hội nghị BCH" (nhóm có Lam, dòng đầu là Long STT8) phải xếp
  TRƯỚC "Dự Đại hội" Cả ngày của Hảo (STT6) — 12/12 đạt

## 2026-06-15 — Tô nền thẻ theo đơn vị: TTr HĐND tỉnh XANH (cả Đầy đủ + Gọn)
- EntryCard.unitAccent: pct = border-emerald-400 bg-emerald-100 (XANH, đậm hơn chút so
  với Ban/đơn vị khác); doan = border-yellow-300 bg-yellow-100 (vàng nhạt); khác giữ theo trạng thái
- WeekView: truyền unitTint=true cho CẢ chế độ Đầy đủ lẫn Gọn (renderMergedCard m,_,true)
- (Trước đó pct dùng đỏ + chỉ áp dụng Gọn -> nay đổi xanh + áp dụng cả hai chế độ)
- Thẻ từ chối / cảnh báo trùng vẫn ưu tiên kiểu riêng; StatusBadge giữ thông tin trạng thái

## 2026-06-15 — Sửa lỗi PDF "Cannot read properties of undefined (reading 'pdfMake')"
- Nguyên nhân: import 'pdfmake/build/vfs_fonts' — file đó chạy `this.pdfMake = ...`; Vite/
  Rollup đóng gói ESM strict -> `this` = undefined -> vỡ NGAY khi nạp (trên Vercel). Bản
  thân 'pdfmake/build/pdfmake' nạp OK (lỗi rơi đúng ở bước vfs_fonts kế tiếp)
- Sửa: TỰ NHÚNG phông -> src/lib/pdfFonts.js (ROBOTO_VFS + ROBOTO_FONTS, ~766KB base64,
  sinh từ vfs_fonts). exportWeekPdf nạp động './pdfFonts.js' (chunk lazy riêng), gán
  pdfMake.vfs + pdfMake.fonts; KHÔNG còn import vfs_fonts của pdfmake
- test-pdf.mjs: lấy phông từ chính pdfFonts.js (đúng dữ liệu trình duyệt dùng) -> 11/11 đạt

## 2026-06-15 — Xuất PDF MỘT CÚ BẤM bằng pdfmake (tải file trực tiếp)
- BỎ cách "mở hộp In"; dùng pdfmake dựng PDF trực tiếp từ dữ liệu -> tải ngay file .pdf
- Phông Roboto kèm pdfmake: ĐÃ KIỂM CHỨNG đủ glyph tiếng Việt (parser cmap: đ/ệ/ử/ố/ậ/
  ằ/ợ/Đ/ỹ đều map gid≠0). Văn bản chuẩn hóa NFC để khớp glyph dựng sẵn
- exporters.buildWeekPdfDocDefinition (HÀM THUẦN, test được) dựng bảng công văn A4 dọc:
  Ngày(rowSpan) | Thời gian | Nội dung | Địa điểm | Thành phần; "(chờ duyệt)" IN ĐẬM
  (rich text), at_office in đậm, Thành phần thêm "Đồng chí" + sắp ưu tiên Họ tên (như Word)
- exporters.exportWeekPdf: nạp động pdfmake + vfs_fonts -> createPdf().download()
- WeekView: nút "Xuất PDF" gọi exportWeekPdf (state exportingPdf); gỡ printForPdf
- KIỂM CHỨNG: scripts/test-pdf.mjs (esbuild bundle exporters -> PdfPrinter render ->
  pdf-parse trích xuất) — 11/11 đạt: PDF hợp lệ, tiếng Việt round-trip, (chờ duyệt),
  Làm việc tại cơ quan, "Đồng chí", thứ tự ưu tiên Lam<Long, NFC sạch. npm run test:pdf
- devDeps: pdf-parse + esbuild (chỉ phục vụ test)

## 2026-06-15 — Xuất PDF: BỎ html2canvas, dùng hộp In của trình duyệt
- html2pdf/html2canvas vẫn ra trang TRẮNG (nhiều khả năng không phân tích được toàn bộ
  CSS Tailwind của trang) -> BỎ hẳn html2pdf.js (gỡ dependency + exportWeekPdf)
- print.printForPdf(filename, orientation): đặt document.title = tên file rồi window.print()
  -> người dùng chọn đích "Lưu thành PDF / Save as PDF"; bản công văn @media print vốn đã
  render chuẩn, tiếng Việt đẹp; khôi phục title sau afterprint
- WeekView.onExportPdf: gọi printForPdf('Lich-cong-tac-tuan-<tuần>-<năm>'); gỡ state exportingPdf

## 2026-06-15 — Xuất PDF (mặc định) + Word (riêng 2 tài khoản)
- exporters.exportWeekPdf: nạp động html2pdf.js, nhân bản #week-print-root (bản in
  WeekPrintSheet, đang display:none) ra ngoài màn hình -> render A4 dọc -> tải .pdf;
  PDF khớp HỆT bản in, tiếng Việt chuẩn (html2canvas render bằng font trình duyệt)
- WeekPrintSheet: thêm id="week-print-root" để exporter dùng lại
- constants.DOCX_EXPORT_EMAILS = [thttdn@thanhhoa.gov.vn, sonthkh@gmail.com] + canExportDocx
- WeekView: nút "Xuất PDF" (đỏ) cho MỌI tài khoản; nút "Xuất Word" (xanh) CHỈ hiện với
  2 email trên. Cài thêm dependency html2pdf.js@0.10.1 (lazy, không phình bundle chính)

## 2026-06-14 — Mặc định lịch tuần ở chế độ "Gọn"
- WeekView: mode mặc định 'compact' (trước 'full' trên máy tính) -> truy cập trang
  thấy ngay bản Gọn; vẫn bấm "Đầy đủ" để đổi

## 2026-06-14 — Ẩn nút "Sửa" với người phê duyệt (đã có "Điều chỉnh")
- EntryDetail: nút "Sửa" chỉ hiện khi canEdit && KHÔNG phải người duyệt mục đó
  (isReviewerOfEntry = canReviewEntry). pct/quan_tri ẩn Sửa mọi lịch; pho_truong_doan
  ẩn Sửa với lịch Đoàn -> họ dùng "Điều chỉnh". "Xóa"/"Nhân bản" giữ nguyên
- cb_ban/cb_tonghop (không phải người duyệt) vẫn có nút "Sửa" bình thường

## 2026-06-14 — Điều chỉnh = mở form đầy đủ như Sửa (chế độ điều chỉnh)
- Trước: "Điều chỉnh" là form inline rút gọn (chỉ Nội dung/Ngày/Buổi/Địa điểm + chọn TV)
- Nay: bấm "Điều chỉnh" mở ScheduleForm ĐẦY ĐỦ như "Sửa" (đủ Lãnh đạo/Thời gian/Nội dung/
  Địa điểm/Thành phần/at_office), thêm ô "Ghi chú điều chỉnh" BẮT BUỘC; lưu -> trạng thái
  'da_dieu_chinh' + review_note/reviewed_by/reviewed_at cho mọi mục của sự kiện (nút xanh dương)
- ScheduleForm: prop `adjusting`; isAdjust dùng chung luồng edit (edit = editing||adjusting),
  statusFor -> da_dieu_chinh, reviewPatch ghi vào cả updateEntry lẫn createEntries (TV mới)
- App: state adjusting + onAdjust; truyền vào ScheduleForm + EntryDetail
- EntryDetail: gỡ form điều chỉnh inline (adjContent/adjDate/adjSession/adjLocation/doAdjust);
  nút "Điều chỉnh" -> onClose()+onAdjust(entry); gỡ import DateField thừa. Từ chối GIỮ NGUYÊN
  (vẫn chọn từng thành viên inline)

## 2026-06-14 — Tài khoản Chủ tịch HĐND tỉnh + hiện "Người phê duyệt"
- Migration 2026-06-14-tai-khoan-chu-tich-hdnd.sql: phongnh@thanhhoa.gov.vn / Phongnh@123 —
  Nguyễn Hồng Phong, chức vụ "Chủ tịch HĐND tỉnh", vai trò 'pct' (duyệt/điều chỉnh/từ chối
  MỌI lịch, kể cả lịch đã duyệt). Theo pattern token='' tránh lỗi GoTrue; idempotent
- App: nạp profiles toàn cục (loadCatalogs += fetchProfiles) -> reviewerById; truyền
  reviewer={reviewerById[viewing.reviewed_by]} vào EntryDetail
- EntryDetail: thêm dòng "Người phê duyệt: <chức vụ> — <họ tên>" (hiện khi da_duyet/
  da_dieu_chinh/tu_choi) -> Chủ tịch duyệt thì hiện "Chủ tịch HĐND tỉnh — Nguyễn Hồng Phong"

## 2026-06-14 — Xuất Word: cột Thành phần sắp theo ƯU TIÊN HỌ VÀ TÊN
- exporters.compactParticipants: sắp các đoạn Thành phần theo sort_order lãnh đạo (chức vụ
  cao -> trước), áp dụng CẢ nhánh text thành phần lẫn nhánh dự phòng (tên lãnh đạo của mục);
  nhóm xếp theo STT nhỏ nhất của thành viên; đoạn không khớp lãnh đạo giữ thứ tự gốc, ra cuối
- Sửa lỗi: trước đây tên xếp theo thứ tự nhập (vd "Trần Mạnh Long; Lê Tiến Lam") -> nay
  "Lê Tiến Lam (PCT TT); Trần Mạnh Long" đúng ưu tiên. Kiểm chứng bằng node test 3 ca

## 2026-06-14 — Module XUẤT LỊCH TUẦN RA WORD (.docx)
- src/lib/exporters.js: exportWeekDocx({anchor,entries,leaders,groups}) — NẠP ĐỘNG docx +
  file-saver (dynamic import, không phình bundle chính); dựng bảng công văn A4 dọc giống
  WeekPrintSheet (Ngày | Thời gian | Nội dung | Địa điểm | Thành phần), gộp mục giống nhau,
  rowSpan ô Ngày, tên nhóm thay thành viên (compactParticipants dùng chung logic bản in)
- YÊU CẦU 1 — cột THÀNH PHẦN: thêm "Đồng chí" trước TÊN CÁN BỘ (withComrade): chuẩn hóa
  kính ngữ Đ/c|đc|Đồng chí -> "Đồng chí"; giữ Ông/Bà; tên người 2–5 từ viết hoa (không phải
  từ chỉ đơn vị: Ban/Văn phòng/Sở/UBND/Thường trực/Lãnh đạo/Đoàn... ORG_RE) -> thêm "Đồng chí"
- YÊU CẦU 2 — Nội dung lịch CHỜ DUYỆT: thêm chữ " (chờ duyệt)" IN ĐẬM (bold TextRun);
  da_dieu_chinh -> "(ghi chú)" in nghiêng
- WeekView: nút "Xuất Word" (xanh dương) cạnh nút In; xuất đúng các cột đang hiển thị
- Đã kiểm chứng API docx v9 (rowSpan/columnSpan/borders/allCaps/PageOrientation/Packer) dựng OK
- (Lưu ý: build local KHÔNG .env tree-shake hết nên chưa thấy chunk docx — Vercel build đủ)

## 2026-06-14 — Người phê duyệt tự nhập lịch (tự duyệt) + từ chối gạch ngang
- permissions.canCreateFor: pct nhập được MỌI lịch; pho_truong_doan nhập lịch Đoàn (doan)
- permissions.initialStatus: pct/quan_tri tự nhập -> da_duyet; pho_truong_doan nhập Đoàn -> da_duyet
- permissions.canEditEntry: người phê duyệt sửa được lịch mình có quyền duyệt (canReviewEntry)
- TỪ CHỐI: EntryCard gạch ngang TOÀN BỘ thông tin (line-through, xám) khi tu_choi; giữ
  ghi chú lý do (no-underline, đỏ). Từ chối VÀI thành viên -> thành viên còn lại (cho_duyet)
  tự động da_duyet và hiển thị bình thường; thẻ từ chối tách riêng (merge key thêm cờ 'tc'
  ở WeekView/DayView; EntryDetail.same nhóm theo tu_choi / không-tu_choi)

## 2026-06-14 — Điều chỉnh / Từ chối lịch nhóm theo TỪNG thành viên
- EntryDetail "Xử lý nhanh": với sự kiện nhiều thành viên (merged > 1), form Điều chỉnh
  và Từ chối hiện danh sách CHECKBOX chọn thành viên (mặc định chọn tất cả) + nút
  "Tất cả"/"Bỏ chọn"; thao tác CHỈ áp dụng cho các mục được tick (selIds) thay vì cả nhóm
- doAdjust/doReject dùng selIds (bắt buộc >= 1); doApprove vẫn áp dụng cả nhóm (mergedIds)
- Thành viên không được chọn giữ nguyên trạng thái -> tách thành thẻ riêng trên lịch
- Memo hóa `merged` (useMemo) để hết cảnh báo deps; ApprovalQueue vốn đã xử lý từng mục

## 2026-06-14 — Phê duyệt lịch THEO NGÀY ngay trên màn hình lịch
- Người duyệt (pct/quan_tri: mọi lịch; pho_truong_doan: chỉ lịch Đoàn) thấy nút xanh
  "Duyệt ngày (N)" ngay trên màn hình Lịch tuần & Lịch ngày — không cần vào tab Chờ duyệt
- WeekView: ApproveDayBtn hiện trên ô tiêu đề Thứ/Ngày (chế độ Đầy đủ) + trên dải tiêu đề
  ngày (chế độ Gọn); N = số lịch CHỜ DUYỆT trong ngày thuộc các cột đang hiển thị mà người
  đó có quyền (canReviewEntry). Bấm -> confirm -> reviewEntries(ids,'da_duyet') -> onChanged
- DayView: thanh xanh đầu màn "Có N lịch chờ duyệt" + nút "Duyệt cả ngày (N)"
- pendingByDay/pendingIds BỎ QUA bộ lọc trạng thái để luôn bắt được mục chờ duyệt
- App.jsx truyền onChanged={refresh} vào WeekView + DayView

## 2026-06-12 — Header ngày (Gọn) nổi bật + sửa sắp xếp "Cả ngày"
- WeekView Gọn: dải tiêu đề ngày to/đậm thành BĂNG ĐỎ riêng rẽ (gradient đỏ, chữ
  trắng 18px + icon lịch, viền đáy 4px; hôm nay = băng vàng), khối cách nhau space-y-5
- constants.makeEntrySorter: "Cả ngày" KHÔNG còn hạng 0 (đứng trước mọi thứ) mà coi
  như BUỔI SÁNG (hạng 1) -> trong buổi sáng xếp theo STT lãnh đạo. Sửa lỗi lịch
  "Cả ngày" của Ban đứng trước lịch "Sáng" của PCT (PCT STT nhỏ -> nay lên trước)

## 2026-06-12 — Nâng cấp hạ tầng: PWA, sao lưu tự động, realtime, audit log + RLS
- **#7 PWA:** public/manifest.webmanifest + public/sw.js (network-first cho điều hướng &
  Supabase REST GET, cache-first cho asset) + đăng ký SW trong main.jsx + meta iOS trong
  index.html. Cài lên màn hình điện thoại, xem lịch offline (bản đã tải gần nhất).
- **#8 Sao lưu tự động:** .github/workflows/db-backup.yml — cron 22:00 UTC hằng ngày,
  psql xuất từng bảng ra JSON + backup-full.json, lưu artifact (90 ngày). Chỉ đọc.
- **#5 Realtime:** schema.sql đưa schedule_entries + danh mục vào publication
  supabase_realtime (idempotent). App.jsx subscribe postgres_changes, gom 400ms rồi
  refetch — lịch tự cập nhật khi người khác sửa, không cần tải lại trang.
- **#4 Audit log + RLS:** migration 2026-06-12-audit-log-rls.sql — bảng activity_log +
  trigger log_schedule_change (bọc EXCEPTION để lỗi log không làm hỏng thao tác lịch);
  helper is_app_admin()/is_app_writer() SECURITY DEFINER; SIẾT RLS: SELECT mở cho
  authenticated, GHI danh mục/profiles=admin, GHI lịch=mọi vai trò trừ nguoi_xem
  (chốt admin gốc qua email JWT). Tab Quản trị "Nhật ký" (AdminLog.jsx) xem 300 thao
  tác gần nhất. GỠ: xóa file migration -> schema.sql tự khôi phục policy mở.

## 2026-06-12 — Sửa lịch: cho phép sửa cả danh sách "Lãnh đạo"
- ScheduleForm: hiện phần chọn Lãnh đạo + chip nhóm CẢ KHI SỬA (trước chỉ khi thêm mới);
  điền sẵn tất cả lãnh đạo của sự kiện (cùng group_id) + group_label
- Lưu khi sửa: ĐỐI CHIẾU theo group_id -> cập nhật mục của lãnh đạo còn lại (giữ id/xe),
  tạo mục cho lãnh đạo mới thêm (chung group_id), xóa mục của lãnh đạo bị bỏ
- api.createEntries: nhận group_id truyền sẵn (giữ nhóm khi thêm lãnh đạo vào sự kiện cũ)

## 2026-06-12 — Điều xe cho CẢ NHÓM + bỏ xe riêng mặc định khỏi bảng điều xe
- api.assignVehicles(ids, ...): gán/bỏ gán xe nhiều mục cùng lúc (.in)
- VehicleBoard: "Chuyến cần xe" gom theo group_id -> 1 mục, chọn xe gán cho CẢ NHÓM
  (assignVehicles); lưới xe gộp mục cùng group_id thành 1 ô, "Bỏ gán" gỡ cả nhóm
- usesVehicle CHỈ tính xe đã GÁN TAY (e.vehicle_id) -> xe riêng mặc định của PCT/Đoàn
  KHÔNG còn hiện/tính trên bảng + không tính khi cảnh báo trùng (bỏ nhánh dedicated)

## 2026-06-12 — SỬA LỖI nghiêm trọng: migration ghi đè HỌ TÊN lãnh đạo Ban
- Triệu chứng: sau mỗi lần deploy, họ tên thành viên Ban bị đổi thành tên Ban
  (vd "Hoàng Anh Tuấn" -> "Ban Kinh tế Ngân sách"); người dùng sửa tay rồi lại bị đổi
- Nguyên nhân: 2026-06-12-chuan-hoa-du-lieu.sql có bước "đồng bộ full_name dòng Ban =
  tên Ban" (cho mô hình cũ mỗi Ban 1 dòng đơn vị). Nay mỗi Ban gồm nhiều thành viên
  đích danh -> bước này GHI ĐÈ tên thành viên; Actions chạy lại mỗi deploy -> lặp lại
- Sửa: XÓA hẳn bước đó. Migration không còn đụng vào họ tên lãnh đạo
- (Dữ liệu lãnh đạo lưu ở bảng `leaders` trên Supabase Postgres)

## 2026-06-12 — Sửa khoảng trắng lớn khi in + lề trên/dưới 2cm
- Nguyên nhân khoảng trắng: .print-root tbody tr {break-inside: avoid} ép cả khối
  ngày (ô Ngày dùng rowSpan) sang trang sau -> đổi thành auto để nội dung lấp đầy trang
- Lề: @page margin 10mm 8mm -> 20mm 12mm (trên/dưới 2cm). Sửa CẢ index.css VÀ
  lib/print.js (print.js chèn @page lúc in nên đè CSS)

## 2026-06-12 — Thứ tự sắp xếp lịch tuần + bản in: Sáng->Chiều rồi theo STT nhóm/lãnh đạo
- constants.makeEntrySorter(leaders, groups): so sánh trong ngày -> (1) Sáng trước Chiều
  (ca_ngay đầu; gio theo mốc 12:00), (2) STT nhóm nếu có group_label, ngược lại STT lãnh đạo,
  tăng dần; tie-break: STT lãnh đạo -> start_time -> nội dung
- WeekView: cả Đầy đủ (sort trước khi gộp ô) và Gọn (sort dayEntries) dùng entrySorter
- WeekPrintSheet: mergeDay sort theo entrySorter (bỏ sortKey theo giờ cũ)

## 2026-06-12 — Ô nhập NGÀY định dạng dd/mm/yyyy (không theo locale trình duyệt)
- Lỗi: <input type="date"> hiện mm/dd/yyyy (kiểu Mỹ) theo locale trình duyệt, không ép được
- DateField.jsx: ô text dd/mm/yyyy + nút lịch (mở showPicker của input date ẩn);
  parse/format qua dates.isoToDMY / dmyToISO (giá trị vẫn lưu ISO yyyy-MM-dd)
- Thay 3 ô type=date: ScheduleForm (Ngày), ApprovalQueue + EntryDetail (điều chỉnh)
- Các nơi HIỂN THỊ ngày vốn đã dd/MM/yyyy (date-fns locale vi)

## 2026-06-12 — Luồng duyệt lịch Đoàn ĐBQH: cb_ctqh nhập -> Phó Trưởng Đoàn duyệt
- 2 vai trò mới: pho_truong_doan (duyệt CHỈ lịch doan) + cb_ctqh (nhập lịch doan -> cho_duyet)
- permissions: canCreateFor(cb_ctqh->doan); initialStatus(leader, profile) (cb_ctqh->cho_duyet);
  canReview thêm pho_truong_doan; thêm canReviewEntry(profile,entry,leader) phân loại theo doan
- ApprovalQueue lọc theo canReviewEntry; EntryDetail.canModerate dùng canReviewEntry;
  App.pendingCount đếm theo quyền; ScheduleForm truyền profile vào initialStatus
- schema: profiles role check thêm pho_truong_doan/cb_ctqh (+ALTER idempotent)
- Migration 2026-06-12-tai-khoan-ctqh-doan.sql: hoalt@thanhhoa.gov.vn (mk 6, Lương Thị Hoa,
  pho_truong_doan, gắn leader doan) + ctqh@thanhhoa.gov.vn (mk 7, cb_ctqh); token = '' (tránh lỗi GoTrue)

## 2026-06-12 — Nhóm thành phần: cột TT tự đánh số 1..N (như tab Lãnh đạo)
- AdminGroups: TT thành số thứ tự dòng tự động (đọc-only) + nút ↑↓ hoán đổi sort_order;
  bỏ ô nhập "Thứ tự" thủ công (form thêm + dòng sửa); thêm mới tự lấy sort_order = max+1

## 2026-06-12 — Tinh gọn thẻ lịch tuần + bỏ dòng "Gồm:" trong chi tiết
- EntryCard: thêm prop brief -> thẻ lịch tuần BỎ dòng TP và Lái xe, in ĐẬM + rõ Giờ
  (icon đỏ, font-bold). WeekView truyền brief; DayView vẫn hiện đầy đủ
- EntryDetail: bỏ dòng "Gồm: <danh sách lãnh đạo>" dưới Lãnh đạo/Đơn vị (Thành phần
  bên dưới đã liệt kê đủ)

## 2026-06-12 — Sửa cảnh báo trùng địa điểm SAI với sự kiện nhiều lãnh đạo
- Lỗi: 1 sự kiện có nhiều lãnh đạo Ban -> nhiều dòng cùng địa điểm -> tự cảnh báo
  "TRÙNG ĐỊA ĐIỂM" lẫn nhau (dù là cùng một sự kiện)
- App.dupMap: gom theo SỰ KIỆN (group_id, hoặc nội dung+ngày+buổi) trước khi đếm;
  chỉ cảnh báo khi có >= 2 SỰ KIỆN KHÁC NHAU cùng địa điểm; danh sách "trùng với"
  gộp tên các lãnh đạo của sự kiện kia

## 2026-06-12 — Sửa: "Làm việc tại cơ quan" KHÔNG in được Thành phần
- ScheduleForm: tick at_office trước đây lưu participants=null + ẩn ô Thành phần
  -> Sửa: ô Thành phần LUÔN hiện (chỉ ẩn Địa điểm); lưu participants bình thường
- WeekPrintSheet: bỏ việc để trống Thành phần cho at_office -> in group_label/compactParticipants
- EntryDetail: nhánh at_office hiện thêm dòng Thành phần (nếu có) để xem trước khi in
- EntryCard (ô lịch) vẫn tối giản: chỉ Nội dung + "Làm việc tại cơ quan"
- Lưu ý: mục at_office tạo TRƯỚC bản vá có participants=null -> sửa & lưu lại để in TP

## 2026-06-12 — Cho phép Điều chỉnh / Từ chối lịch ĐÃ DUYỆT (trong chi tiết)
- EntryDetail "Xử lý nhanh": canModerate cho cả cho_duyet/da_duyet/da_dieu_chinh
  (trước chỉ cho_duyet). Đã duyệt -> ẩn nút Phê duyệt, hiện Điều chỉnh + Từ chối
- Thêm form Điều chỉnh inline (nội dung/ngày/buổi/địa điểm + ghi chú bắt buộc) ->
  trạng thái da_dieu_chinh; áp dụng cho CẢ NHÓM (mergedIds) qua api.updateEntries
- Từ chối lịch đã duyệt -> tu_choi kèm lý do (cả nhóm)

## 2026-06-12 — Duyệt 1 thẻ (lịch tuần) = duyệt cả nhóm thành viên
- api.reviewEntries(ids, ...): cập nhật trạng thái nhiều mục cùng lúc (.in('id', ids))
- EntryDetail "Xử lý nhanh": doApprove/doReject áp dụng cho TẤT CẢ mục đã gộp
  (mergedIds = các mục cùng nội dung+ngày+buổi/giờ) -> duyệt/từ chối cả nhóm 1 lần
- ApprovalQueue giữ nguyên (duyệt từng mục / "Duyệt cả tuần")

## 2026-06-12 — Lịch nhập theo nhóm KHÔNG cảnh báo trùng địa điểm
- App.dupMap: bỏ qua entry có group_label -> chọn nhanh theo nhóm là chủ đích, không
  tự cảnh báo trùng địa điểm lẫn nhau và không gây cảnh báo cho mục khác

## 2026-06-12 — Gộp mục trùng (nhóm nhiều đơn vị cùng cột) -> 1 thẻ trên lịch
- Vấn đề: chọn nhóm (vd Ban Pháp chế) gồm nhiều thành viên cùng 1 cột -> tạo nhiều
  mục giống hệt -> hiện nhiều thẻ trùng trong cùng cột
- WeekView chế độ Đầy đủ: dùng mergeEntries + renderMergedCard (như chế độ Gọn) để
  gộp mục cùng nội dung+buổi/giờ+địa điểm thành 1 thẻ (bỏ renderCard cũ)
- DayView: gộp tương tự trong mỗi khối Sáng/Chiều; MonthView: đếm theo SỰ KIỆN (dedupe)
- Xóa thẻ đã gộp -> xóa CẢ NHÓM mục: api.deleteEntries(ids) + App.onDeleteMany
  (truyền vào WeekView/DayView); mergeEntries thu thập ids các mục con
- Lưu ý: ApprovalQueue vẫn liệt kê từng mục (duyệt từng cái / "Duyệt cả tuần")

## 2026-06-12 — Nhóm ở trường Lãnh đạo dùng CHUNG định nghĩa với ô Thành phần
- Bỏ định nghĩa riêng "Đơn vị thuộc nhóm" (UnitTicks + cột participant_groups.leader_ids)
- Thành viên nhóm = các lãnh đạo được tick trong "Danh sách thành phần" (suy từ members):
  constants.leaderLabel + groupLeaderIds(group, leaders) = leaders mà members chứa nhãn
- ScheduleForm: chip nhóm ở trường Lãnh đạo dùng groupLeaderIds (lọc theo quyền) -> tạo
  mục cho đúng các lãnh đạo + group_label + điền Thành phần; hai nơi luôn đồng nhất
- AdminGroups: bỏ UnitTicks, dùng leaderLabel từ constants; cập nhật hướng dẫn
- schema.sql/seed.sql: bỏ cột leader_ids; xóa migration 2026-06-12-gan-don-vi-cho-nhom.sql
  (cột cũ trên DB nếu còn thì vô hại, không dùng tới)

## 2026-06-12 — Chọn Nhóm thành phần ở trường Lãnh đạo (lịch ghi theo tên nhóm)
- schema.sql: participant_groups.leader_ids uuid[] (đơn vị thuộc nhóm) +
  schedule_entries.group_label text (nhãn nhóm hiển thị thay tên đơn vị)
- Migration 2026-06-12-gan-don-vi-cho-nhom.sql: tự gán leader_ids cho các nhóm
  sẵn có theo tên (Thường trực->pct, Đoàn->doan, Ban->ban, Văn phòng->vanphong); idempotent
- AdminGroups: thêm UnitTicks (ô vàng) gán đơn vị/lãnh đạo thuộc nhóm -> leader_ids
- ScheduleForm: trường Lãnh đạo có chip "Chọn nhanh theo nhóm"; chọn nhóm -> thêm
  các leader_ids (lọc theo quyền) + đặt group_label; lưu group_label vào từng mục
- Hiển thị: EntryCard/EntryDetail/WeekPrintSheet -> ghi group_label thay tên đơn vị
  (mỗi đơn vị 1 ô đều ghi tên nhóm; chi tiết liệt kê "Gồm:" các đơn vị)
- seed.sql: participant_groups có leader_ids theo leader_type

## 2026-06-12 — Chuẩn hóa dữ liệu: STT tự động, bỏ "Đ/c" tên, tên Ban đầy đủ
- Migration 2026-06-12-chuan-hoa-du-lieu.sql (idempotent): bỏ tiền tố Đ/c/Đồng chí
  trong leaders.full_name; đổi tên 4 Ban đầy đủ (giữ "Ban", bỏ viết tắt/gạch ngang):
  Ban Kinh tế Ngân sách / Ban Pháp chế / Ban Văn hóa Xã hội / Ban Dân tộc
  (short_name = phần không có "Ban"); sort_order đánh lại liền mạch 1..N
- AdminLeaders: cột TT TỰ đánh số 1,2,3 (đọc-only) + nút ↑↓ hoán đổi sort_order;
  "Thêm lãnh đạo" tự lấy sort_order = max+1 (bỏ ô nhập thứ tự thủ công)
- seed.sql đồng bộ chuẩn mới (tên không Đ/c, Ban đầy đủ, sort_order 1..9, nhóm TP bỏ viết tắt)
- Nội dung/Thành phần lịch VẪN ghi "Đ/c" tự do (không đụng) — chỉ chuẩn hóa danh mục lãnh đạo

## 2026-06-12 — Cờ "Làm việc tại cơ quan" (at_office)
- schema.sql: ALTER ADD COLUMN at_office boolean not null default false (idempotent)
- ScheduleForm: checkbox "Làm việc tại cơ quan"; tick -> ẩn + bỏ bắt buộc Địa điểm/Thành phần,
  lưu location/participants = null, vào THẲNG da_duyet (không cần phê duyệt mọi vai trò)
- EntryCard / EntryDetail: at_office -> chỉ hiện Nội dung (+Lãnh đạo) + dòng in đậm nổi bật
  "Làm việc tại cơ quan" (nền amber), ẩn Thời gian/Địa điểm/Thành phần/Lái xe
- WeekPrintSheet: cột Địa điểm in đậm "Làm việc tại cơ quan", Thành phần để trống
- VehicleBoard: loại entry at_office khỏi panel "Chuyến cần xe"

## 2026-06-12 — Lãnh đạo HĐND tỉnh + Đoàn ĐBQH: ô Lái xe LUÔN để trống
- Yêu cầu: lịch của pct/doan không hiển thị lái xe (các đ/c tự bố trí xe riêng),
  kể cả khi Văn phòng có gán xe thủ công -> đảo lại quyết định "Xe riêng PCT mặc định"
- constants.js: thêm hidesDriver(leaderType) = leaderType ∈ {pct, doan}
- WeekView (Đầy đủ + Gọn), DayView, EntryDetail: hidesDriver -> vehicle = null ('—')
- EntryDetail: ẩn luôn khu "gán xe nhanh" cho pct/doan (showVehicle += !hidesDriver)
- KHÔNG đổi VehicleBoard (bảng điều xe nội bộ vẫn theo dõi xe riêng để tránh trùng);
  WeekPrintSheet vốn đã bỏ cột Lái xe nên không ảnh hưởng

## 2026-06-12 — SỬA LỖI đăng nhập "Database error querying schema"
- Triệu chứng: nhập email+mật khẩu -> "Database error querying schema" (lỗi GoTrue, không phải app)
- Nguyên nhân GỐC: migration tạo 5 tài khoản chèn thẳng vào auth.users nhưng bỏ trống các
  cột token (confirmation_token, recovery_token, email_change, email_change_token_new/current,
  reauthentication_token) -> mặc định NULL. GoTrue (Go) quét các cột này vào string non-nullable
  -> gặp NULL thì ném lỗi khi đăng nhập.
- Sửa 2026-06-12-tao-tai-khoan.sql: INSERT set các cột token = '' cho user mới + thêm khối
  UPDATE auth.users coalesce(...,'') sửa mọi tài khoản đã tạo trước (idempotent, gồm cả khách)
- Áp dụng: push -> GitHub Actions db-migrate tự chạy, HOẶC dán khối UPDATE vào Supabase SQL Editor

## 2026-06-12 — Khung hình theo thiết bị (Tự động/Máy tính/Điện thoại)
- DeviceSelect.jsx: dropdown ở header chọn 'auto'|'desktop'|'mobile', lưu localStorage
- App.jsx: matchMedia('(max-width:767px)') -> isMobile (ép thủ công hoặc auto+màn hẹp);
  phoneFrame = ép 'mobile' trên màn rộng -> bọc <main> trong khung điện thoại (ring bezel)
- WeekView: nhận isMobile -> ép chế độ Gọn (khối từng ngày, kéo dọc), lưới grid-cols-1,
  ẩn nút Đầy đủ/Gọn, thay bằng nhãn "Chế độ điện thoại"

## 2026-06-12 — Đường nét lịch tuần đậm/nhạt tách khối ngày + lọc theo nhóm cột
- WeekView (chế độ Đầy đủ): đường DỌC giữa cột nhạt (slate-200), đường ngang giữa
  Sáng/Chiều rất nhạt (slate-100), đường ngang giữa các NGÀY ĐẬM 2px (slate-300,
  ngày hôm nay = amber-300) -> mỗi ngày thành 1 khối nổi bật
- FilterBar "đơn vị": thêm Lãnh đạo HĐND tỉnh / Đoàn ĐBQH / Lãnh đạo Văn phòng
  (giá trị 'grp:<leader_type>'); constants.leaderInUnit() dùng chung cho Week/Day/Month

## 2026-06-12 — Sửa lỗi GỐC không gộp tên nhóm khi in: lệch tiền tố kính ngữ
- Triệu chứng: in ra vẫn liệt kê đủ tên dù đã định nghĩa nhóm. Nguyên nhân: `present`
  so khớp bằng `norm(s).includes(memberName)` — đòi cả tiền tố; nhóm lưu "Đ/c X" mà
  lịch ghi "Đồng chí X" (hoặc tên trần) -> includes=false -> coi như thiếu người -> bỏ gộp
- Sửa WeekPrintSheet: thêm coreName() (bỏ tiền tố Đ/c|Đồng chí|Ông|Bà) + isSamePerson()
  dùng CHUNG cho cả bước kiểm đủ người lẫn bước thay thế (trước đây 2 bước lệch nhau)
- test-compact.mjs: thêm ca 8 (lịch "Đồng chí" vs nhóm "Đ/c") + ca 9 (tên trần) — 9/9 đạt

## 2026-06-12 — Bản in: gộp cột Thành phần + sửa lỗi nhận diện nhóm
- Gộp Đơn vị/Lãnh đạo + Thành phần thành 1 cột "Thành phần" (5 cột)
- compactParticipants: THAY đoạn thành viên khớp nhóm bằng tên nhóm, GIỮ phần sau
  dấu chấm (Cán bộ tham dự...); sửa bug chức vụ "PCT Thường trực HĐND tỉnh" chứa
  tên nhóm gây bỏ qua gộp; kiểm chứng bằng scripts/test-compact.mjs (5 ca đạt)

## 2026-06-12 — Tick lãnh đạo khi soạn nhóm + tinh gọn bản in
- AdminGroups: LeaderTicks — tick lãnh đạo/đơn vị để chèn "tên, chức vụ" vào members
- WeekPrintSheet: BỎ cột Lái xe; cột Đơn vị/Lãnh đạo ghi GỌN bằng tên Nhóm thành phần
  nếu Thành phần chứa members của nhóm (groups truyền từ App qua WeekView)

## 2026-06-12 — Xe riêng PCT mặc định tuyệt đối
- Lịch PCT luôn hiện lái xe riêng (kể cả họp tại trụ sở); lịch PCT vốn không cần duyệt
- VehicleBoard: lãnh đạo có xe riêng -> chuyến KHÔNG vào "Chuyến cần xe"; dòng xe riêng
  hiển thị cả chuyến mặc định "(xe riêng mặc định)" không có nút bỏ gán;
  usesVehicle/findConflicts tính cả chuyến mặc định khi cảnh báo trùng giờ

## 2026-06-12 — Xử lý nhanh trong hộp chi tiết lịch
- EntryDetail thêm khu "Xử lý nhanh": Phê duyệt / Từ chối (canReview + status cho_duyet)
  và chọn xe tại chỗ (canAssignVehicle, gợi ý xe riêng đầu, cảnh báo trùng giờ, bỏ gán)
- Sau thao tác: refresh + đóng modal; App truyền profile + onChanged vào EntryDetail

## 2026-06-12 — Họp tại cơ quan không cần điều xe
- isHqLocation (constants): địa điểm 'Trụ sở Đoàn ĐBQH và HĐND tỉnh' -> bỏ khỏi
  panel "Chuyến cần xe" (VehicleBoard) và không tự hiện lái xe riêng
  (WeekView/DayView/EntryDetail/WeekPrintSheet); xe gán tay vẫn hiển thị

## 2026-06-12 — Bản in lịch tuần kiểu CÔNG VĂN (A4 dọc)
- WeekPrintSheet.jsx: bản in riêng chỉ hiện khi in (hidden print:block) — bảng theo ngày:
  Ngày | Thời gian | Nội dung | Địa điểm | Đơn vị/Lãnh đạo | Thành phần | Lái xe;
  gộp mục giống nhau; mục chờ duyệt chú thích "(chờ duyệt)"; bỏ mục từ chối
- lib/print.js: printPage(orientation) chèn @page tạm — lịch tuần in DỌC, điều xe in NGANG
- Màn hình giữ nguyên (print:hidden khi in); thead lặp lại mỗi trang

## 2026-06-12 — Chế độ Gọn gộp mục trùng + in A4 ngang chuẩn
- WeekView Gọn: mergeEntries gộp mục cùng nội dung+buổi/giờ+địa điểm thành 1 thẻ
  (lãnh đạo và thành phần nối '; '); Sửa/Xóa/Chi tiết thao tác trên mục gốc đầu tiên
- Print CSS: bảng width 100% table-layout fixed font 9.5px vừa A4 ngang; thead lặp lại
  khi sang trang (table-header-group); không cắt đôi hàng; bỏ line-clamp; đen trắng toàn bộ

## 2026-06-12 — Trùng địa điểm quét CẢ NĂM + chi tiết ngày; mở quyền xem
- App nạp entries cả năm (anchor year); dupMap: id -> [{date, name}] các mục trùng
- Hiển thị rõ "TRÙNG ĐỊA ĐIỂM với: 15/06 (Ban X); ..." ở ô lịch / chi tiết / Chờ duyệt
- canSeeEntry: mọi vai trò (kể cả nguoi_xem) thấy cả lịch chưa duyệt

## 2026-06-12 — Cảnh báo trùng địa điểm trong tuần (màu tím)
- >= 2 lịch của các Ban cùng tuần + cùng địa điểm (chuẩn hóa chữ thường, bỏ địa điểm
  trong COMMON_LOCATIONS) -> dupLocIds (App.jsx) -> tô tím nổi bật: viền+nền+huy hiệu
  trên EntryCard, ghi chú trong EntryDetail, chip + viền trái tím ở ApprovalQueue
- Mục đích: người duyệt thấy ngay để gộp đoàn / điều phối chung xe

## 2026-06-12 — Nhân bản lịch + 5 tài khoản nội bộ tự động
- Nút Nhân bản (Copy) trên ô lịch + modal chi tiết: mở form điền sẵn, lưu thành mục MỚI
- supabase/migrations/2026-06-12-tao-tai-khoan.sql: 5 user (hainq/lamlt/thttdn/hctcqt/ban
  @thanhhoa.gov.vn, mật khẩu 1-5, pw_set=true, role gán sẵn; "ban" theo dõi cả 4 Ban)
- Workflow chạy thêm supabase/migrations/*.sql (idempotent) + đếm tài khoản trong notice

## 2026-06-12 — Ô lịch đủ 6 mục + lái xe riêng tự động
- EntryCard (cả Đầy đủ và Gọn): Nội dung, Lãnh đạo, Thời gian, Địa điểm, TP, Lái xe (thiếu -> "—")
- Lịch PCT / Phó Trưởng Đoàn chưa gán xe -> tự hiện lái xe + biển số xe riêng của đồng chí đó
  (dedicatedByLeader: vehicle_type='rieng' + assigned_leader_id)
- AdminVehicles: gắn xe riêng được cho cả leader_type 'doan'; EntryDetail luôn có dòng Lái xe

## 2026-06-12 — ĐÃ XÁC MINH chạy thật: workflow CSDL xanh
- Secret SUPABASE_DB_URL = Session pooler URI vùng aws-1-ap-northeast-2 (Seoul), @ trong mật khẩu -> %40
- Workflow tự cắt khoảng trắng thừa khi dán secret; lỗi báo ra annotations (che mật khẩu)
- Run cuối: success; 6 bảng xác nhận: bans, leaders, profiles, vehicles, schedule_entries, participant_groups

## 2026-06-12 — Tự động cập nhật cấu trúc CSDL qua GitHub Actions
- .github/workflows/db-migrate.yml: push thay đổi supabase/schema.sql -> tự chạy
  psql schema.sql vào Supabase (cần secret SUPABASE_DB_URL, Session pooler URI)
- Chỉ chạy schema.sql idempotent; seed.sql không bao giờ chạy tự động

## 2026-06-12 — Chọn lãnh đạo theo cột + Sao lưu/Phục hồi
- Bấm "+" ở ô của cột nào -> form chỉ hiện nhóm lãnh đạo cột đó (prefill.leaderIds)
- Tab Quản trị "Sao lưu": tải toàn bộ dữ liệu ra .json; Phục hồi từ file (xóa + nạp lại,
  giữ id; profiles chỉ cập nhật theo email tồn tại, tham chiếu mồ côi được null hóa)

## 2026-06-12 — SỰ CỐ + chốt an toàn seed.sql
- Người dùng chạy lại seed.sql theo hướng dẫn cũ -> mất dữ liệu đã sửa trên web
- Khắc phục: seed.sql tự DỪNG (raise exception) nếu bảng leaders đã có dữ liệu;
  khối DELETE chuyển thành comment, chỉ bỏ comment khi cố ý reset
- QUY TẮC từ nay: nâng cấp cấu trúc -> chỉ đưa schema.sql (idempotent) hoặc
  snippet migration nhỏ; TUYỆT ĐỐI không bảo người dùng chạy lại seed.sql

## 2026-06-12 — Hiển thị đủ 4 mục + modal chi tiết + nhóm thành phần
- EntryCard luôn hiện đủ: Nội dung, Thời gian, Địa điểm, TP (— nếu trống); bấm vào ô → EntryDetail
- EntryDetail: hiện đầy đủ không cắt chữ; GỘP thành phần của các mục trùng nội dung+ngày+giờ
- ScheduleForm: Địa điểm + Thành phần thành bắt buộc; ô tick "nhóm thành phần" chèn nhanh
- Bảng mới participant_groups (schema + seed 5 nhóm mẫu) + tab Quản trị "Nhóm thành phần"

## 2026-06-12 — Tài khoản khách (chỉ xem) trên trang đăng nhập
- Ô vàng + nút "Vào xem ngay": user@thanhhoa.gov.vn / password (pattern HDNDKPI)
- Là tài khoản Supabase THẬT (role nguoi_xem) vì RLS yêu cầu đăng nhập — tạo 1 lần
  trong Dashboard -> Authentication -> Add user (Auto Confirm); xem README mục 3b
- Khách bỏ qua màn bắt tạo mật khẩu (isGuestEmail) và không có nút đổi mật khẩu

## 2026-06-12 — Thêm cột Đoàn ĐBQH tỉnh + dữ liệu lịch thật tuần 24
- leader_type mới 'doan': đ/c Lương Thị Hoa (TUV, Phó Trưởng Đoàn), đ/c Bùi Văn Dũng (ĐBQH chuyên trách)
- cb_tonghop nhập được lịch pct + doan (auto da_duyet); cảnh báo trùng + điều xe áp dụng cả doan
- schema.sql có ALTER idempotent mở rộng check constraint — chạy lại được trên DB cũ
- seed.sql: thay dữ liệu mẫu bằng lịch tuần 24/2026 (08-14/6) theo văn bản thật; bật cột Lãnh đạo Văn phòng (trực T7/CN)

## 2026-06-11 — Chuyển lịch tuần sang cột ĐƠN VỊ (yêu cầu người dùng)
- 5 cột: "Lãnh đạo HĐND tỉnh" (gộp 2 PCT) + 4 Ban; tên người ghi trong Nội dung
- seed: PCT đích danh (đ/c Lê Tiến Lam — UV BTV, PCT TT; đ/c Nguyễn Quang Hải — TUV, PCT);
  12 thành viên Ban gộp thành 4 dòng đơn vị Ban; bỏ nhãn "Thường trực HĐND tỉnh"
- Nhập lịch vẫn chọn đích danh PCT/Ban (giữ gợi ý xe riêng); cảnh báo trùng buổi chỉ cho PCT

## 2026-06-11 — Khởi tạo toàn bộ ứng dụng (v1)
- Scaffold Vite + React + Tailwind theo pattern HDNDKPI; auth magic link → mật khẩu
- schema.sql + seed.sql (4 Ban, 17 lãnh đạo, 4 xe, lịch mẫu tuần hiện tại)
- WeekView (bảng chính quyền Sáng/Chiều, chế độ Gọn mobile), MonthView, DayView
- ScheduleForm multi-leader + cảnh báo trùng; ApprovalQueue (duyệt/điều chỉnh/từ chối + duyệt cả tuần)
- VehicleBoard + cảnh báo trùng xe; Admin (tài khoản/lãnh đạo/xe); print CSS A4 ngang
- Build + lint xanh. CHƯA: tạo project Supabase thật, deploy Vercel, exporters Word/Excel (G6)
