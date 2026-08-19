import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

// Load biến môi trường từ file .env ở gốc backend
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

import User from '../models/User.js';
import CultivationArea from '../models/CultivationArea.js';
import Expense from '../models/Expense.js';
import Harvest from '../models/Harvest.js';
import FarmingLog from '../models/FarmingLog.js';
import AiDiagnosis from '../models/AiDiagnosis.js';

// Random Helper
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randomDate = (start, end) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

const seedDemoData = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error('MONGODB_URI không được tìm thấy trong file .env');
    }

    console.log('Đang kết nối tới MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Kết nối MongoDB thành công.');

    // 1. Tạo/Tìm User Demo
    const email = 'demo@nontroai.com';
    let demoUser = await User.findOne({ email });
    
    if (!demoUser) {
      demoUser = new User({
        fullName: 'Nguyễn Văn A',
        email,
        password: '12345678',
        role: 'farmer',
        phone: '0901234567'
      });
      await demoUser.save();
      console.log('✅ Đã tạo mới tài khoản demo.');
    } else {
      demoUser.fullName = 'Nguyễn Văn A';
      demoUser.role = 'farmer';
      demoUser.password = '12345678';
      await demoUser.save();
      console.log('✅ Đã tìm thấy tài khoản demo, cập nhật thông tin và reset mật khẩu về 12345678.');
    }

    const userId = demoUser._id;

    // 2. Xóa dữ liệu cũ của riêng User demo
    console.log('Đang dọn dẹp dữ liệu cũ của user demo...');
    await CultivationArea.deleteMany({ user: userId });
    await Expense.deleteMany({ user: userId });
    await Harvest.deleteMany({ user: userId });
    await FarmingLog.deleteMany({ user: userId });
    try {
      if (AiDiagnosis) await AiDiagnosis.deleteMany({ user: userId });
    } catch(e) {
      console.log('Bỏ qua dọn dẹp AiDiagnosis vì model lỗi hoặc không tồn tại.');
    }
    console.log('✅ Đã dọn dẹp xong.');

    // 3. Tạo Khu canh tác
    const areasData = [
      {
        user: userId,
        name: 'Vườn mì Tây Ninh',
        cropType: 'cassava',
        areaSize: 10000,
        areaUnit: 'm2',
        location: 'Tây Ninh',
        currentStage: 'growing',
        coordinates: { lat: 11.179665, lng: 106.204646 }
      },
      {
        user: userId,
        name: 'Ruộng lúa Long An',
        cropType: 'rice',
        areaSize: 15000,
        areaUnit: 'm2',
        location: 'Long An',
        currentStage: 'growing',
        coordinates: { lat: 10.695572, lng: 106.243120 }
      },
      {
        user: userId,
        name: 'Rẫy bắp Bình Phước',
        cropType: 'corn',
        areaSize: 8000,
        areaUnit: 'm2',
        location: 'Bình Phước',
        currentStage: 'growing',
        coordinates: { lat: 11.751189, lng: 106.723463 }
      }
    ];

    const areas = await CultivationArea.insertMany(areasData);
    console.log(`✅ Đã tạo ${areas.length} khu canh tác.`);

    // 4. Tạo Chi phí (Expense)
    // 6 tháng gần đây
    const today = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(today.getMonth() - 6);

    const expenseCategories = ['seed', 'fertilizer', 'pesticide', 'labor', 'irrigation', 'other'];
    const expenseRecords = [];

    // Tính toán tạo chi phí sao cho tổng nằm trong khoảng yêu cầu
    const bounds = {
      'cassava': { min: 9000000, max: 12000000 },
      'rice': { min: 12000000, max: 16000000 },
      'corn': { min: 6000000, max: 9000000 }
    };

    for (const area of areas) {
      const targetTotal = randomInt(bounds[area.cropType].min, bounds[area.cropType].max);
      let currentTotal = 0;
      
      // Tạo khoảng 10 khoản chi phí
      for (let i = 0; i < 10; i++) {
        const isLast = i === 9;
        const amount = isLast ? (targetTotal - currentTotal) : randomInt(targetTotal * 0.05, targetTotal * 0.15);
        if (amount <= 0) continue;

        currentTotal += amount;
        
        expenseRecords.push({
          user: userId,
          cultivationArea: area._id,
          title: `Chi phí ${randomItem(['đầu vụ', 'chăm sóc', 'phát sinh', 'định kỳ'])} - ${randomItem(expenseCategories)}`,
          category: randomItem(expenseCategories),
          amount: amount,
          currency: 'VND',
          expenseDate: randomDate(sixMonthsAgo, today),
          paymentStatus: 'paid'
        });
      }
    }

    await Expense.insertMany(expenseRecords);
    console.log(`✅ Đã tạo ${expenseRecords.length} khoản chi phí.`);

    // 5. Tạo Thu hoạch (Harvest)
    const harvestBounds = {
      'cassava': { qtyMin: 11500, qtyMax: 12500, revMin: 30000000, revMax: 36000000 },
      'rice': { qtyMin: 8000, qtyMax: 9000, revMin: 55000000, revMax: 65000000 },
      'corn': { qtyMin: 4800, qtyMax: 5200, revMin: 18000000, revMax: 24000000 }
    };

    const harvestRecords = [];
    for (const area of areas) {
      const hb = harvestBounds[area.cropType];
      const qty = randomInt(hb.qtyMin, hb.qtyMax);
      const rev = randomInt(hb.revMin, hb.revMax);
      const unitPrice = Math.floor(rev / qty);

      // Thu hoạch chia làm 2-3 đợt
      harvestRecords.push({
        user: userId,
        cultivationArea: area._id,
        title: `Thu hoạch đợt 1 ${area.name}`,
        harvestDate: randomDate(new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000), today),
        quantity: Math.floor(qty * 0.6),
        unit: 'kg',
        unitPrice: unitPrice,
        totalRevenue: Math.floor(qty * 0.6) * unitPrice,
        buyer: randomItem(['Thương lái anh Tuấn', 'Công ty Nông sản X', 'Chợ đầu mối'])
      });

      harvestRecords.push({
        user: userId,
        cultivationArea: area._id,
        title: `Thu hoạch đợt 2 ${area.name}`,
        harvestDate: randomDate(new Date(today.getTime() - 10 * 24 * 60 * 60 * 1000), today),
        quantity: Math.floor(qty * 0.4),
        unit: 'kg',
        unitPrice: unitPrice + 500, // Giá có thể chênh lệch chút
        totalRevenue: Math.floor(qty * 0.4) * (unitPrice + 500),
        buyer: randomItem(['Thương lái chị Hoa', 'Đại lý thu mua địa phương'])
      });
    }

    await Harvest.insertMany(harvestRecords);
    console.log(`✅ Đã tạo ${harvestRecords.length} đợt thu hoạch.`);

    // 6. Tạo Nhật ký canh tác (FarmingLog)
    const logActivities = ['watering', 'fertilizer', 'weeding', 'pesticide', 'pest_check'];
    const logNotes = {
      'watering': ['Tưới béc tự động 2 tiếng', 'Tưới đẫm do trời nắng gắt', 'Mở nước vào ruộng', 'Tưới nhỏ giọt bổ sung'],
      'fertilizer': ['Bón NPK 20-20-15', 'Rải phân hữu cơ vi sinh', 'Phun phân bón lá', 'Bón thúc đợt 2'],
      'weeding': ['Làm cỏ tay dọc bờ', 'Phun thuốc trừ cỏ chọn lọc', 'Cắt cỏ bằng máy', 'Nhổ cỏ dại xen kẽ'],
      'pesticide': ['Phun xịt rầy nâu', 'Xịt thuốc phòng nấm lá', 'Phun trừ nhện đỏ', 'Đặt bẫy sinh học'],
      'pest_check': ['Cây phát triển tốt', 'Phát hiện vài lá vàng úa', 'Giai đoạn trổ bông đều', 'Trời mưa nhiều, cần theo dõi nấm']
    };

    const logRecords = [];
    for (const area of areas) {
      for (let i = 0; i < 6; i++) {
        const act = randomItem(logActivities);
        logRecords.push({
          user: userId,
          cultivationArea: area._id,
          activityType: act,
          activityDate: randomDate(sixMonthsAgo, today),
          content: randomItem(logNotes[act])
        });
      }
    }

    await FarmingLog.insertMany(logRecords);
    console.log(`✅ Đã tạo ${logRecords.length} nhật ký canh tác.`);

    // 7. Tạo Chẩn đoán AI (AiDiagnosis)
    try {
        const aiRecords = [
          {
            user: userId,
            cultivationArea: areas[1]._id, // Lúa
            cropType: 'rice',
            symptomDescription: 'Lúa bị đốm nâu trên lá, lan nhanh sau mưa.',
            result: {
              status: 'Cần xử lý',
              severity: 'high',
              mainDiagnosis: 'Bệnh đạo ôn (Rice Blast)',
              possibleCause: 'Nấm Pyricularia oryzae phát triển trong điều kiện ẩm độ cao, bón thừa đạm.',
              confidence: 0.85,
              diseaseCandidates: [
                { name: 'Bệnh đốm nâu', confidence: 0.1, reason: 'Có vết đốm' }
              ],
              recommendations: [
                'Ngưng bón phân đạm ngay lập tức.',
                'Phun thuốc đặc trị đạo ôn có hoạt chất Tricyclazole.',
                'Giữ mực nước ruộng ổn định.'
              ],
              disclaimer: 'Kết quả chẩn đoán mang tính chất tham khảo.'
            },
            source: 'ai-vision',
            createdAt: randomDate(sixMonthsAgo, today)
          },
          {
            user: userId,
            cultivationArea: areas[2]._id, // Bắp
            cropType: 'corn',
            symptomDescription: 'Bắp bị sâu ăn lá non.',
            result: {
              status: 'Cần xử lý',
              severity: 'medium',
              mainDiagnosis: 'Sâu keo mùa thu (Fall Armyworm)',
              possibleCause: 'Sâu non cắn phá nõn và lá bắp.',
              confidence: 0.92,
              diseaseCandidates: [
                { name: 'Sâu đục thân', confidence: 0.05, reason: 'Tấn công thân' }
              ],
              recommendations: [
                'Phun thuốc sinh học chứa vi khuẩn Bt (Bacillus thuringiensis).',
                'Rải bả độc vào loa kèn bắp.',
                'Theo dõi mật độ sâu non.'
              ],
              disclaimer: 'Kết quả chẩn đoán mang tính chất tham khảo.'
            },
            source: 'ai-vision',
            createdAt: randomDate(sixMonthsAgo, today)
          }
        ];
        
        await AiDiagnosis.insertMany(aiRecords);
        console.log(`✅ Đã tạo ${aiRecords.length} chẩn đoán AI demo.`);
      }
    } catch (err) {
      console.log('⚠️ Bỏ qua tạo AiDiagnosis do lỗi schema hoặc model không tồn tại:', err.message);
    }

    console.log('🎉 Hoàn tất seed dữ liệu demo thành công!');

  } catch (error) {
    console.error('❌ Lỗi khi seed dữ liệu:', error);
  } finally {
    console.log('Đang đóng kết nối MongoDB...');
    await mongoose.disconnect();
    console.log('✅ Đã đóng kết nối MongoDB.');
    process.exit(0);
  }
};

seedDemoData();
