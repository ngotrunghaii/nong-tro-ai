import axios from 'axios';
import { vietnamDateKey } from '../utils/weatherTime.js';

const BASE_URL = 'https://api.openweathermap.org/data/2.5';

/**
 * Chuẩn hóa chuỗi tiếng Việt không dấu để tìm kiếm thông minh
 */
export const removeVietnameseTones = (str) => {
  if (!str || typeof str !== 'string') return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
};

/**
 * Từ điển tọa độ các tỉnh thành & vùng nông nghiệp trọng điểm tại Việt Nam
 */
export const VIETNAM_PROVINCE_COORDINATES = {
  // --- Vùng Đông Nam Bộ & Tây Nam Bộ (Trọng điểm cây ăn trái, lúa, mì, cao su) ---
  'tay ninh': { lat: 11.31, lon: 106.08, name: 'Tây Ninh' },
  'tan chau': { lat: 11.60, lon: 106.13, name: 'Huyện Tân Châu (Tây Ninh)' },
  'tan bien': { lat: 11.56, lon: 105.98, name: 'Huyện Tân Biên (Tây Ninh)' },
  'go dau': { lat: 11.13, lon: 106.26, name: 'Huyện Gò Dầu (Tây Ninh)' },
  'trang bang': { lat: 11.03, lon: 106.37, name: 'Thị xã Trảng Bàng (Tây Ninh)' },
  'chau thanh': { lat: 11.29, lon: 105.98, name: 'Huyện Châu Thành (Tây Ninh)' },
  'ben cau': { lat: 11.14, lon: 106.15, name: 'Huyện Bến Cầu (Tây Ninh)' },
  'duong minh chau': { lat: 11.35, lon: 106.28, name: 'Huyện Dương Minh Châu (Tây Ninh)' },
  'hoa thanh': { lat: 11.27, lon: 106.12, name: 'Thị xã Hòa Thành (Tây Ninh)' },

  'dong nai': { lat: 10.96, lon: 106.86, name: 'Đồng Nai' },
  'long khanh': { lat: 10.94, lon: 107.24, name: 'TP. Long Khánh (Đồng Nai)' },
  'cam my': { lat: 10.82, lon: 107.20, name: 'Huyện Cẩm Mỹ (Đồng Nai)' },
  'xuan loc': { lat: 10.93, lon: 107.38, name: 'Huyện Xuân Lộc (Đồng Nai)' },
  'dinh quan': { lat: 11.20, lon: 107.15, name: 'Huyện Định Quán (Đồng Nai)' },

  'binh phuoc': { lat: 11.75, lon: 106.90, name: 'Bình Phước' },
  'dong xoai': { lat: 11.53, lon: 106.88, name: 'TP. Đồng Xoài (Bình Phước)' },
  'bu dang': { lat: 11.77, lon: 107.23, name: 'Huyện Bù Đăng (Bình Phước)' },
  'chon thanh': { lat: 11.45, lon: 106.65, name: 'Thị xã Chơn Thành (Bình Phước)' },
  'binh long': { lat: 11.65, lon: 106.60, name: 'Thị xã Bình Long (Bình Phước)' },

  'binh duong': { lat: 11.18, lon: 106.72, name: 'Bình Dương' },
  'ba ria - vung tau': { lat: 10.54, lon: 107.24, name: 'Bà Rịa - Vũng Tàu' },
  'vung tau': { lat: 10.35, lon: 107.08, name: 'Vũng Tàu' },
  'ho chi minh': { lat: 10.82, lon: 106.63, name: 'TP. Hồ Chí Minh' },
  'cu chi': { lat: 11.00, lon: 106.50, name: 'Huyện Củ Chi (TP.HCM)' },

  // --- Tây Nguyên (Sầu riêng, cà phê, hồ tiêu) ---
  'dak lak': { lat: 12.67, lon: 108.04, name: 'Đắk Lắk' },
  'buon ma thuot': { lat: 12.67, lon: 108.04, name: 'TP. Buôn Ma Thuột (Đắk Lắk)' },
  'krong pac': { lat: 12.70, lon: 108.30, name: 'Huyện Krông Pắc (Đắk Lắk)' },
  'cu mgar': { lat: 12.83, lon: 108.06, name: 'Huyện Cư M\'gar (Đắk Lắk)' },
  'ea kar': { lat: 12.78, lon: 108.56, name: 'Huyện Ea Kar (Đắk Lắk)' },
  'buon don': { lat: 12.90, lon: 107.78, name: 'Huyện Buôn Đôn (Đắk Lắk)' },

  'lam dong': { lat: 11.94, lon: 108.44, name: 'Lâm Đồng' },
  'da lat': { lat: 11.94, lon: 108.44, name: 'TP. Đà Lạt (Lâm Đồng)' },
  'bao loc': { lat: 11.55, lon: 107.81, name: 'TP. Bảo Lộc (Lâm Đồng)' },
  'di linh': { lat: 11.53, lon: 108.07, name: 'Huyện Di Linh (Lâm Đồng)' },
  'duc trong': { lat: 11.74, lon: 108.37, name: 'Huyện Đức Trọng (Lâm Đồng)' },
  'don duong': { lat: 11.78, lon: 108.54, name: 'Huyện Đơn Dương (Lâm Đồng)' },

  'gia lai': { lat: 13.98, lon: 108.00, name: 'Gia Lai' },
  'pleiku': { lat: 13.98, lon: 108.00, name: 'TP. Pleiku (Gia Lai)' },
  'chu se': { lat: 13.65, lon: 108.13, name: 'Huyện Chư Sê (Gia Lai)' },
  'dak doa': { lat: 14.02, lon: 108.18, name: 'Huyện Đắk Đoa (Gia Lai)' },

  'dak nong': { lat: 12.00, lon: 107.69, name: 'Đắk Nông' },
  'gia nghia': { lat: 12.00, lon: 107.69, name: 'TP. Gia Nghĩa (Đắk Nông)' },
  'dak mil': { lat: 12.43, lon: 107.62, name: 'Huyện Đắk Mil (Đắk Nông)' },

  'kon tum': { lat: 14.35, lon: 108.00, name: 'Kon Tum' },

  // --- Đồng Bằng Sông Cửu Long (Lúa gạo, cây ăn quả, thủy sản) ---
  'tien giang': { lat: 10.36, lon: 106.36, name: 'Tiền Giang' },
  'my tho': { lat: 10.36, lon: 106.36, name: 'TP. Mỹ Tho (Tiền Giang)' },
  'cai lay': { lat: 10.40, lon: 106.12, name: 'Thị xã Cai Lậy (Tiền Giang)' },
  'cai be': { lat: 10.34, lon: 105.93, name: 'Huyện Cái Bè (Tiền Giang)' },
  'cho gao': { lat: 10.35, lon: 106.47, name: 'Huyện Chợ Gạo (Tiền Giang)' },

  'ben tre': { lat: 10.24, lon: 106.37, name: 'Bến Tre' },
  'cho lach': { lat: 10.25, lon: 106.13, name: 'Huyện Chợ Lách (Bến Tre)' },
  'chau thanh (ben tre)': { lat: 10.29, lon: 106.33, name: 'Huyện Châu Thành (Bến Tre)' },

  'an giang': { lat: 10.38, lon: 105.42, name: 'An Giang' },
  'long xuyen': { lat: 10.38, lon: 105.42, name: 'TP. Long Xuyên (An Giang)' },
  'chau doc': { lat: 10.70, lon: 105.12, name: 'TP. Châu Đốc (An Giang)' },
  'cho moi': { lat: 10.53, lon: 105.48, name: 'Huyện Chợ Mới (An Giang)' },
  'tri ton': { lat: 10.42, lon: 105.00, name: 'Huyện Tri Tôn (An Giang)' },

  'can tho': { lat: 10.04, lon: 105.78, name: 'Cần Thơ' },
  'long an': { lat: 10.54, lon: 106.41, name: 'Long An' },
  'tan an': { lat: 10.54, lon: 106.41, name: 'TP. Tân An (Long An)' },
  'dong thap': { lat: 10.46, lon: 105.63, name: 'Đồng Tháp' },
  'cao lanh': { lat: 10.46, lon: 105.63, name: 'TP. Cao Lãnh (Đồng Tháp)' },
  'sa dec': { lat: 10.30, lon: 105.76, name: 'TP. Sa Đéc (Đồng Tháp)' },
  'vinh long': { lat: 10.25, lon: 105.97, name: 'Vĩnh Long' },
  'tra vinh': { lat: 9.94, lon: 106.34, name: 'Trà Vinh' },
  'hau giang': { lat: 9.78, lon: 105.47, name: 'Hậu Giang' },
  'vi thanh': { lat: 9.78, lon: 105.47, name: 'TP. Vị Thanh (Hậu Giang)' },
  'soc trang': { lat: 9.60, lon: 105.97, name: 'Sóc Trăng' },
  'bac lieu': { lat: 9.29, lon: 105.72, name: 'Bạc Liêu' },
  'ca mau': { lat: 9.18, lon: 105.15, name: 'Cà Mau' },
  'kien giang': { lat: 10.01, lon: 105.08, name: 'Kiên Giang' },
  'rach gia': { lat: 10.01, lon: 105.08, name: 'TP. Rạch Giá (Kiên Giang)' },
  'phu quoc': { lat: 10.29, lon: 103.96, name: 'TP. Phú Quốc (Kiên Giang)' },

  // --- Miền Trung & Duyên Hải ---
  'binh thuan': { lat: 10.93, lon: 108.10, name: 'Bình Thuận' },
  'phan thiet': { lat: 10.93, lon: 108.10, name: 'TP. Phan Thiết (Bình Thuận)' },
  'ninh thuan': { lat: 11.56, lon: 108.99, name: 'Ninh Thuận' },
  'phan rang': { lat: 11.56, lon: 108.99, name: 'TP. Phan Rang (Ninh Thuận)' },
  'khanh hoa': { lat: 12.24, lon: 109.19, name: 'Khánh Hòa' },
  'nha trang': { lat: 12.24, lon: 109.19, name: 'TP. Nha Trang (Khánh Hòa)' },
  'phu yen': { lat: 13.09, lon: 109.31, name: 'Phú Yên' },
  'tuy hoa': { lat: 13.09, lon: 109.31, name: 'TP. Tuy Hòa (Phú Yên)' },
  'binh dinh': { lat: 13.78, lon: 109.22, name: 'Bình Định' },
  'quy nhon': { lat: 13.78, lon: 109.22, name: 'TP. Quy Nhơn (Bình Định)' },
  'quang ngai': { lat: 15.12, lon: 108.80, name: 'Quảng Ngãi' },
  'quang nam': { lat: 15.57, lon: 108.48, name: 'Quảng Nam' },
  'tam ky': { lat: 15.57, lon: 108.48, name: 'TP. Tam Kỳ (Quảng Nam)' },
  'hoi an': { lat: 15.88, lon: 108.33, name: 'TP. Hội An (Quảng Nam)' },
  'da nang': { lat: 16.05, lon: 108.20, name: 'Đà Nẵng' },
  'thua thien hue': { lat: 16.46, lon: 107.59, name: 'Thừa Thiên Huế' },
  'hue': { lat: 16.46, lon: 107.59, name: 'TP. Huế' },
  'quang tri': { lat: 16.75, lon: 107.19, name: 'Quảng Trị' },
  'dong ha': { lat: 16.81, lon: 107.10, name: 'TP. Đông Hà (Quảng Trị)' },
  'quang binh': { lat: 17.47, lon: 106.60, name: 'Quảng Bình' },
  'dong hoi': { lat: 17.47, lon: 106.60, name: 'TP. Đồng Hới (Quảng Bình)' },
  'ha tinh': { lat: 18.34, lon: 105.90, name: 'Hà Tĩnh' },
  'nghe an': { lat: 18.67, lon: 105.68, name: 'Nghệ An' },
  'vinh': { lat: 18.67, lon: 105.68, name: 'TP. Vinh (Nghệ An)' },
  'thanh hoa': { lat: 19.81, lon: 105.77, name: 'Thanh Hóa' },

  // --- Miền Bắc & Vùng Cao ---
  'ninh binh': { lat: 20.25, lon: 105.97, name: 'Ninh Bình' },
  'nam dinh': { lat: 20.42, lon: 106.17, name: 'Nam Định' },
  'thai binh': { lat: 20.45, lon: 106.34, name: 'Thái Bình' },
  'ha nam': { lat: 20.54, lon: 105.91, name: 'Hà Nam' },
  'hung yen': { lat: 20.65, lon: 106.05, name: 'Hưng Yên' },
  'hai duong': { lat: 20.94, lon: 106.33, name: 'Hải Dương' },
  'hai phong': { lat: 20.84, lon: 106.69, name: 'Hải Phòng' },
  'ha noi': { lat: 21.03, lon: 105.85, name: 'Hà Nội' },
  'bac ninh': { lat: 21.19, lon: 106.07, name: 'Bắc Ninh' },
  'bac giang': { lat: 21.27, lon: 106.20, name: 'Bắc Giang' },
  'vinh phuc': { lat: 21.31, lon: 105.60, name: 'Vĩnh Phúc' },
  'phu tho': { lat: 21.32, lon: 105.21, name: 'Phú Thọ' },
  'viet tri': { lat: 21.32, lon: 105.40, name: 'TP. Việt Trì (Phú Thọ)' },
  'thai nguyen': { lat: 21.59, lon: 105.85, name: 'Thái Nguyên' },
  'tuyen quang': { lat: 21.82, lon: 105.21, name: 'Tuyên Quang' },
  'lang son': { lat: 21.85, lon: 106.76, name: 'Lạng Sơn' },
  'cao bang': { lat: 22.67, lon: 105.97, name: 'Cao Bằng' },
  'bac kan': { lat: 22.15, lon: 105.83, name: 'Bắc Kạn' },
  'ha giang': { lat: 22.82, lon: 104.98, name: 'Hà Giang' },
  'lao cai': { lat: 22.49, lon: 103.97, name: 'Lào Cai' },
  'sa pa': { lat: 22.34, lon: 103.84, name: 'Thị xã Sa Pa (Lào Cai)' },
  'yen bai': { lat: 21.72, lon: 104.91, name: 'Yên Bái' },
  'son la': { lat: 21.33, lon: 103.91, name: 'Sơn La' },
  'moc chau': { lat: 20.84, lon: 104.64, name: 'Huyện Mộc Châu (Sơn La)' },
  'dien bien': { lat: 21.39, lon: 103.02, name: 'Điện Biên' },
  'lai chau': { lat: 22.39, lon: 103.46, name: 'Lai Châu' },
  'hoa binh': { lat: 20.82, lon: 105.34, name: 'Hòa Bình' },
  'quang ninh': { lat: 20.95, lon: 107.07, name: 'Quảng Ninh' },
  'ha long': { lat: 20.95, lon: 107.07, name: 'TP. Hạ Long (Quảng Ninh)' }
};

