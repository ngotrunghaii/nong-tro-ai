import axios from 'axios';

const BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: BASE_URL,
  validateStatus: () => true
});

async function runTests() {
  console.log('--- BẮT ĐẦU KIỂM THỬ TÍNH NĂNG THỜI TIẾT ---');

  // 1. Đăng nhập Farmer
  console.log('\n[1] Đăng nhập Farmer...');
  const loginRes = await api.post('/auth/login', {
    email: 'farmer@example.com', 
    password: 'password123'
  });
  
  let farmerToken = '';
  if (loginRes.data.success) {
    farmerToken = loginRes.data.data.token;
    console.log('Farmer đăng nhập thành công.');
  } else {
    // Try another account
    const loginRes2 = await api.post('/auth/login', {
        email: 'test_farmer_dash@nongtro.com',
        password: 'password123'
    });
    if (loginRes2.data.success) {
      farmerToken = loginRes2.data.data.token;
      console.log('Farmer (dash) đăng nhập thành công.');
    } else {
      console.error('Lỗi đăng nhập farmer:', loginRes2.data);
      return;
    }
  }

  // 2. Lấy danh sách khu canh tác của farmer
  console.log('\n[2] Lấy danh sách khu canh tác...');
  const areasRes = await api.get('/cultivation-areas', {
    headers: { Authorization: `Bearer ${farmerToken}` }
  });
  
  if (!areasRes.data.success || !areasRes.data.data.items || areasRes.data.data.items.length === 0) {
    console.log('Farmer không có khu canh tác nào. Tạo 1 khu canh tác test...');
    const createRes = await api.post('/cultivation-areas', {
      name: 'Vườn thử nghiệm Geocoding',
      cropType: 'durian',
      areaSize: 1,
      areaUnit: 'ha',
      location: 'Long Khánh, Đồng Nai, Việt Nam', // Use string to test Geocoding
      currentStage: 'growing',
      startDate: new Date().toISOString()
    }, {
      headers: { Authorization: `Bearer ${farmerToken}` }
    });
    if (!createRes.data.success) {
        console.error('Không thể tạo khu canh tác test', createRes.data);
        return;
    }
    console.log('Tạo khu canh tác thành công:', createRes.data.data.id);
  }

  // Lấy lại danh sách
  const finalAreasRes = await api.get('/cultivation-areas', {
    headers: { Authorization: `Bearer ${farmerToken}` }
  });

  const area = finalAreasRes.data.data.items[0];
  console.log('Sử dụng khu canh tác:', area.name, 'ID:', area.id);

  // 3. Gọi API thời tiết
  console.log('\n[3] Gọi API Thời tiết cho khu canh tác...');
  const weatherRes = await api.get(`/weather/area/${area.id}`, {
    headers: { Authorization: `Bearer ${farmerToken}` }
  });

  if (weatherRes.data.success) {
    console.log('Gọi API thời tiết THÀNH CÔNG.');
    const data = weatherRes.data.data;
    console.log('- Khu vực:', data.area.name, data.area.location);
    console.log('- Tọa độ trả về:', data.current.temperature, 'độ C');
    console.log('- Có cảnh báo location không?', data.area.warning || 'Không');
    console.log('- Số ngày dự báo:', data.daily.length);
    console.log('- Lời khuyên (advisories):', data.advisories.map(a => a.title).join(', '));
  } else {
    console.error('Lỗi API thời tiết:', weatherRes.data);
  }

  // 4. Không có token
  console.log('\n[4] Gọi API thời tiết không có token...');
  const noTokenRes = await api.get(`/weather/area/${area.id}`);
  console.log('Kết quả:', noTokenRes.status, noTokenRes.data.message);

  console.log('\n--- KẾT THÚC ---');
}

runTests();
