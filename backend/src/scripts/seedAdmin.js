import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../../.env') });

const seedAdmin = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error('MONGODB_URI không được tìm thấy trong file .env');
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      throw new Error('Cần cấu hình ADMIN_EMAIL và ADMIN_PASSWORD trong file .env');
    }

    console.log('Đang kết nối tới MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Kết nối MongoDB thành công.');

    let admin = await User.findOne({ email: adminEmail });

    if (!admin) {
      admin = new User({
        fullName: 'System Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        isActive: true,
      });
      await admin.save();
      console.log(`✅ Đã tạo mới tài khoản admin: ${adminEmail}`);
    } else {
      admin.role = 'admin';
      admin.password = adminPassword; // pre-save hook will hash it
      admin.isActive = true;
      await admin.save();
      console.log(`✅ Đã cập nhật tài khoản admin: ${adminEmail}`);
    }

  } catch (error) {
    console.error('❌ Lỗi khi seed admin:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('✅ Đã đóng kết nối MongoDB.');
    process.exit(0);
  }
};

seedAdmin();