/**
 * Danh sách 63 tỉnh thành & trung tâm nông nghiệp để gợi ý frontend
 */
export const POPULAR_LOCATIONS_LIST = [
  { id: 'tay ninh', name: 'Tây Ninh', region: 'Đông Nam Bộ' },
  { id: 'dak lak', name: 'Đắk Lắk', region: 'Tây Nguyên' },
  { id: 'lam dong', name: 'Lâm Đồng', region: 'Tây Nguyên' },
  { id: 'dong nai', name: 'Đồng Nai', region: 'Đông Nam Bộ' },
  { id: 'binh phuoc', name: 'Bình Phước', region: 'Đông Nam Bộ' },
  { id: 'gia lai', name: 'Gia Lai', region: 'Tây Nguyên' },
  { id: 'tien giang', name: 'Tiền Giang', region: 'ĐBSCL' },
  { id: 'an giang', name: 'An Giang', region: 'ĐBSCL' },
  { id: 'ben tre', name: 'Bến Tre', region: 'ĐBSCL' },
  { id: 'can tho', name: 'Cần Thơ', region: 'ĐBSCL' },
  { id: 'dong thap', name: 'Đồng Tháp', region: 'ĐBSCL' },
  { id: 'long an', name: 'Long An', region: 'ĐBSCL' },
  { id: 'vinh long', name: 'Vĩnh Long', region: 'ĐBSCL' },
  { id: 'kien giang', name: 'Kiên Giang', region: 'ĐBSCL' },
  { id: 'soc trang', name: 'Sóc Trăng', region: 'ĐBSCL' },
  { id: 'ca mau', name: 'Cà Mau', region: 'ĐBSCL' },
  { id: 'binh thuan', name: 'Bình Thuận', region: 'Nam Trung Bộ' },
  { id: 'khanh hoa', name: 'Khánh Hòa', region: 'Nam Trung Bộ' },
  { id: 'da nang', name: 'Đà Nẵng', region: 'Miền Trung' },
  { id: 'ho chi minh', name: 'TP. Hồ Chí Minh', region: 'Đông Nam Bộ' },
  { id: 'ha noi', name: 'Hà Nội', region: 'Miền Bắc' },
  { id: 'son la', name: 'Sơn La', region: 'Tây Bắc' },
  { id: 'hai phong', name: 'Hải Phòng', region: 'Miền Bắc' }
];

