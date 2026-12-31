const test = require('node:test');
const assert = require('node:assert');
const { calculateFee } = require('../src/fee');

test('motorbike: gửi đúng 4 giờ đầu ban ngày (07:30 -> 11:30)', () => {
  assert.strictEqual(calculateFee('motorbike', '07:30', '11:30'), 3000);
});

test('motorbike: quá 4 giờ có lẻ phút làm tròn lên (07:30 -> 12:10)', () => {
  assert.strictEqual(calculateFee('motorbike', '07:30', '12:10'), 4000);
});

test('motorbike: lấy xe đúng mốc 22:00 tính phụ phí đêm (18:00 -> 22:00)', () => {
  assert.strictEqual(calculateFee('motorbike', '18:00', '22:00'), 8000);
});

test('motorbike: gửi cả ngày tới đêm chạm trần tối đa 15.000 đ (06:00 -> 23:00)', () => {
  assert.strictEqual(calculateFee('motorbike', '06:00', '23:00'), 15000);
});

test('bicycle: gửi 6 giờ ban ngày (07:00 -> 13:00)', () => {
  assert.strictEqual(calculateFee('bicycle', '07:00', '13:00'), 3000);
});

test('bicycle: gửi dưới 4 giờ lấy xe sau 22:00 tính phụ phí đêm (21:00 -> 23:30)', () => {
  assert.strictEqual(calculateFee('bicycle', '21:00', '23:30'), 5000);
});

test('motorbike: chỗ lạ khi gửi qua đêm (20:00 -> 07:00) code hiện tại tính 3.000 đ thay vì theo bảng giá', () => {
  assert.strictEqual(calculateFee('motorbike', '20:00', '07:00'), 3000);
});

test('bicycle: gửi đúng 4 giờ đầu ban ngày (07:00 -> 11:00)', () => {
  assert.strictEqual(calculateFee('bicycle', '07:00', '11:00'), 2000);
});

test('bicycle: quá 4 giờ có lẻ phút làm tròn lên (07:00 -> 11:10)', () => {
  assert.strictEqual(calculateFee('bicycle', '07:00', '11:10'), 2500);
});

test('bicycle: lấy xe đúng mốc 22:00 tính phụ phí đêm (18:00 -> 22:00)', () => {
  assert.strictEqual(calculateFee('bicycle', '18:00', '22:00'), 5000);
});

test('bicycle: gửi cả ngày tới đêm chạm trần tối đa 8.000 đ (06:00 -> 23:00)', () => {
  assert.strictEqual(calculateFee('bicycle', '06:00', '23:00'), 8000);
});

test('motorbike: lấy xe trước 06:00 sáng tính phụ phí đêm (02:00 -> 05:30)', () => {
  assert.strictEqual(calculateFee('motorbike', '02:00', '05:30'), 8000);
});

test('motorbike: lấy xe đúng mốc 06:00 sáng không tính phụ phí đêm (02:00 -> 06:00)', () => {
  assert.strictEqual(calculateFee('motorbike', '02:00', '06:00'), 3000);
});

test('loại xe không hợp lệ trả về mặc định 3.000 đ', () => {
  assert.strictEqual(calculateFee('car', '07:00', '10:00'), 3000);
});
