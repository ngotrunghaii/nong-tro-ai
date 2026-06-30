import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Import Models
import User from '../models/User.js';
import CultivationArea from '../models/CultivationArea.js';
import Expense from '../models/Expense.js';
import Harvest from '../models/Harvest.js';
import FarmingLog from '../models/FarmingLog.js';
import AiDiagnosis from '../models/AiDiagnosis.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env
dotenv.config({ path: path.join(__dirname, '../../.env') });

const DEMO_EMAIL = 'demo@nontroai.com';
const DEMO_PASSWORD = '12345678';
const DEMO_FULLNAME = 'Nguyễn Văn A';

const seedDemoData = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is not defined in .env');
    }

    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB successfully.');

    // 1. Find or create demo user
    let user = await User.findOne({ email: DEMO_EMAIL });
    if (!user) {
      console.log(`Demo user not found. Creating ${DEMO_EMAIL}...`);
      user = new User({
        fullName: DEMO_FULLNAME,
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        role: 'farmer',
      });
      await user.save();
      console.log('Created demo user.');
    } else {
      console.log(`Found existing demo user: ${DEMO_EMAIL}`);
    }

    const userId = user._id;

    // 2. Delete existing data for demo user
    console.log('Cleaning up existing demo data...');
    await CultivationArea.deleteMany({ user: userId });
    await Expense.deleteMany({ user: userId });
    await Harvest.deleteMany({ user: userId });
    await FarmingLog.deleteMany({ user: userId });
    await AiDiagnosis.deleteMany({ user: userId });
    console.log('Cleaned up existing demo data.');

    // 3. Create Cultivation Areas
    console.log('Creating Cultivation Areas...');
    const areasData = [
      {
        user: userId,
        name: 'Vườn mì Tây Ninh',
        cropType: 'cassava',
        areaSize: 10000,
        areaUnit: 'm2',
        location: 'Tây Ninh',
        latitude: 11.179665,
        longitude: 106.204646,
        currentStage: 'growing',
        startDate: new Date(new Date().setMonth(new Date().getMonth() - 5)),
      },
      {
        user: userId,
        name: 'Ruộng lúa Long An',
        cropType: 'rice',
        areaSize: 15000,
        areaUnit: 'm2',
        location: 'Long An',
        latitude: 10.695572,
        longitude: 106.243120,
        currentStage: 'harvesting',
        startDate: new Date(new Date().setMonth(new Date().getMonth() - 3)),
      },
      {
        user: userId,
        name: 'Rẫy bắp Bình Phước',
        cropType: 'corn',
        areaSize: 8000,
        areaUnit: 'm2',
        location: 'Bình Phước',
        latitude: 11.751189,
        longitude: 106.723463,
        currentStage: 'planning',
        startDate: new Date(new Date().setDate(new Date().getDate() - 10)),
      },
    ];

    const areas = await CultivationArea.insertMany(areasData);
    console.log(`Created ${areas.length} cultivation areas.`);

    const areaM = areas.find(a => a.name === 'Vườn mì Tây Ninh');
    const areaL = areas.find(a => a.name === 'Ruộng lúa Long An');
    const areaB = areas.find(a => a.name === 'Rẫy bắp Bình Phước');

    // Helper for random date within last N months
    const getRandomDate = (monthsAgo) => {
      const now = new Date();
      const past = new Date();
      past.setMonth(now.getMonth() - monthsAgo);
      return new Date(past.getTime() + Math.random() * (now.getTime() - past.getTime()));
    };

    // 4. Create Expenses
    console.log('Creating Expenses...');
    const expensesData = [
      // Vườn mì (Cassava) - Total ~ 8-12m
      { user: userId, cultivationArea: areaM._id, title: 'Mua giống mì', category: 'seed', amount: 2000000, expenseDate: getRandomDate(5) },
      { user: userId, cultivationArea: areaM._id, title: 'Phân bón lót', category: 'fertilizer', amount: 3500000, expenseDate: getRandomDate(4) },
      { user: userId, cultivationArea: areaM._id, title: 'Thuê người làm cỏ', category: 'labor', amount: 1500000, expenseDate: getRandomDate(3) },
      { user: userId, cultivationArea: areaM._id, title: 'Thuốc trừ rệp sáp', category: 'pesticide', amount: 800000, expenseDate: getRandomDate(2) },
      { user: userId, cultivationArea: areaM._id, title: 'Tưới tiêu', category: 'irrigation', amount: 1200000, expenseDate: getRandomDate(1) },

      // Ruộng lúa (Rice) - Total ~ 10-15m
      { user: userId, cultivationArea: areaL._id, title: 'Lúa giống đài thơm', category: 'seed', amount: 3000000, expenseDate: getRandomDate(3) },
      { user: userId, cultivationArea: areaL._id, title: 'Cày bừa, làm đất', category: 'labor', amount: 2500000, expenseDate: getRandomDate(3) },
      { user: userId, cultivationArea: areaL._id, title: 'Phân NPK đợt 1', category: 'fertilizer', amount: 4000000, expenseDate: getRandomDate(2) },
      { user: userId, cultivationArea: areaL._id, title: 'Xịt đạo ôn', category: 'pesticide', amount: 1500000, expenseDate: getRandomDate(1) },
      { user: userId, cultivationArea: areaL._id, title: 'Bơm nước', category: 'irrigation', amount: 1000000, expenseDate: getRandomDate(1) },

      // Rẫy bắp (Corn) - Total ~ 5-8m
      { user: userId, cultivationArea: areaB._id, title: 'Hạt giống bắp lai', category: 'seed', amount: 1200000, expenseDate: getRandomDate(0.5) },
      { user: userId, cultivationArea: areaB._id, title: 'Phân chuồng, ure', category: 'fertilizer', amount: 2000000, expenseDate: getRandomDate(0.5) },
      { user: userId, cultivationArea: areaB._id, title: 'Phun thuốc sâu xám', category: 'pesticide', amount: 500000, expenseDate: getRandomDate(0.2) },
      { user: userId, cultivationArea: areaB._id, title: 'Làm cỏ', category: 'labor', amount: 1000000, expenseDate: getRandomDate(0.1) },
    ];
    await Expense.insertMany(expensesData);
    console.log(`Created ${expensesData.length} expenses.`);

    // 5. Create Harvests
    console.log('Creating Harvests...');
    // Harvest schema uses quantity & unitPrice to calculate totalRevenue automatically
    const harvestsData = [
      {
        user: userId,
        cultivationArea: areaM._id,
        title: 'Thu hoạch mì đợt 1',
        harvestDate: getRandomDate(1),
        quantity: 12000,
        unitPrice: 2800, // 12000 * 2800 = 33,600,000
        totalRevenue: 33600000,
        buyer: 'Thương lái Tây Ninh',
      },
      {
        user: userId,
        cultivationArea: areaL._id,
        title: 'Thu hoạch lúa Đông Xuân',
        harvestDate: new Date(),
        quantity: 8500,
        unitPrice: 7000, // 8500 * 7000 = 59,500,000
        totalRevenue: 59500000,
        buyer: 'Cò lúa Long An',
      },
      {
        user: userId,
        cultivationArea: areaB._id,
        title: 'Bán bắp trái sớm',
        harvestDate: getRandomDate(0.1),
        quantity: 5000,
        unitPrice: 4200, // 5000 * 4200 = 21,000,000
        totalRevenue: 21000000,
        buyer: 'Lái buôn chợ đầu mối',
      },
    ];
    await Harvest.insertMany(harvestsData);
    console.log(`Created ${harvestsData.length} harvests.`);

    // 6. Create Farming Logs
    console.log('Creating Farming Logs...');
    const farmingLogsData = [
      // Vườn mì
      { user: userId, cultivationArea: areaM._id, activityType: 'fertilizer', activityDate: getRandomDate(4), content: 'Bón phân NPK đợt đầu cho mì, thời tiết khô ráo.', performer: DEMO_FULLNAME },
      { user: userId, cultivationArea: areaM._id, activityType: 'weeding', activityDate: getRandomDate(3), content: 'Thuê 2 nhân công làm cỏ quanh gốc mì.', performer: DEMO_FULLNAME },
      { user: userId, cultivationArea: areaM._id, activityType: 'pesticide', activityDate: getRandomDate(2), content: 'Phun thuốc trị rệp sáp bột hồng.', performer: DEMO_FULLNAME },
      { user: userId, cultivationArea: areaM._id, activityType: 'harvest', activityDate: getRandomDate(1), content: 'Bắt đầu nhổ mì đợt 1 bán cho nhà máy.', performer: DEMO_FULLNAME },
      
      // Ruộng lúa
      { user: userId, cultivationArea: areaL._id, activityType: 'note', activityDate: getRandomDate(3), content: 'Xuống giống lúa đài thơm 8.', performer: DEMO_FULLNAME },
      { user: userId, cultivationArea: areaL._id, activityType: 'fertilizer', activityDate: getRandomDate(2), content: 'Rải phân urê đón đòng.', performer: DEMO_FULLNAME },
      { user: userId, cultivationArea: areaL._id, activityType: 'pest_check', activityDate: getRandomDate(1.5), content: 'Kiểm tra thấy có dấu hiệu bệnh đạo ôn lá rải rác.', performer: DEMO_FULLNAME },
      { user: userId, cultivationArea: areaL._id, activityType: 'pesticide', activityDate: getRandomDate(1), content: 'Xịt thuốc phòng trừ bệnh đạo ôn.', performer: DEMO_FULLNAME },
      { user: userId, cultivationArea: areaL._id, activityType: 'harvest', activityDate: new Date(), content: 'Cắt lúa xong, chuẩn bị cân cho thương lái.', performer: DEMO_FULLNAME },

      // Rẫy bắp
      { user: userId, cultivationArea: areaB._id, activityType: 'note', activityDate: getRandomDate(0.5), content: 'Gieo hạt giống bắp lai.', performer: DEMO_FULLNAME },
      { user: userId, cultivationArea: areaB._id, activityType: 'watering', activityDate: getRandomDate(0.4), content: 'Tưới nước đều cho bắp nảy mầm.', performer: DEMO_FULLNAME },
      { user: userId, cultivationArea: areaB._id, activityType: 'fertilizer', activityDate: getRandomDate(0.3), content: 'Bón lót phân chuồng.', performer: DEMO_FULLNAME },
      { user: userId, cultivationArea: areaB._id, activityType: 'pest_check', activityDate: getRandomDate(0.1), content: 'Phát hiện sâu xám cắt ngang thân cây non.', performer: DEMO_FULLNAME },
    ];
    await FarmingLog.insertMany(farmingLogsData);
    console.log(`Created ${farmingLogsData.length} farming logs.`);

    // 7. Create AI Diagnosis
    console.log('Creating AI Diagnoses...');
    const aiDiagnosisData = [
      {
        user: userId,
        cultivationArea: areaM._id,
        cropType: 'Mì / Sắn',
        symptomDescription: 'Lá bị xoăn và có lớp phấn trắng ở mặt dưới.',
        source: 'ai-vision',
        result: {
          status: 'success',
          severity: 'medium',
          mainDiagnosis: 'Bệnh rệp sáp bột hồng',
          possibleCause: 'Do thời tiết nắng nóng kéo dài, rệp sáp phát triển mạnh chích hút nhựa cây.',
          confidence: 88,
          diseaseCandidates: [
            { name: 'Rệp sáp bột hồng', confidence: 88, reason: 'Có lớp phấn trắng và lá xoăn đặc trưng.' },
            { name: 'Bệnh khảm lá', confidence: 15, reason: 'Lá cũng có thể bị xoăn nhưng không có phấn trắng.' }
          ],
          observations: ['Mặt dưới lá có mảng trắng', 'Lá non bị xoăn', 'Cây có dấu hiệu còi cọc'],
          recommendations: ['Phun thuốc trị rệp chuyên dụng', 'Cắt bỏ và tiêu hủy lá bệnh nặng', 'Tưới nước đầy đủ để cây phục hồi'],
          preventionTips: ['Thường xuyên dọn cỏ dại quanh vườn', 'Không trồng dày để vườn thông thoáng'],
          disclaimer: 'Đây là kết quả chẩn đoán tự động từ AI. Vui lòng tham khảo ý kiến chuyên gia để có biện pháp chính xác nhất.'
        },
      },
      {
        user: userId,
        cultivationArea: areaL._id,
        cropType: 'Lúa',
        symptomDescription: 'Lá lúa có vết cháy hình mắt én.',
        source: 'ai-vision',
        result: {
          status: 'success',
          severity: 'high',
          mainDiagnosis: 'Bệnh đạo ôn (cháy lá)',
          possibleCause: 'Do nấm Pyricularia oryzae gây ra trong điều kiện sương mù, độ ẩm cao.',
          confidence: 92,
          diseaseCandidates: [
            { name: 'Đạo ôn', confidence: 92, reason: 'Vết bệnh hình mắt én rất đặc trưng của đạo ôn.' },
            { name: 'Khô vằn', confidence: 10, reason: 'Vết bệnh ở bẹ lá chứ không phải ở chóp lá.' }
          ],
          observations: ['Vết thâm trên lá có tâm xám', 'Viền vết bệnh màu nâu đỏ', 'Hình dạng giống mắt chim én'],
          recommendations: ['Ngừng bón phân đạm (Urê)', 'Phun thuốc trị đạo ôn ngay lập tức', 'Giữ mực nước ruộng ổn định'],
          preventionTips: ['Sử dụng giống lúa kháng đạo ôn', 'Không bón thừa phân đạm'],
          disclaimer: 'Đây là kết quả chẩn đoán tự động từ AI. Vui lòng tham khảo ý kiến chuyên gia để có biện pháp chính xác nhất.'
        }
      }
    ];
    await AiDiagnosis.insertMany(aiDiagnosisData);
    console.log(`Created ${aiDiagnosisData.length} AI diagnoses.`);

    console.log('---');
    console.log('✅ SEED DEMO DATA SUCCESSFUL!');
    console.log('---');
  } catch (error) {
    console.error('❌ Error seeding demo data:');
    console.error(error);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log('Disconnected from MongoDB.');
    }
    process.exit(0);
  }
};

seedDemoData();