/**
 * Sinh dữ liệu thời tiết mô phỏng thực tế (Mock / Fallback) cho vùng canh tác
 * Giúp hệ thống luôn hiển thị thông suốt ngay cả khi chưa có API key hoặc mạng ngoài gặp sự cố
 */
export const generateMockWeatherData = (lat = 11.31, lon = 106.08, locationName = 'Vùng canh tác') => {
  const now = new Date();
  const currentHour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', hourCycle: 'h23' }).format(now));
  
  // Tính nhiệt độ theo thời điểm trong ngày (nóng nhất lúc 13-15h, mát nhất lúc 4-6h)
  let baseTemp = 30;
  if (currentHour >= 11 && currentHour <= 15) {
    baseTemp = 33;
  } else if (currentHour >= 6 && currentHour <= 10) {
    baseTemp = 29;
  } else if (currentHour >= 16 && currentHour <= 19) {
    baseTemp = 30;
  } else {
    baseTemp = 25;
  }

  // Dao động nhẹ theo vĩ độ để tạo tính phong phú
  const latOffset = Math.sin(lat * 10) * 1.5;
  const temp = Math.round(baseTemp + latOffset);
  const feelsLike = temp + 3;
  const humidity = currentHour >= 18 || currentHour <= 7 ? 82 : 68;
  const windSpeed = 12; // km/h -> ~ 3.3 m/s
  const rainProb = (currentHour >= 14 && currentHour <= 18) ? 65 : 25; // Chiều thường dễ có mưa rào nhiệt đới

  const isRainy = rainProb >= 60;
  const condition = isRainy ? 'Mưa rào rải rác' : (temp >= 32 ? 'Trời nắng nhiều mây' : 'Nắng nhẹ, quang đãng');
  const icon = isRainy ? '10d' : (temp >= 32 ? '02d' : '01d');

  // Tạo forecast 5-7 ngày tới
  const forecastList = [];
  
  for (let i = 0; i < 7; i++) {
    const dateStr = vietnamDateKey(new Date(now.getTime() + i * 86400000));

    // Tạo các mốc 3h trong ngày
    const dayRainProb = i === 0 ? rainProb : (i % 2 === 0 ? 55 : 20);
    const dayMaxTemp = 31 + (i % 3);
    const dayMinTemp = 24 + (i % 2);
    const dayCondition = dayRainProb >= 50 ? 'Mưa rào chiều tối' : 'Nắng ráo';
    const dayIcon = dayRainProb >= 50 ? '10d' : '02d';

    for (let h = 0; h < 24; h += 3) {
      const forecastItemDate = new Date(dateStr + 'T' + String(h).padStart(2, '0') + ':00:00+07:00');

      forecastList.push({
        dt: Math.floor(forecastItemDate.getTime() / 1000),
        dt_txt: forecastItemDate.toISOString().replace('T', ' ').slice(0, 19),
        main: {
          temp: h >= 11 && h <= 15 ? dayMaxTemp : (h <= 6 ? dayMinTemp : dayMaxTemp - 3),
          feels_like: dayMaxTemp + 2,
          temp_min: dayMinTemp,
          temp_max: dayMaxTemp,
          humidity: h <= 7 ? 85 : 65,
          pressure: 1010
        },
        weather: [
          {
            id: dayRainProb >= 50 ? 500 : 800,
            main: dayRainProb >= 50 ? 'Rain' : 'Clear',
            description: dayCondition,
            icon: dayIcon
          }
        ],
        wind: {
          speed: 3.2,
          deg: 180
        },
        pop: dayRainProb / 100
      });
    }
  }

  // Chuẩn bị current mock data theo format tương thích OpenWeather
  const sunriseDate = new Date(vietnamDateKey(now) + 'T05:45:00+07:00');
  const sunsetDate = new Date(vietnamDateKey(now) + 'T18:15:00+07:00');

  return {
    isFallback: true,
    dataSource: 'mock',
    currentSource: 'mock',
    forecastSource: 'mock',
    current: {
      dt: Math.floor(now.getTime() / 1000),
      name: locationName,
      main: {
        temp: temp,
        feels_like: feelsLike,
        temp_min: temp - 2,
        temp_max: temp + 2,
        pressure: 1011,
        humidity: humidity
      },
      wind: {
        speed: (windSpeed / 3.6), // convert km/h to m/s
        deg: 190
      },
      weather: [
        {
          id: isRainy ? 500 : 801,
          main: isRainy ? 'Rain' : 'Clouds',
          description: condition,
          icon: icon
        }
      ],
      sys: {
        sunrise: Math.floor(sunriseDate.getTime() / 1000),
        sunset: Math.floor(sunsetDate.getTime() / 1000)
      }
    },
    forecast: {
      list: forecastList
    }
  };
};

