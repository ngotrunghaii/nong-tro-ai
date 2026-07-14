import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api';
let adminToken = '';
let farmerToken = '';
let farmerId = '';

const api = axios.create({
  baseURL: BASE_URL,
  validateStatus: () => true // Allow us to see error responses
});

async function runTests() {
  console.log('--- BẮT ĐẦU KIỂM THỬ TÍNH NĂNG HOẠT ĐỘNG HỆ THỐNG ---');

  // 1. Đăng nhập Admin
  console.log('\n[1] Đăng nhập Admin...');
  const loginRes = await api.post('/auth/login', {
    email: 'admin@nongtroai.vn',
    password: '27052005'
  });
  if (loginRes.data.success) {
    adminToken = loginRes.data.data.token;
    console.log('Admin đăng nhập thành công.');
  } else {
    console.error('Lỗi đăng nhập admin:', loginRes.data);
    return;
  }

  // 2. Lấy 1 farmer để test
  console.log('\n[2] Lấy thông tin 1 farmer...');
  const usersRes = await api.get('/admin/users', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  if (usersRes.data.success && usersRes.data.data.users.length > 0) {
    const farmer = usersRes.data.data.users.find(u => u.role !== 'admin');
    if (farmer) {
      farmerId = farmer._id;
      console.log('Lấy farmer thành công:', farmer.email, farmer.fullName);
    } else {
      console.log('Không tìm thấy farmer nào.');
      return;
    }
  }

  // 3. Admin khóa farmer
  console.log('\n[3] Admin khóa tài khoản farmer...');
  const lockRes = await api.patch(`/admin/users/${farmerId}/status`, { isActive: false }, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  console.log('Khóa tài khoản response:', lockRes.data);

  // 4. Admin mở khóa farmer
  console.log('\n[4] Admin mở khóa tài khoản farmer...');
  const unlockRes = await api.patch(`/admin/users/${farmerId}/status`, { isActive: true }, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  console.log('Mở khóa tài khoản response:', unlockRes.data);

  // 5. Kiểm tra API danh sách activities
  console.log('\n[5] Kiểm tra API danh sách hoạt động...');
  const activitiesRes = await api.get('/admin/activities', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  if (activitiesRes.data.success) {
    console.log(`Lấy thành công danh sách hoạt động. Số lượng: ${activitiesRes.data.data.pagination.total}`);
    const logs = activitiesRes.data.data.activities;
    console.log('2 log mới nhất:');
    logs.slice(0, 2).forEach(log => {
      console.log(`- Hành động: ${log.action}, Đối tượng: ${log.targetName}, Actor: ${log.actorName}`);
      console.log(`  IP: ${log.ipAddress}, Metadata:`, log.metadata);
      // Kiểm tra rò rỉ password/token
      const strLog = JSON.stringify(log);
      if (strLog.includes('password') || strLog.includes('token')) {
        console.error('CẢNH BÁO: Rò rỉ thông tin nhạy cảm trong log!');
      } else {
        console.log('  -> Không chứa dữ liệu nhạy cảm.');
      }
    });
  }

  // 6. Farmer thử gọi API admin
  console.log('\n[6] Kiểm tra quyền hạn farmer gọi API admin...');
  // Login farmer
  const farmerLoginRes = await api.post('/auth/login', {
    email: 'farmer@example.com',
    password: 'password123'
  });
  if (farmerLoginRes.data.success) {
    farmerToken = farmerLoginRes.data.data.token;
  }
  const farmerAttemptRes = await api.get('/admin/activities', {
    headers: { Authorization: `Bearer ${farmerToken}` }
  });
  console.log('Farmer gọi API Activities - Status:', farmerAttemptRes.status, farmerAttemptRes.data.message);

  // 7. Gọi không có token
  console.log('\n[7] Không gửi token gọi API admin...');
  const noTokenRes = await api.get('/admin/activities');
  console.log('Không token - Status:', noTokenRes.status, noTokenRes.data.message);

  console.log('\n--- HOÀN THÀNH KIỂM THỬ ---');
}

runTests();
