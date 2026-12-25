# DATABASE - Nông Trợ AI

## 1. Tổng quan cơ sở dữ liệu

### 1.1 Tên hệ thống

**Nông Trợ AI**

### 1.2 Tên đề tài

**Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng**

### 1.3 Database sử dụng

Hệ thống sử dụng:

```txt
MongoDB
```

ODM sử dụng:

```txt
Mongoose
```

### 1.4 Mục tiêu thiết kế database

Database được thiết kế nhằm lưu trữ và quản lý dữ liệu cho hộ nông dân đa cây trồng, bao gồm:

* Tài khoản người dùng.
* Khu canh tác.
* Mùa vụ.
* Nhật ký canh tác.
* Chi phí mùa vụ.
* Cảnh báo nông vụ theo thời tiết.
* Lịch sử chẩn đoán sâu bệnh bằng AI.
* Thu hoạch.
* Báo cáo cuối vụ.
* Dữ liệu quản trị cơ bản.

Thiết kế database cần đảm bảo:

* Dễ hiểu, phù hợp đồ án tốt nghiệp.
* Dễ mở rộng thêm module trong tương lai.
* Dữ liệu người dùng được tách biệt theo tài khoản.
* Hỗ trợ tính toán chi phí, doanh thu và lời/lỗ cuối vụ.
* Hỗ trợ dashboard thống kê.
* Hỗ trợ kiểm tra quyền sở hữu dữ liệu.

---

## 2. Danh sách collection chính

Các collection chính của hệ thống:

```txt
users
cultivation_areas
crop_seasons
farming_diaries
farming_costs
weather_alerts
diagnoses
harvests
season_reports
reference_items
```

Ý nghĩa tổng quan:

| Collection          | Mục đích                                                       |
| ------------------- | -------------------------------------------------------------- |
| `users`             | Lưu tài khoản người dùng và vai trò                            |
| `cultivation_areas` | Lưu thông tin khu canh tác như ruộng, rẫy, vườn                |
| `crop_seasons`      | Lưu từng mùa vụ của khu canh tác                               |
| `farming_diaries`   | Lưu nhật ký hoạt động canh tác                                 |
| `farming_costs`     | Lưu chi phí phát sinh trong mùa vụ                             |
| `weather_alerts`    | Lưu cảnh báo nông vụ theo thời tiết                            |
| `diagnoses`         | Lưu lịch sử AI hỗ trợ chẩn đoán sâu bệnh                       |
| `harvests`          | Lưu thông tin thu hoạch                                        |
| `season_reports`    | Lưu kết quả tổng kết cuối vụ                                   |
| `reference_items`   | Lưu danh mục cơ bản như loại cây, loại hoạt động, loại chi phí |

---

## 3. Quan hệ dữ liệu tổng thể

Mô hình quan hệ dữ liệu chính:

```txt
User
 └── CultivationArea
      └── CropSeason
           ├── FarmingDiary
           ├── FarmingCost
           ├── WeatherAlert
           ├── Diagnosis
           ├── Harvest
           └── SeasonReport
```

Ý nghĩa:

* Một người dùng có nhiều khu canh tác.
* Một khu canh tác có nhiều mùa vụ.
* Một mùa vụ có nhiều nhật ký, chi phí, cảnh báo, chẩn đoán, thu hoạch và báo cáo.
* Mọi dữ liệu nghiệp vụ quan trọng đều gắn với `ownerId` hoặc liên kết gián tiếp đến người dùng để kiểm soát quyền truy cập.

---

## 4. Quy ước thiết kế dữ liệu

### 4.1 Quy ước đặt tên

Trong database và code:

* Tên model dùng PascalCase.
* Tên collection dùng snake_case hoặc dạng số nhiều.
* Tên field dùng camelCase.
* Field liên kết dùng hậu tố `Id`.

Ví dụ:

```txt
Model: CultivationArea
Collection: cultivation_areas
Field: cropType, areaSize, ownerId
```

---

### 4.2 Field chung nên có

Hầu hết collection nên có:

```txt
createdAt
updatedAt
```

Các field này được tạo bằng option:

```js
{
  timestamps: true
}
```

---

### 4.3 Quy tắc quyền sở hữu dữ liệu

Dữ liệu của nông dân phải gắn với người dùng.

Quy tắc:

* `ownerId` liên kết đến `User`.
* Người dùng chỉ được đọc, sửa, xóa dữ liệu của chính mình.
* Backend không tin `ownerId` do frontend gửi lên.
* `ownerId` phải được lấy từ JWT token sau khi xác thực.

---

### 4.4 Quy tắc xóa dữ liệu

Phiên bản đầu tiên có thể dùng xóa mềm hoặc xóa thật tùy module.

Khuyến nghị:

* Với `users`, dùng trạng thái `isActive`.
* Với `cultivation_areas`, có thể dùng `status`.
* Với dữ liệu nghiệp vụ như nhật ký, chi phí, thu hoạch, có thể xóa thật trong MVP nhưng cần kiểm tra quyền sở hữu.
* Không xóa dây chuyền dữ liệu quan trọng nếu chưa xác nhận rõ.

---

## 5. Collection: users

### 5.1 Mục đích

Lưu thông tin tài khoản người dùng, bao gồm nông dân và quản trị viên.

### 5.2 Schema thực tế (backend/src/models/User.js)