/**
 * Lấy dữ liệu thời tiết (Current & Forecast) từ OpenWeather hoặc Fallback
 * @param {number} lat - Vĩ độ
 * @param {number} lon - Kinh độ
 * @param {string} locationName - Tên vị trí
 * @returns {Promise<Object>} { current, forecast, dataSource, isFallback }
 */
const isFiniteNumber = value => typeof value === 'number' && Number.isFinite(value);
const validWeatherPoint = (point) => point && isFiniteNumber(point.dt) && point.dt > 0
  && Number.isFinite(new Date(point.dt * 1000).getTime())
  && (point.weather === undefined || Array.isArray(point.weather) && point.weather.every(item => item
    && ['description', 'icon', 'main'].every(key => item[key] === undefined || typeof item[key] === 'string')))
  && isFiniteNumber(point.main?.temp) && isFiniteNumber(point.main?.humidity)
  && point.main.humidity >= 0 && point.main.humidity <= 100
  && isFiniteNumber(point.wind?.speed) && point.wind.speed >= 0
  && ['feels_like', 'temp_min', 'temp_max', 'pressure'].every(key => point.main[key] === undefined || isFiniteNumber(point.main[key]))
  && (point.pop === undefined || isFiniteNumber(point.pop) && point.pop >= 0 && point.pop <= 1);

