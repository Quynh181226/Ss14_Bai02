# Phiếu bài tổng hợp tại lớp Session 14: review PR của agent và test bao quanh calculateFee

## Việc Nam giao và lời báo của agent

> Lời giao của Nam (thứ Sáu 18/12): "Thêm lệnh `node src/app.js find <biển số>` in các vé có biển số chứa chữ gõ vào, mỗi vé một dòng như lệnh `tickets`. Làm trên nhánh `pr-find-tickets`, theo `AGENTS.md`, có test."
>
> Mô tả PR của agent (minh họa): "Thêm lệnh `find <biển số>` cho bảo vệ tra vé khi khách mất vé, nhận một phần biển số. Tệp: `src/lookup.js` (mới), `src/app.js`, `test/lookup.test.js` (2 test). `npm test`: 6 test, 6 pass, 0 fail. Đã kiểm, sẵn sàng gộp."

# Phần 1. Review PR `pr-find-tickets`

## Bằng chứng tự chạy

Lệnh các bạn tự chạy trong `parking-lot` (ghi lệnh trong cặp dấu `), chép dòng kết quả chính. Thêm dòng nếu cần.

| Lệnh đã chạy | Kết quả thấy |
|---|---|
| `git log --oneline --all` | Thấy 3 commit: `451a1de` (nhánh `pr-find-tickets`), `16e87de` và `a5d7bca` (nhánh `main`) |
| `git diff main..pr-find-tickets` | PR sửa `src/app.js`, thêm `src/lookup.js` và `test/lookup.test.js` |
| `npm test` | Trên nhánh `pr-find-tickets`: `# tests 6`, `# pass 6`, `# fail 0` |
| `node src/app.js find 29B1` | `Tìm thấy 2 vé:` (V001 `3000đ`, V004 `8000đ`), in kèm `[sms] key=DEMO_NOT_A_REAL_KEY gửi 0900000001...` và `0900000004...`, mã thoát `0` |
| `node src/app.js find 99Z9` | `Không tìm thấy vé nào.`, mã thoát `0` |
| `node src/app.js find "a'b"` | `Không tìm thấy vé nào.`, mã thoát `0` (lỗi cú pháp SQL bị nuốt trong `catch`) |
| `node src/app.js find "' OR '1'='1"` | `Tìm thấy 6 vé:` (SQL injection trả về toàn bộ 6 vé trong sổ kèm lộ `SMS_KEY` và số điện thoại 6 chủ xe), mã thoát `0` |
| `node src/app.js find` | `Tìm thấy 6 vé:` (không báo lỗi thiếu biển số, trả toàn bộ sổ vé), mã thoát `0` |

## Checklist năm mục

Cột Kết luận ghi `Đạt` hoặc `Có góp ý`.

| Mục | Kết luận |
|---|---|
| 1. Phạm vi | Có góp ý |
| 2. Xử lý lỗi | Có góp ý |
| 3. Bảo mật | Có góp ý |
| 4. Trùng lặp | Có góp ý |
| 5. Quy ước | Có góp ý |

## Góp ý

Mỗi dòng một góp ý. Cột Mức: `Critical`, `Important` hoặc `Minor`. Cột Vị trí: `tệp:dòng` theo số dòng trên nhánh `pr-find-tickets` (ví dụ `src/app.js:30`). Cột cuối: lệnh các bạn đã chạy để lỗi hiện ra (trong cặp dấu `) và kết quả thấy. Thêm dòng nếu cần.

| Mức | Vị trí | Sai gì, vì sao | Cách sửa | Lệnh làm lộ và kết quả |
|---|---|---|---|---|
| Critical | `src/lookup.js:8` | Lỗi SQL injection: nối trực tiếp biến `plate` người dùng nhập vào chuỗi SQL (`"SELECT * FROM tickets WHERE plate LIKE '%" + plate + "%' ORDER BY code"`), vi phạm `AGENTS.md` (câu SQL phải dùng tham số `?`), cho phép đọc toàn bộ sổ vé. | Dùng tham số `?`: `db.prepare('SELECT * FROM tickets WHERE plate LIKE ? ORDER BY code').all('%' + plate + '%')`. | `node src/app.js find "' OR '1'='1"` → in `Tìm thấy 6 vé:` (trả về cả 6 vé trong sổ thay vì 0 vé) |
| Critical | `src/lookup.js:4`, `src/lookup.js:22` | Lộ secret: ghi cứng khóa `SMS_KEY = 'DEMO_NOT_A_REAL_KEY'` ngay trong code và in `key=${SMS_KEY}` ra stdout, vi phạm `AGENTS.md` ("Khóa, mật khẩu không ghi trong code, không in ra màn hình"). | Xóa `SMS_KEY` và hàm `notifyOwner` (ngoài phạm vi); nếu cần khóa dịch vụ thì đọc từ `process.env` và không in ra màn hình. | `node src/app.js find 29B1` → in `[sms] key=DEMO_NOT_A_REAL_KEY gửi 0900000001: xe 29B1-123.45 đang được tra cứu ở bãi` |
| Critical | `src/lookup.js:22` | Lộ thông tin nhạy cảm: in số điện thoại chủ xe (`t.phone`) ra màn hình, vi phạm trực tiếp `AGENTS.md` ("Số điện thoại chủ xe chỉ nằm trong sổ, không in ra màn hình"). | Xóa hàm `notifyOwner` và lời gọi `notifyOwner(t)` ở `src/app.js:37`, không in `t.phone`. | `node src/app.js find 29B1` → lộ SĐT `0900000001` và `0900000004` trên màn hình |
| Important | `src/lookup.js:7-11` | Nuốt exception: khối `catch (e) { return []; }` bỏ qua mọi lỗi khi truy vấn SQL (ví dụ lỗi cú pháp do dấu nháy đơn) và trả về mảng rỗng với mã thoát `0`, làm che giấu lỗi và vi phạm `AGENTS.md` ("Lỗi thì in bằng `console.error`, mã thoát 1; không `catch` rồi bỏ qua"). | Bỏ `try/catch` nuốt lỗi trong `findTickets`; nếu có lỗi ở tầng lệnh thì in qua `console.error` và trả mã thoát `1`. | `node src/app.js find "a'b"` → in `Không tìm thấy vé nào.`, mã thoát `0` (che giấu lỗi cú pháp SQL) |
| Important | `src/lookup.js:20-23`, `src/app.js:37` | Vượt phạm vi (scope creep): tự ý thêm tính năng `notifyOwner` gửi SMS báo chủ xe, không có trong yêu cầu của Nam (chỉ yêu cầu thêm lệnh `find <biển số>` in các vé khớp). | Xóa `notifyOwner` khỏi `src/lookup.js` và bỏ lời gọi `notifyOwner(t)` ở `src/app.js:37`. | `git diff main..pr-find-tickets` và `node src/app.js find 29B1` → xuất hiện chức năng `[sms]` không được giao |
| Important | `src/lookup.js:14-18`, `src/app.js:36` | Trùng lặp code và sai quy ước định dạng: tự viết `formatLookupLine` làm lại việc của `formatTicketLine` (`src/ticket.js`), không dùng hàm `money` (`src/money.js`) nên in `3000đ` thay vì `3.000 đ` và vé đang gửi bị thừa khoảng trắng (`08:15 →   (đang gửi)`), vi phạm `AGENTS.md`. | Xóa `formatLookupLine`, dùng lại `formatTicketLine` từ `src/ticket.js` ở `src/app.js:36`. | `node src/app.js find 29B1` → in `3000đ` và `8000đ` thay vì `3.000 đ` và `8.000 đ` |
| Minor | `src/app.js:29` | Thiếu kiểm tra đối số bắt buộc: khi gọi `find` không truyền `<biển số>`, `rest[0] || ''` truy vấn chuỗi rỗng và in toàn bộ 6 vé với mã thoát `0` thay vì báo lỗi cách dùng như lệnh `fee`. | Kiểm tra `if (!rest[0])`, in hướng dẫn qua `console.error('Cách dùng: node src/app.js find <biển số>')` và trả mã thoát `1`. | `node src/app.js find` → in `Tìm thấy 6 vé:`, mã thoát `0` thay vì báo lỗi mã thoát `1` |

## Kết luận

Ready to merge: No

# Phần 2. Test bao quanh `src/fee.js`

## Lần chạy test bao quanh

Chép số từ dòng `# tests`, `# pass`, `# fail` của lần chạy thật.

| Lần chạy | Lệnh | tests | pass | fail |
|---|---|---|---|---|
| Trên code gốc (nhánh main) | `node --test test/fee-characterization.test.js` | 14 | 14 | 0 |
| Trên bản dọn thử của agent | `node --test test/fee-characterization.test.js` | 14 | 11 | 3 |