```js
{
  fullName: String,
  email: String,
  password: String,
  googleId: String,
  phone: String,
  role: String,
  avatar: String,
  avatarPublicId: String,
  isActive: Boolean,
  authVersion: Number,
  passwordChangedAt: Date,
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  resetPasswordState: String,
  resetOtpHash: String,
  resetOtpState: String,
  resetOtpExpire: Date,
  resetOtpAttempts: Number,
  resetOtpLastSentAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### 5.3 Chi tiết field

| Field | Kiểu dữ liệu | Bắt buộc / mặc định | Mô tả |
| --- | --- | --- | --- |
| `fullName` | String | Có | Họ tên, trim |
| `email` | String | Có | Trim, lowercase, unique |
| `password` | String | Có, trừ khi có `googleId` | Băm bcrypt qua save hook; không plaintext |
| `googleId` | String | Không | `sub` của Google; unique, sparse; không trả về frontend |
| `phone` | String | Không | Trim; không có unique index |
| `role` | String | Mặc định farmer | Enum farmer / admin |
| `avatar` | String | Mặc định chuỗi rỗng | URL ảnh đại diện |
| `avatarPublicId` | String | Mặc định chuỗi rỗng | ID Cloudinary lưu cùng avatar; cleanup theo nguồn đã xác minh |
| `isActive` | Boolean | Mặc định true | Trạng thái khóa/mở tài khoản |
| `authVersion` | Number | Mặc định 0 | Min 0; đối chiếu phiên bản JWT |
| `passwordChangedAt` | Date | Không | Thời điểm đổi mật khẩu |
| `resetPasswordToken` | String | Không | SHA-256 của token email ngẫu nhiên |
| `resetPasswordExpire` | Date | Không | Hết hạn link email sau 15 phút |
| `resetPasswordState` | String | Không | pending / active; thiếu state không hợp lệ |
| `resetOtpHash` | String | Không | SHA-256 của OTP; không plaintext |
| `resetOtpState` | String | Không | pending / active; thiếu state không hợp lệ |
| `resetOtpExpire` | Date | Không | Hết hạn OTP sau 5 phút |
| `resetOtpAttempts` | Number | Mặc định 0 | Đếm nguyên tử số lần sai; từ chối khi >= 5 |
| `resetOtpLastSentAt` | Date | Không | Thời điểm claim; cooldown 60 giây |
| `createdAt` | Date | Tự động | Mongoose timestamps |
| `updatedAt` | Date | Tự động | Mongoose timestamps |

Các field address, avatarUrl và lastLoginAt trong schema đề xuất cũ không có trong User hiện tại. `toJSON()` loại password, avatarPublicId, authVersion và toàn bộ resetPassword*/resetOtp*; không suy ra các field này có `select: false` trong model. Optimistic concurrency bảo vệ password/passwordChangedAt/authVersion; vòng đời reset kiểm state/hash/hết hạn tại lần ghi cuối.

Reset email token lifecycle (2026-10-18): resetPasswordState is optional enum pending/active and is never returned in user JSON. Issuance stores pending; only confirmed SMTP send plus a matching conditional DB write can activate. Reset lookup and the final save hook both require active, an active account, the same hash and an unexpired link. Consume hash, expiry and state together. Missing state (legacy link) fails closed; reissue a new link. Failed cleanup may leave a pending hash until reissue/expiry; it is never password-reset authority. No automatic deletion/TTL on the User collection.

#### 5.3.1 Trường và vòng đời SMS OTP thực tế (2026-10-21)

| Trường trong User | Kiểu / ý nghĩa |
| --- | --- |
| `resetOtpHash` | String, SHA-256 của OTP ngẫu nhiên; không lưu plaintext |
| `resetOtpState` | String enum `pending` / `active`, tùy chọn; thiếu trạng thái không hợp lệ |
| `resetOtpExpire` | Date, hết hạn 5 phút sau claim cấp mã |
| `resetOtpAttempts` | Number, mặc định 0; tăng nguyên tử khi nhập sai, từ chối khi >= 5 |
| `resetOtpLastSentAt` | Date, thời điểm claim cấp mã, ràng buộc cooldown 60 giây |

- Claim có điều kiện ghi hash + pending + expiry + attempts + lastSentAt cùng lần; chỉ kích hoạt đúng hash pending, phone chưa đổi, tài khoản còn mở và mã chưa hết hạn sau khi provider chấp nhận gửi. Pending còn lại khi cleanup lỗi không có quyền reset; request cũ không kích hoạt/xóa hash mới.
- Save hook reset SMS kiểm lại isActive/phone/hash/active/expiry/attempts tại update cuối, kết hợp optimistic concurrency hiện có. Thành công đổi bcrypt password, ghi passwordChangedAt, tăng authVersion để thu hồi JWT cũ; xóa hash/state/expiry/lastSentAt và reset attempts=0 trong cùng lần save. Không trả các trường resetOtp* trong user JSON.
- Không có TTL xóa User; mã hết hạn/hết lượt thử có thể còn hash nhưng bị từ chối. Legacy thiếu resetOtpState phải cấp lại mã, không tự di trú/gán active. Phone không có unique index trong model hiện tại; recovery từ chối chủ không duy nhất sau chuẩn hóa, không sửa/xóa dữ liệu thật. Xem API_SPEC 3.1 cho phản hồi chung và limiter.

### 5.4 Enum đề xuất

```txt
role = farmer | admin
```

### 5.5 Index đề xuất

```txt
email: unique
googleId: unique, sparse
role
isActive
```

### 5.6 Ghi chú bảo mật

* Không bao giờ trả field `password` về frontend.
* Mật khẩu phải được hash bằng bcrypt trước khi lưu.
* Email nên được lưu dạng lowercase.
* Admin không nên được tạo tự do từ giao diện đăng ký thường.

---

## 6. Collection: cultivation_areas

### 6.1 Mục đích

Lưu thông tin khu canh tác của nông dân, ví dụ:

* Rẫy mì sau nhà.
* Ruộng lúa ngoài đồng.
* Rẫy bắp.
* Vườn sầu riêng chính.

### 6.2 Schema đề xuất

```js
{
  user: { type: ObjectId, ref: 'User' },
  name: String,
  cropType: String,
  areaSize: Number,
  areaUnit: String,
  areaSizeM2: Number,
  treeCount: Number,
  location: {
    province: String,
    district: String,
    ward: String,
    addressDetail: String,
    latitude: Number,
    longitude: Number
  },
  currentStage: String,
  soilType: String,
  image: {
    assetId: String,
    publicId: String,
    secureUrl: String,
    format: String,
    bytes: Number,
    width: Number,
    height: Number,
    version: Number,
    originalFilename: String,
    uploadedAt: Date
  },
  note: String,
  status: String,
  archivedAt: Date,
  version: Number, // hoặc __v do Mongoose quản lý
  createdAt: Date,
  updatedAt: Date
}
```

### 6.3 Chi tiết field

| Field                    | Kiểu dữ liệu | Bắt buộc | Mô tả                                         |
| ------------------------ | ------------ | -------- | --------------------------------------------- |
| `user`                   | ObjectId     | Có       | Người sở hữu khu canh tác (ref User)          |
| `name`                   | String       | Có       | Tên khu canh tác                              |
| `cropType`               | String       | Có       | Loại cây trồng chính                          |
| `areaSize`               | Number       | Không    | Diện tích                                     |
| `areaUnit`               | String       | Không    | Đơn vị diện tích                              |
| `areaSizeM2`             | Number       | Không    | Diện tích chuẩn hóa ra m2                     |
| `treeCount`              | Number       | Không    | Số cây, phù hợp với cây lâu năm như sầu riêng |
| `location.province`      | String       | Không    | Tỉnh/thành                                    |
| `location.district`      | String       | Không    | Huyện/quận                                    |
| `location.ward`          | String       | Không    | Xã/phường                                     |
| `location.addressDetail` | String       | Không    | Địa chỉ cụ thể                                |
| `location.latitude`      | Number       | Không    | Vĩ độ nếu có                                  |
| `location.longitude`     | Number       | Không    | Kinh độ nếu có                                |
| `currentStage`           | String       | Không    | Giai đoạn hiện tại                            |
| `soilType`               | String       | Không    | Loại đất nếu người dùng muốn ghi              |
| `image`                  | Object       | Không    | Metadata ảnh từ Cloudinary (không lưu binary) |
| `note`                   | String       | Không    | Ghi chú                                       |
| `status`                 | String       | Có       | Trạng thái theo dõi                           |
| `archivedAt`             | Date         | Không    | Thời gian soft-delete                         |
| `version` / `__v`        | Number       | Có       | Dùng để xử lý optimistic concurrency          |
| `createdAt`              | Date         | Tự động  | Ngày tạo                                      |
| `updatedAt`              | Date         | Tự động  | Ngày cập nhật                                 |

### 6.4 Enum đề xuất

```txt
areaUnit = m2 | hectare | sao | cong | other
status = active | inactive | archived
```

`cropType` có thể lưu dạng text trong MVP để linh hoạt, ví dụ:

```txt
mì/sắn
lúa
bắp
sầu riêng
```

Sau này có thể chuẩn hóa bằng `reference_items`.

### 6.5 Index đề xuất

```txt
user
status
cropType
currentStage
updatedAt
user + status
```

### 6.6 Quy tắc nghiệp vụ

* Mỗi khu canh tác thuộc về đúng một `user`. Field `user` dùng để kiểm tra ownership.
* Người dùng chỉ được xem/sửa/xóa khu canh tác của chính mình.
* Ảnh không lưu binary trong MongoDB, chỉ upload lên Cloudinary và lưu metadata.
* `areaSizeM2` được tính tự động từ `areaSize` và `areaUnit` để chuẩn hóa diện tích phục vụ thống kê.
* Cập nhật đồng thời (Optimistic Concurrency) được xử lý thông qua field `version` hoặc `__v`.
* Xóa khu canh tác là soft-delete, cập nhật `status = archived` và gán `archivedAt`.
* `areaSize` và `treeCount` không được âm.

---

## 7. Collection: crop_seasons

### 7.1 Mục đích

Lưu thông tin mùa vụ của từng khu canh tác.

Một khu canh tác có thể có nhiều mùa vụ theo thời gian.

Ví dụ:

* Vụ mì 2026.
* Vụ lúa hè thu 2026.
* Vụ bắp đầu năm 2026.
* Mùa sầu riêng 2026.

### 7.2 Schema đề xuất

```js
{
  ownerId: ObjectId,
  cultivationAreaId: ObjectId,
  name: String,
  cropType: String,
  startDate: Date,
  expectedEndDate: Date,
  actualEndDate: Date,
  status: String,
  goal: String,
  note: String,
  createdAt: Date,
  updatedAt: Date
}
```

### 7.3 Chi tiết field

| Field               | Kiểu dữ liệu | Bắt buộc | Mô tả                  |
| ------------------- | ------------ | -------- | ---------------------- |
| `ownerId`           | ObjectId     | Có       | Người sở hữu mùa vụ    |
| `cultivationAreaId` | ObjectId     | Có       | Khu canh tác liên quan |
| `name`              | String       | Có       | Tên mùa vụ             |
| `cropType`          | String       | Có       | Loại cây trồng         |
| `startDate`         | Date         | Có       | Ngày bắt đầu mùa vụ    |
| `expectedEndDate`   | Date         | Không    | Ngày dự kiến kết thúc  |
| `actualEndDate`     | Date         | Không    | Ngày kết thúc thực tế  |
| `status`            | String       | Có       | Trạng thái mùa vụ      |
| `goal`              | String       | Không    | Mục tiêu mùa vụ        |
| `note`              | String       | Không    | Ghi chú                |
| `createdAt`         | Date         | Tự động  | Ngày tạo               |
| `updatedAt`         | Date         | Tự động  | Ngày cập nhật          |

### 7.4 Enum đề xuất

```txt
status = preparing | active | harvested | completed | cancelled
```

### 7.5 Index đề xuất

```txt
ownerId
cultivationAreaId
status
ownerId + status
```

### 7.6 Quy tắc nghiệp vụ

* Một mùa vụ thuộc về một khu canh tác.
* Một mùa vụ thuộc về một người dùng.
* Nhật ký, chi phí, chẩn đoán, thu hoạch và báo cáo nên gắn với mùa vụ.
* Chỉ mùa vụ đã có dữ liệu thu hoạch và chi phí mới đủ điều kiện báo cáo lời/lỗ.
* Mùa vụ đã `completed` không nên bị chỉnh sửa tùy tiện nếu báo cáo đã được tạo.

---

## 8. Collection: farming_diaries

### 8.1 Mục đích

Lưu nhật ký hoạt động canh tác trong từng mùa vụ.

Ví dụ:

* Bón phân.
* Phun thuốc.
* Tưới nước.
* Làm cỏ.
* Kiểm tra sâu bệnh.
* Thu hoạch.
* Ghi chú khác.

### 8.2 Schema đề xuất

```js
{
  ownerId: ObjectId,
  cultivationAreaId: ObjectId,
  cropSeasonId: ObjectId,
  activityType: String,
  activityDate: Date,
  title: String,
  description: String,
  costAmount: Number,
  images: [
    {
      url: String,
      publicId: String
    }
  ],
  weatherSnapshot: {
    temperature: Number,
    humidity: Number,
    rainProbability: Number,
    windSpeed: Number,
    condition: String
  },
  note: String,
  createdAt: Date,
  updatedAt: Date
}
```

### 8.3 Chi tiết field

| Field               | Kiểu dữ liệu | Bắt buộc | Mô tả                               |
| ------------------- | ------------ | -------- | ----------------------------------- |
| `ownerId`           | ObjectId     | Có       | Người sở hữu nhật ký                |
| `cultivationAreaId` | ObjectId     | Có       | Khu canh tác                        |
| `cropSeasonId`      | ObjectId     | Có       | Mùa vụ                              |
| `activityType`      | String       | Có       | Loại hoạt động                      |
| `activityDate`      | Date         | Có       | Ngày thực hiện                      |
| `title`             | String       | Không    | Tiêu đề ngắn                        |
| `description`       | String       | Không    | Mô tả hoạt động                     |
| `costAmount`        | Number       | Không    | Chi phí gắn nhanh với nhật ký       |
| `images`            | Array        | Không    | Danh sách hình ảnh minh chứng       |
| `weatherSnapshot`   | Object       | Không    | Thời tiết tại thời điểm ghi nhật ký |
| `note`              | String       | Không    | Ghi chú                             |
| `createdAt`         | Date         | Tự động  | Ngày tạo                            |
| `updatedAt`         | Date         | Tự động  | Ngày cập nhật                       |

### 8.4 Enum đề xuất

```txt
activityType = watering | fertilizing | spraying | weeding | pest_check | harvesting | other
```

### 8.5 Index đề xuất

```txt
ownerId
cropSeasonId
cultivationAreaId
activityType
activityDate
```

### 8.6 Quy tắc nghiệp vụ

* Nhật ký phải thuộc về một mùa vụ.
* Người dùng chỉ xem/sửa/xóa nhật ký của chính mình.
* `costAmount` không được âm.
* Nếu hoạt động có chi phí chi tiết, nên tạo bản ghi trong `farming_costs`.
* Hình ảnh phải được upload lên Cloudinary, không lưu file trực tiếp vào database.

---

## 9. Collection: farming_costs

### 9.1 Mục đích

Lưu chi phí phát sinh trong mùa vụ.

Ví dụ:

* Tiền giống.
* Tiền phân bón.
* Tiền thuốc.
* Tiền nhân công.
* Tiền máy móc.
* Tiền vận chuyển.

### 9.2 Schema đề xuất

```js
{
  ownerId: ObjectId,
  cultivationAreaId: ObjectId,
  cropSeasonId: ObjectId,
  diaryId: ObjectId,
  category: String,
  amount: Number,
  costDate: Date,
  description: String,
  paymentMethod: String,
  note: String,
  createdAt: Date,
  updatedAt: Date
}
```

### 9.3 Chi tiết field

| Field               | Kiểu dữ liệu | Bắt buộc | Mô tả                    |
| ------------------- | ------------ | -------- | ------------------------ |
| `ownerId`           | ObjectId     | Có       | Người sở hữu chi phí     |
| `cultivationAreaId` | ObjectId     | Có       | Khu canh tác             |
| `cropSeasonId`      | ObjectId     | Có       | Mùa vụ                   |
| `diaryId`           | ObjectId     | Không    | Nhật ký liên quan nếu có |
| `category`          | String       | Có       | Nhóm chi phí             |
| `amount`            | Number       | Có       | Số tiền                  |
| `costDate`          | Date         | Có       | Ngày phát sinh           |
| `description`       | String       | Không    | Mô tả chi phí            |
| `paymentMethod`     | String       | Không    | Hình thức thanh toán     |
| `note`              | String       | Không    | Ghi chú                  |
| `createdAt`         | Date         | Tự động  | Ngày tạo                 |
| `updatedAt`         | Date         | Tự động  | Ngày cập nhật            |

### 9.4 Enum đề xuất

```txt
category = seed | fertilizer | pesticide | labor | machinery | irrigation | transportation | other
paymentMethod = cash | transfer | other
```

### 9.5 Index đề xuất

```txt
ownerId
cropSeasonId
category
costDate
ownerId + cropSeasonId
```

### 9.6 Quy tắc nghiệp vụ

* `amount` phải là số không âm.
* Chi phí phải gắn với một mùa vụ.
* Tổng chi phí mùa vụ được tính bằng tổng `amount` của các bản ghi theo `cropSeasonId`.
* Nếu chi phí được tạo từ nhật ký, có thể liên kết bằng `diaryId`.
* Không cho phép người dùng chỉnh sửa chi phí của người khác.

---

## 10. Collection: weather_alerts

### 10.1 Mục đích

Lưu cảnh báo nông vụ được tạo dựa trên dữ liệu thời tiết.

Ví dụ:

* Không nên phun thuốc vì sắp mưa.
* Gió mạnh, hạn chế phun thuốc.
* Độ ẩm cao, cần kiểm tra nguy cơ nấm bệnh.
* Nắng nóng kéo dài, cần kiểm tra thiếu nước.

### 10.2 Schema đề xuất

```js
{
  ownerId: ObjectId,
  cultivationAreaId: ObjectId,
  cropSeasonId: ObjectId,
  cropType: String,
  alertDate: Date,
  alertType: String,
  severity: String,
  title: String,
  message: String,
  recommendation: String,
  weatherData: {
    temperature: Number,
    humidity: Number,
    rainProbability: Number,
    windSpeed: Number,
    condition: String,
    forecastDate: Date
  },
  source: String,
  isRead: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 10.3 Chi tiết field

| Field               | Kiểu dữ liệu | Bắt buộc | Mô tả                       |
| ------------------- | ------------ | -------- | --------------------------- |
| `ownerId`           | ObjectId     | Có       | Người sở hữu cảnh báo       |
| `cultivationAreaId` | ObjectId     | Có       | Khu canh tác liên quan      |
| `cropSeasonId`      | ObjectId     | Không    | Mùa vụ liên quan            |
| `cropType`          | String       | Không    | Loại cây trồng              |
| `alertDate`         | Date         | Có       | Ngày cảnh báo               |
| `alertType`         | String       | Có       | Loại cảnh báo               |
| `severity`          | String       | Có       | Mức độ                      |
| `title`             | String       | Có       | Tiêu đề cảnh báo            |
| `message`           | String       | Có       | Nội dung cảnh báo           |
| `recommendation`    | String       | Không    | Gợi ý hành động             |
| `weatherData`       | Object       | Không    | Dữ liệu thời tiết liên quan |
| `source`            | String       | Không    | Nguồn dữ liệu thời tiết     |
| `isRead`            | Boolean      | Có       | Đã đọc hay chưa             |
| `createdAt`         | Date         | Tự động  | Ngày tạo                    |
| `updatedAt`         | Date         | Tự động  | Ngày cập nhật               |

### 10.4 Enum đề xuất

```txt
alertType = rain_risk | strong_wind | heat_risk | humidity_risk | flood_risk | general
severity = low | medium | high
source = openweather | weatherapi | manual
```

### 10.5 Index đề xuất

```txt
ownerId
cultivationAreaId
cropSeasonId
alertType
severity
alertDate
isRead
```

### 10.6 Quy tắc nghiệp vụ

* Cảnh báo thời tiết chỉ mang tính hỗ trợ quyết định.
* Cảnh báo phải gắn với khu canh tác.
* Cảnh báo nên có nội dung khuyến nghị dễ hiểu.
* Không chỉ lưu số liệu thời tiết, phải lưu cả ý nghĩa nông vụ.
* Có thể không lưu tất cả dự báo thời tiết, chỉ lưu cảnh báo quan trọng.

---

## 11. Collection: diagnoses

### 11.1 Mục đích

Lưu lịch sử AI hỗ trợ chẩn đoán sâu bệnh cây trồng.

### 11.2 Schema đề xuất

```js
{
  ownerId: ObjectId,
  cultivationAreaId: ObjectId,
  cropSeasonId: ObjectId,
  cropType: String,
  symptomDescription: String,
  images: [
    {
      url: String,
      publicId: String
    }
  ],
  aiResult: {
    suspectedIssue: String,
    severity: String,
    possibleCauses: [String],
    recommendedActions: [String],
    confidenceLevel: Number,
    rawResponse: String
  },
  disclaimer: String,
  status: String,
  createdAt: Date,
  updatedAt: Date
}
```

### 11.3 Chi tiết field

| Field                         | Kiểu dữ liệu | Bắt buộc | Mô tả                          |
| ----------------------------- | ------------ | -------- | ------------------------------ |
| `ownerId`                     | ObjectId     | Có       | Người tạo chẩn đoán            |
| `cultivationAreaId`           | ObjectId     | Không    | Khu canh tác liên quan         |
| `cropSeasonId`                | ObjectId     | Không    | Mùa vụ liên quan               |
| `cropType`                    | String       | Có       | Loại cây trồng                 |
| `symptomDescription`          | String       | Không    | Mô tả triệu chứng              |
| `images`                      | Array        | Có       | Ảnh cây trồng                  |
| `aiResult.suspectedIssue`     | String       | Không    | Vấn đề nghi ngờ                |
| `aiResult.severity`           | String       | Không    | Mức độ nghiêm trọng            |
| `aiResult.possibleCauses`     | Array        | Không    | Nguyên nhân có thể             |
| `aiResult.recommendedActions` | Array        | Không    | Hành động khuyến nghị          |
| `aiResult.confidenceLevel`    | Number       | Không    | Mức tin cậy nếu có             |
| `aiResult.rawResponse`        | String       | Không    | Phản hồi gốc từ AI nếu cần lưu |
| `disclaimer`                  | String       | Có       | Cảnh báo kết quả tham khảo     |
| `status`                      | String       | Có       | Trạng thái xử lý               |
| `createdAt`                   | Date         | Tự động  | Ngày tạo                       |
| `updatedAt`                   | Date         | Tự động  | Ngày cập nhật                  |

### 11.4 Enum đề xuất

```txt
severity = low | medium | high | unknown
status = pending | completed | failed
```

### 11.5 Disclaimer bắt buộc

Mỗi kết quả chẩn đoán phải có nội dung:

```txt
Kết quả chẩn đoán từ AI chỉ mang tính tham khảo, không thay thế tư vấn từ chuyên gia nông nghiệp.
```

### 11.6 Index đề xuất

```txt
ownerId
cropSeasonId
cultivationAreaId
cropType
createdAt
status
```

### 11.7 Quy tắc nghiệp vụ

* AI không được khẳng định kết quả chính xác tuyệt đối.
* Người dùng chỉ xem lịch sử chẩn đoán của chính mình.
* Ảnh phải được kiểm tra định dạng và dung lượng.
* API key của AI không được lưu trong database hoặc frontend.
* Nếu AI API lỗi, status nên là `failed`.

---

## 12. Collection: harvests

### 12.1 Mục đích

Lưu thông tin thu hoạch của mùa vụ.

Một mùa vụ có thể có nhiều lần thu hoạch.

### 12.2 Schema đề xuất

```js
{
  ownerId: ObjectId,
  cultivationAreaId: ObjectId,
  cropSeasonId: ObjectId,
  harvestDate: Date,
  quantity: Number,
  quantityUnit: String,
  unitPrice: Number,
  totalRevenue: Number,
  buyerName: String,
  note: String,
  createdAt: Date,
  updatedAt: Date
}
```

### 12.3 Chi tiết field

| Field               | Kiểu dữ liệu | Bắt buộc | Mô tả                      |
| ------------------- | ------------ | -------- | -------------------------- |
| `ownerId`           | ObjectId     | Có       | Người sở hữu dữ liệu       |
| `cultivationAreaId` | ObjectId     | Có       | Khu canh tác               |
| `cropSeasonId`      | ObjectId     | Có       | Mùa vụ                     |
| `harvestDate`       | Date         | Có       | Ngày thu hoạch             |
| `quantity`          | Number       | Có       | Sản lượng                  |
| `quantityUnit`      | String       | Có       | Đơn vị sản lượng           |
| `unitPrice`         | Number       | Có       | Giá bán trên một đơn vị    |
| `totalRevenue`      | Number       | Có       | Tổng doanh thu             |
| `buyerName`         | String       | Không    | Tên người mua nếu muốn ghi |
| `note`              | String       | Không    | Ghi chú                    |
| `createdAt`         | Date         | Tự động  | Ngày tạo                   |
| `updatedAt`         | Date         | Tự động  | Ngày cập nhật              |

### 12.4 Enum đề xuất

```txt
quantityUnit = kg | ton | ta | bao | trai | other
```

### 12.5 Index đề xuất

```txt
ownerId
cropSeasonId
harvestDate
```

### 12.6 Quy tắc nghiệp vụ

* `quantity` không được âm.
* `unitPrice` không được âm.
* `totalRevenue = quantity * unitPrice`.
* Một mùa vụ có thể có nhiều lần thu hoạch.
* Tổng doanh thu mùa vụ là tổng `totalRevenue` của các bản ghi `harvests`.

---

## 13. Collection: season_reports

### 13.1 Mục đích

Lưu kết quả tổng kết cuối vụ, bao gồm chi phí, doanh thu, lợi nhuận và file báo cáo nếu có.

### 13.2 Schema đề xuất

```js
{
  ownerId: ObjectId,
  cultivationAreaId: ObjectId,
  cropSeasonId: ObjectId,
  reportName: String,
  generatedAt: Date,
  totalCost: Number,
  totalRevenue: Number,
  profit: Number,
  profitStatus: String,
  costBreakdown: [
    {
      category: String,
      amount: Number
    }
  ],
  harvestSummary: {
    totalQuantity: Number,
    quantityUnit: String,
    averageUnitPrice: Number
  },
  fileUrls: {
    excelUrl: String,
    pdfUrl: String
  },
  note: String,
  createdAt: Date,
  updatedAt: Date
}
```

### 13.3 Chi tiết field

| Field               | Kiểu dữ liệu | Bắt buộc | Mô tả                  |
| ------------------- | ------------ | -------- | ---------------------- |
| `ownerId`           | ObjectId     | Có       | Người sở hữu báo cáo   |
| `cultivationAreaId` | ObjectId     | Có       | Khu canh tác           |
| `cropSeasonId`      | ObjectId     | Có       | Mùa vụ                 |
| `reportName`        | String       | Có       | Tên báo cáo            |
| `generatedAt`       | Date         | Có       | Ngày tạo báo cáo       |
| `totalCost`         | Number       | Có       | Tổng chi phí           |
| `totalRevenue`      | Number       | Có       | Tổng doanh thu         |
| `profit`            | Number       | Có       | Lợi nhuận              |
| `profitStatus`      | String       | Có       | Kết quả lời/lỗ         |
| `costBreakdown`     | Array        | Không    | Chi phí theo nhóm      |
| `harvestSummary`    | Object       | Không    | Tổng hợp thu hoạch     |
| `fileUrls.excelUrl` | String       | Không    | Link file Excel nếu có |
| `fileUrls.pdfUrl`   | String       | Không    | Link file PDF nếu có   |
| `note`              | String       | Không    | Ghi chú                |
| `createdAt`         | Date         | Tự động  | Ngày tạo               |
| `updatedAt`         | Date         | Tự động  | Ngày cập nhật          |

### 13.4 Enum đề xuất

```txt
profitStatus = profit | loss | break_even
```

### 13.5 Công thức

```txt
profit = totalRevenue - totalCost
```

Quy tắc:

```txt
profit > 0  => profitStatus = profit
profit < 0  => profitStatus = loss
profit = 0  => profitStatus = break_even
```

### 13.6 Index đề xuất

```txt
ownerId
cropSeasonId
generatedAt
profitStatus
```

### 13.7 Quy tắc nghiệp vụ

* Báo cáo được tạo dựa trên dữ liệu chi phí và thu hoạch.
* Không cho phép tạo báo cáo nếu mùa vụ không tồn tại.
* Người dùng chỉ xem báo cáo của chính mình.
* Nếu dữ liệu chi phí hoặc thu hoạch thay đổi, báo cáo có thể cần tạo lại.
* File Excel/PDF có thể được tạo trực tiếp khi người dùng yêu cầu export.

---

## 14. Collection: reference_items

### 14.1 Mục đích

Lưu các danh mục cơ bản để admin có thể quản lý.

Ví dụ:

* Loại cây trồng.
* Loại hoạt động canh tác.
* Loại chi phí.
* Giai đoạn cây trồng.

### 14.2 Schema đề xuất

```js
{
  type: String,
  name: String,
  code: String,
  description: String,
  isActive: Boolean,
  createdBy: ObjectId,
  createdAt: Date,
  updatedAt: Date
}
```

### 14.3 Chi tiết field

| Field         | Kiểu dữ liệu | Bắt buộc | Mô tả                 |
| ------------- | ------------ | -------- | --------------------- |
| `type`        | String       | Có       | Loại danh mục         |
| `name`        | String       | Có       | Tên hiển thị          |
| `code`        | String       | Có       | Mã định danh          |
| `description` | String       | Không    | Mô tả                 |
| `isActive`    | Boolean      | Có       | Có đang sử dụng không |
| `createdBy`   | ObjectId     | Không    | Admin tạo danh mục    |
| `createdAt`   | Date         | Tự động  | Ngày tạo              |
| `updatedAt`   | Date         | Tự động  | Ngày cập nhật         |

### 14.4 Enum đề xuất

```txt
type = crop_type | activity_type | cost_category | growth_stage | unit
```

### 14.5 Ví dụ dữ liệu

```json
{
  "type": "crop_type",
  "name": "Sầu riêng",
  "code": "durian",
  "isActive": true
}
```

```json
{
  "type": "cost_category",
  "name": "Phân bón",
  "code": "fertilizer",
  "isActive": true
}
```

### 14.6 Index đề xuất

```txt
type
code
type + code: unique
isActive
```

### 14.7 Quy tắc nghiệp vụ

* Chỉ admin được thêm, sửa, tắt danh mục.
* Không nên xóa cứng danh mục đã được dùng trong dữ liệu cũ.
* Nên dùng `isActive = false` để ngừng sử dụng.
* Trong MVP, có thể dùng enum cố định trước, sau đó mở rộng sang quản lý bằng admin.

---

## 15. Tổng hợp công thức nghiệp vụ

### 15.1 Tổng chi phí mùa vụ

```txt
totalCost = sum(farming_costs.amount where cropSeasonId = selectedSeason)
```

### 15.2 Tổng doanh thu mùa vụ

```txt
totalRevenue = sum(harvests.totalRevenue where cropSeasonId = selectedSeason)
```

### 15.3 Doanh thu từng lần thu hoạch

```txt
totalRevenue = quantity * unitPrice
```

### 15.4 Lợi nhuận mùa vụ

```txt
profit = totalRevenue - totalCost
```

### 15.5 Trạng thái lời/lỗ

```txt
profit > 0  => Có lời
profit < 0  => Bị lỗ
profit = 0  => Hòa vốn
```

---

## 16. Quy tắc validate dữ liệu

### 16.1 Dữ liệu số

Các field sau không được âm:

```txt
areaSize
treeCount
costAmount
amount
quantity
unitPrice
totalRevenue
totalCost
profit
```

Lưu ý:

* `profit` có thể âm vì dùng để biểu diễn lỗ.
* Các chi phí, sản lượng, giá bán không được âm.

### 16.2 Dữ liệu ngày

* `startDate` không nên lớn hơn `actualEndDate`.
* `harvestDate` không nên nhỏ hơn `startDate` của mùa vụ.
* `costDate` nên nằm trong khoảng mùa vụ nếu có thể.
* `activityDate` nên nằm trong khoảng mùa vụ nếu có thể.

### 16.3 Dữ liệu bắt buộc

Các dữ liệu bắt buộc tối thiểu:

* User: `fullName`, `email`, `password`, `role`.
* CultivationArea: `ownerId`, `name`, `cropType`.
* CropSeason: `ownerId`, `cultivationAreaId`, `name`, `cropType`, `startDate`.
* FarmingDiary: `ownerId`, `cultivationAreaId`, `cropSeasonId`, `activityType`, `activityDate`.
* FarmingCost: `ownerId`, `cultivationAreaId`, `cropSeasonId`, `category`, `amount`, `costDate`.
* Harvest: `ownerId`, `cultivationAreaId`, `cropSeasonId`, `harvestDate`, `quantity`, `unitPrice`.
* Diagnosis: `ownerId`, `cropType`, `images`, `disclaimer`.

---

## 17. Ownership và bảo mật dữ liệu

### 17.1 Nguyên tắc chung

Mỗi dữ liệu của farmer cần có `ownerId`.

Backend phải kiểm tra:

```txt
resource.ownerId === req.user.id
```

trước khi cho phép:

* Xem chi tiết.
* Cập nhật.
* Xóa.
* Tạo dữ liệu liên kết.

### 17.2 Không tin dữ liệu nhạy cảm từ frontend

Frontend không được quyết định:

* `ownerId`
* `role`
* `isAdmin`
* quyền sở hữu dữ liệu

Các thông tin này phải lấy từ JWT hoặc backend xử lý.

### 17.3 Dữ liệu không được trả về client

Không trả về:

* `password`
* API keys
* JWT secret
* Cloudinary secret
* AI API key
* Weather API key

---

## 18. Gợi ý thứ tự tạo model khi code

Khi bắt đầu code backend, nên tạo model theo thứ tự:

```txt
1. User
2. CultivationArea
3. CropSeason
4. FarmingDiary
5. FarmingCost
6. Harvest
7. Diagnosis
8. WeatherAlert
9. SeasonReport
10. ReferenceItem
```

Lý do:

* `User` là nền tảng xác thực.
* `CultivationArea` phụ thuộc vào user.
* `CropSeason` phụ thuộc vào user và khu canh tác.
* Các module khác phụ thuộc vào mùa vụ.
* `SeasonReport` cần dữ liệu từ chi phí và thu hoạch.

---

## 19. Ghi chú triển khai với Mongoose

### 19.1 Reference ObjectId

Ví dụ:

```js
ownerId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  required: true
}
```

### 19.2 Timestamps

Nên bật timestamps:

```js
{
  timestamps: true
}
```

### 19.3 Select false cho password

Trong User model:

```js
password: {
  type: String,
  required: true,
  select: false
}
```

### 19.4 Enum validation

Ví dụ:

```js
role: {
  type: String,
  enum: ["farmer", "admin"],
  default: "farmer"
}
```

---

## 20. Ghi chú

Tài liệu database này là cơ sở để thiết kế model Mongoose, API backend và dashboard thống kê.

Khi thêm hoặc thay đổi collection, cần cập nhật:

* docs/DATABASE.md
* docs/API_SPEC.md nếu ảnh hưởng API
* docs/ARCHITECTURE.md nếu ảnh hưởng kiến trúc tổng thể
* docs/CHANGELOG.md để ghi nhận thay đổi

## 21. Collection draftsubmissions — bảo đảm gửi lại nháp

| Trường | Ý nghĩa |
|---|---|
| `_id` | SHA-256 của user + kind + UUID gửi nháp; unique bằng index _id mặc định MongoDB |
| `user`, `kind` | Chủ tài khoản và EXPENSE / HARVEST / FARMING_LOG |
| `area` | ObjectId khu, optional cho claim legacy; ràng buộc đối soát đúng khu |
| `recordId` | ObjectId cấp trước cho bản ghi expenses / harvests / farminglogs |
| `requestHash` | Fingerprint khu + body canonical + metadata/hash nội dung file; không lưu body/file trong claim |
| `owner`, `state` | Chủ lượt claim và processing / retryable; chuyển retryable có điều kiện theo owner |
| `createdAt`, `updatedAt` | Thời điểm tạo/cập nhật claim |

- Nhận claim bằng insert _id duy nhất trước upload và tạo bản ghi. Bản ghi đích tồn tại là bằng chứng commit, kể cả chưa nhận ACK; lookup/replay luôn kiểm user. Không cần MongoDB transaction nhiều collection hay replica set.
- Không có TTL: xóa claim tự động sẽ làm mất bảo đảm chống gửi trùng nháp cũ. Claim chưa rõ kết quả giữ processing, không tự chiếm quyền. Tiến trình dừng trước commit cần đối soát riêng; chưa tự phục hồi claim dạng này.
- IndexedDB local vẫn dùng store drafts/version 1; thêm metadata `submissionIds` (khu → UUID v4) và `submissionId` cho khu hiện tại, bền qua autosave/reload, tách khỏi `revision` cho CAS ghi/xóa. Đổi A→B→A giữ mã A cũ và dùng mã B độc lập. Nháp legacy được cấp mã trong transaction lưu trước lần POST tiếp theo.

- Triển khai: tạo/kiểm tra collection draftsubmissions và ba collection đích trước mở traffic tạo từ nháp. Collection MongoDB thông thường tự có index unique `_id_` (`{_id:1}`); phải kiểm bằng listIndexes và duplicate-key probe trong môi trường triển khai thử, không chỉ dựa trên khai báo Mongoose. QA xác nhận duplicate claim trả 11000 và các collection đích có _id_. Không chạy syncIndexes để xóa index khác. Không có TTL, không xóa hay chuyển retryable theo tuổi claim. Với sharding phải bảo đảm uniqueness của _id trên toàn phạm vi claim trước dùng cơ chế này; cấu hình đó chưa được kiểm chứng.
- Thêm `area: ObjectId` cho claim mới/claim retryable được nhận lại, để đối soát đúng khu. Optional cho dữ liệu trước thay đổi này; claim legacy chỉ có thể đối soát qua khu của bản ghi đích đã tồn tại, nếu chưa có bản ghi phải giữ chưa xác định.
- GET đối soát chỉ quan sát recordId + user + area và trạng thái claim: saved / not_saved_retryable / unknown, kèm recordObserved và checkedAt. Bản ghi đích là bằng chứng đã lưu; không thấy bản ghi khi processing không phải quyền mở lại claim. Xem API_SPEC 3.5.1 cho quy trình dừng writer và đối soát ảnh an toàn. Không có journal upload bền qua crash; ảnh mồ côi có thể còn, giữ claim thay vì tự upload lần nữa.