const logProviderFailure = (stage, error) => {
  const codes = new Set(['ECONNABORTED', 'ETIMEDOUT', 'ECONNRESET', 'ENOTFOUND', 'ERR_BAD_RESPONSE', 'ERR_BAD_REQUEST']);
  const code = codes.has(error?.code) ? error.code : 'WEATHER_UNAVAILABLE';
  const status = error?.response?.status;
  console.warn('[WeatherService]', stage, code, Number.isInteger(status) && status >= 100 && status <= 599 ? status : '');
};

export const getWeatherData = async (lat, lon, locationName = 'Vùng canh tác') => {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey || !apiKey.trim() || apiKey === 'your_openweather_api_key') {
    return generateMockWeatherData(lat, lon, locationName);
  }
  const options = { params: { lat, lon, appid: apiKey, units: 'metric', lang: 'vi' }, timeout: 8000 };
  try {
    const currentRes = await axios.get(BASE_URL + '/weather', options);
    if (!validWeatherPoint(currentRes.data)) throw new Error('INVALID_WEATHER_DATA');
    try {
      const forecastRes = await axios.get(BASE_URL + '/forecast', options);
      if (!Array.isArray(forecastRes.data?.list) || !forecastRes.data.list.length
        || !forecastRes.data.list.every(validWeatherPoint)) throw new Error('INVALID_FORECAST_DATA');
      return {
        isFallback: false, dataSource: 'live', currentSource: 'live', forecastSource: 'live',
        current: currentRes.data, forecast: forecastRes.data,
      };
    } catch (error) {
      logProviderFailure('forecast', error);
      return {
        isFallback: true, dataSource: 'mixed', currentSource: 'live', forecastSource: 'mock',
        current: currentRes.data, forecast: generateMockWeatherData(lat, lon, locationName).forecast,
      };
    }
  } catch (error) {
    logProviderFailure('current', error);
    return generateMockWeatherData(lat, lon, locationName);
  }
};

/**
 * Phân giải địa chỉ chuỗi (Tỉnh/Thành, Quận/Huyện, Xã/Phường) sang tọa độ { lat, lon, name }
 * @param {string} locationString - Tên địa điểm người dùng tìm kiếm
 * @returns {Promise<Object|null>} { lat, lon, name } hoặc null nếu không tìm thấy
 */
export const geocodeLocation = async (locationString) => {
  if (!locationString || typeof locationString !== 'string' || locationString.trim() === '') {
    return null;
  }

  const raw = locationString.trim();
  const normalized = removeVietnameseTones(raw);

  // 1. Tra cứu chính xác hoặc gần đúng trong từ điển các tỉnh thành/huyện thị Việt Nam
  // Ưu tiên so khớp chính xác
  if (VIETNAM_PROVINCE_COORDINATES[normalized]) {
    return VIETNAM_PROVINCE_COORDINATES[normalized];
  }

  // So khớp tìm kiếm chuỗi con (VD: "huyện tân châu" chứa "tan chau")
  for (const [key, val] of Object.entries(VIETNAM_PROVINCE_COORDINATES)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return {
        lat: val.lat,
        lon: val.lon,
        name: val.name
      };
    }
  }

  // 2. Nếu có cấu hình OpenWeather API Key, thử gọi OpenWeather Geocoding API
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (apiKey && apiKey.trim() !== '' && apiKey !== 'your_openweather_api_key') {
    try {
      const res = await axios.get('https://api.openweathermap.org/geo/1.0/direct', {
        params: {
          q: `${raw},VN`,
          limit: 1,
          appid: apiKey
        },
        timeout: 6000
      });

      if (res.data && res.data.length > 0) {
        return {
          lat: res.data[0].lat,
          lon: res.data[0].lon,
          name: res.data[0].name || raw
        };
      }
    } catch (error) {
      logProviderFailure('geocode', error);
    }
  }

  // Không tìm thấy địa danh
  return null;
};

/**
 * Tìm kiếm danh sách địa danh gợi ý thông qua OpenStreetMap Nominatim API
 * @param {string} query - Tên địa điểm người dùng tìm kiếm
 * @returns {Promise<Array>} Danh sách kết quả gợi ý
 */
export const searchLocations = async (query) => {
  if (!query || typeof query !== 'string' || query.trim() === '') {
    return [];
  }
  
  // Chuẩn hóa input: xóa khoảng trắng thừa
  const cleanQuery = query.trim().replace(/\s+/g, ' ');

  try {
    // 1. Thử gọi API Nominatim với từ khóa chính xác trước
    let results = await fetchNominatim(cleanQuery);
    
    // 2. Nếu không có kết quả, thử nối thêm ", Việt Nam" để tăng khả năng tìm thấy
    if (results.length === 0 && !cleanQuery.toLowerCase().includes('việt nam') && !cleanQuery.toLowerCase().includes('viet nam')) {
       results = await fetchNominatim(`${cleanQuery}, Việt Nam`);
    }

    // 3. Nếu vẫn không có, thử tìm không dấu
    if (results.length === 0) {
       const unaccented = removeVietnameseTones(cleanQuery);
       if (unaccented !== cleanQuery) {
         results = await fetchNominatim(`${unaccented}, Việt Nam`);
       }
    }

    return results;
  } catch (error) {
    logProviderFailure('search', error);
    throw new Error('WEATHER_SEARCH_UNAVAILABLE');
  }
};

const fetchNominatim = async (searchQuery) => {
  try {
    const res = await axios.get('https://nominatim.openstreetmap.org/search', {
      params: {
        q: searchQuery,
        countrycodes: 'vn', // Chỉ giới hạn ở Việt Nam
        format: 'json',
        addressdetails: 1,
        limit: 8
      },
      headers: {
        'User-Agent': 'NongTroAI/1.0 (GraduationThesis)' // Yêu cầu bắt buộc của Nominatim
      },
      timeout: 8000
    });

    if (!res.data || !Array.isArray(res.data)) return [];

    // Map kết quả và lọc các kết quả trùng tọa độ
    const uniqueMap = new Map();
    
    res.data.forEach(item => {
      if (!item || typeof item !== 'object') return;
      const lat = Number(item.lat), lon = Number(item.lon);
      if (typeof item.lat !== 'string' || !item.lat.trim() || typeof item.lon !== 'string' || !item.lon.trim()
        || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
      // Phân tích addressdetails để trả về displayName đẹp
      const address = item.address || {};
      const components = [];
      
      const district = address.county || address.district || address.town || address.city_district || '';
      const province = address.state || address.province || address.city || '';
      
      // Nếu địa danh trùng với quận huyện hoặc tỉnh thì không thêm item.name vào nữa để tránh lặp
      if (item.name && item.name !== district && item.name !== province) {
        components.push(item.name);
      }
      
      if (district) components.push(district);
      if (province) components.push(province);
      
      let displayName = components.join(', ');
      
      // Nếu rỗng hoặc quá ngắn, fallback về display_name
      if (!displayName || components.length === 0) {
         displayName = (typeof item.display_name === 'string' ? item.display_name : '').replace(', Việt Nam', '').replace(', Vietnam', '');
      }


      
      // Key để chống trùng kết quả lặp
      const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
      
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, {
          displayName: displayName,
          province: province,
          district: district,
          lat: lat,
          lon: lon,
          countryCode: address.country_code || 'vn'
        });
      }
    });
    
    return Array.from(uniqueMap.values());
  } catch (error) {
    throw error;
  }
};
