# API SPEC - Nông Trợ AI

## 1. Tổng quan API

### 1.1 Tên hệ thống

**Nông Trợ AI**

### 1.2 Tên đề tài

**Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng**

### 1.3 Mục đích tài liệu

Tài liệu này mô tả các REST API của hệ thống Nông Trợ AI, bao gồm:

* Endpoint
* Method
* Mục đích
* Phân quyền
* Request body
* Response format
* Error cases
* Ghi chú nghiệp vụ

Tài liệu này là hợp đồng giữa frontend và backend, giúp quá trình phát triển hệ thống nhất quán và dễ bảo trì.

---

## 2. API Base URL

### 2.1 Local development

```txt
http://localhost:5000/api
```

### 2.2 Production

```txt
https://your-backend-domain.com/api
```

Production URL sẽ được cập nhật sau khi deploy backend lên Render hoặc nền tảng tương đương.

---

## 3. Quy ước chung

### 3.1 API style

Hệ thống sử dụng REST API.

Quy ước endpoint:

* Dùng danh từ số nhiều cho resource.
* Dùng HTTP method đúng ý nghĩa.
* Không dùng endpoint kiểu `createFarm`, `getAllData`, `deleteItem`.

Ví dụ đúng:

```txt
GET    /api/cultivation-areas
POST   /api/cultivation-areas
GET    /api/cultivation-areas/:id
PUT    /api/cultivation-areas/:id
DELETE /api/cultivation-areas/:id
```

---

### 3.2 HTTP methods

| Method   | Ý nghĩa                                |
| -------- | -------------------------------------- |
| `GET`    | Lấy dữ liệu                            |
| `POST`   | Tạo mới dữ liệu                        |
| `PUT`    | Cập nhật toàn bộ hoặc phần lớn dữ liệu |
| `PATCH`  | Cập nhật một phần dữ liệu              |
| `DELETE` | Xóa dữ liệu                            |

---

### 3.3 Authentication

Các API riêng tư yêu cầu JWT token.

Header mẫu:

```txt
Authorization: Bearer <token>
```

---

### 3.4 Role

Hệ thống có hai role chính:

```txt
farmer
admin
```

Quy tắc:

* Farmer chỉ truy cập dữ liệu của chính mình.
* Admin truy cập các API quản trị.
* API admin phải có middleware kiểm tra role.

---

## 4. Định dạng response chuẩn

### 4.1 Success response

```json
{
  "success": true,
  "message": "Operation completed successfully.",
  "data": {}
}
```

### 4.2 List response có phân trang

```json
{
  "success": true,
  "message": "Data fetched successfully.",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

### 4.3 Error response

```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": [
    {
      "field": "name",
      "message": "Name is required."
    }
  ]
}
```

---

## 5. HTTP status code

| Status code | Ý nghĩa                                |
| ----------- | -------------------------------------- |
| `200`       | Request thành công                     |
| `201`       | Tạo dữ liệu thành công                 |
| `400`       | Dữ liệu gửi lên không hợp lệ           |
| `401`       | Chưa đăng nhập hoặc token không hợp lệ |
| `403`       | Không có quyền truy cập                |
| `404`       | Không tìm thấy dữ liệu                 |
| `409`       | Dữ liệu bị trùng hoặc xung đột         |
| `500`       | Lỗi server                             |

---

## 6. Auth APIs

### 6.1 Register

```txt
POST /api/auth/register
```

#### Mục đích

Đăng ký tài khoản người dùng mới.

#### Authentication

Không yêu cầu.

#### Request body

```json
{
  "fullName": "Nguyen Van A",
  "email": "farmer@example.com",
  "password": "12345678",
  "phone": "0900000000"
}
```

#### Validation

* `fullName` bắt buộc.
* `email` bắt buộc và đúng định dạng email.
* `password` bắt buộc, tối thiểu 6 ký tự.
* `email` không được trùng.

#### Response 201

```json
{
  "success": true,
  "message": "Register successfully.",
  "data": {
    "user": {
      "id": "user_id",
      "fullName": "Nguyen Van A",
      "email": "farmer@example.com",
      "role": "farmer"
    },
    "token": "jwt_token"
  }
}
```

#### Error cases

* Email đã tồn tại.
* Dữ liệu không hợp lệ.
* Server lỗi khi tạo tài khoản.

---

### 6.2 Login

```txt
POST /api/auth/login
```

#### Mục đích

Đăng nhập hệ thống.

#### Authentication

Không yêu cầu.

#### Request body

```json
{
  "email": "farmer@example.com",
  "password": "12345678"
}
```

#### Response 200

```json
{
  "success": true,
  "message": "Login successfully.",
  "data": {
    "user": {
      "id": "user_id",
      "fullName": "Nguyen Van A",
      "email": "farmer@example.com",
      "role": "farmer"
    },
    "token": "jwt_token"
  }
}
```

#### Error cases

* Email không tồn tại.
* Mật khẩu không đúng.
* Tài khoản bị khóa.
* Dữ liệu không hợp lệ.

---

### 6.3 Get current user

```txt
GET /api/auth/me
```

#### Mục đích

Lấy thông tin người dùng đang đăng nhập.

#### Authentication

Yêu cầu JWT.

#### Response 200

```json
{
  "success": true,
  "message": "Current user fetched successfully.",
  "data": {
    "id": "user_id",
    "fullName": "Nguyen Van A",
    "email": "farmer@example.com",
    "phone": "0900000000",
    "role": "farmer"
  }
}
```

#### Error cases

* Chưa đăng nhập.
* Token không hợp lệ.
* User không tồn tại.

---

## 7. User Profile APIs

### 7.1 Update profile

```txt
PUT /api/users/profile
```

#### Mục đích

Cập nhật thông tin cá nhân của người dùng.

#### Authentication

Yêu cầu JWT.

#### Request body

```json
{
  "fullName": "Nguyen Van A",
  "phone": "0900000000",
  "address": "Tay Ninh"
}
```

#### Response 200

```json
{
  "success": true,
  "message": "Profile updated successfully.",
  "data": {
    "id": "user_id",
    "fullName": "Nguyen Van A",
    "phone": "0900000000",
    "address": "Tay Ninh"
  }
}
```

---

### 7.2 Change password

```txt
PUT /api/users/change-password
```

#### Mục đích

Đổi mật khẩu.

#### Authentication

Yêu cầu JWT.

#### Request body

```json
{
  "currentPassword": "old_password",
  "newPassword": "new_password"
}
```

#### Validation

* `currentPassword` bắt buộc.
* `newPassword` bắt buộc, tối thiểu 6 ký tự.
* Mật khẩu hiện tại phải đúng.

#### Response 200

```json
{
  "success": true,
  "message": "Password changed successfully.",
  "data": null
}
```

---

## 8. Cultivation Area APIs

### 8.1 Create cultivation area

```txt
POST /api/cultivation-areas
```

#### Mục đích

Tạo khu canh tác mới.

#### Authentication

Yêu cầu JWT. API lấy `userId` từ token, không nhận `user` từ client.

#### Role

Farmer.

#### Request body

* Nếu không có ảnh: dùng `application/json`.
* Nếu có ảnh: dùng `multipart/form-data`.

Ví dụ `application/json`:

```json
{
  "name": "Vườn sầu riêng chính",
  "cropType": "sầu riêng",
  "areaSize": 1.5,
  "areaUnit": "hectare",
  "treeCount": 120,
  "location": {
    "province": "Tây Ninh",
    "district": "Dương Minh Châu",
    "ward": "Suối Đá",
    "addressDetail": "Ấp A"
  },
  "currentStage": "Đang phát triển",
  "soilType": "Đất đỏ",
  "note": "Vườn chính của gia đình"
}
```

#### Validation

* `name` bắt buộc.
* `cropType` bắt buộc.
* `areaSize` không được âm.
* `treeCount` không được âm.
* `areaUnit` nếu có phải hợp lệ.

#### Response 201

```json
{
  "success": true,
  "message": "Cultivation area created successfully.",
  "data": {
    "id": "area_id",
    "name": "Vườn sầu riêng chính",
    "cropType": "sầu riêng",
    "areaSize": 1.5,
    "areaUnit": "hectare",
    "areaSizeM2": 15000,
    "treeCount": 120,
    "status": "active",
    "image": null
  }
}
```

---

### 8.2 Get cultivation areas

```txt
GET /api/cultivation-areas
```

#### Mục đích

Lấy danh sách khu canh tác của người dùng. Trả về những khu chưa bị soft-delete (`status != 'archived'`).

#### Authentication

Yêu cầu JWT. API lấy `userId` từ token để lọc dữ liệu. User chỉ xem được dữ liệu của chính mình.

#### Query params

```txt
page=1
limit=10
cropType=sầu riêng
status=active
search=vườn
```

#### Response 200

```json
{
  "success": true,
  "message": "Cultivation areas fetched successfully.",
  "data": [
    {
      "id": "area_id",
      "name": "Vườn sầu riêng chính",
      "cropType": "sầu riêng",
      "areaSize": 1.5,
      "areaUnit": "hectare",
      "areaSizeM2": 15000,
      "treeCount": 120,
      "status": "active",
      "image": null
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

---

### 8.3 Get cultivation area detail

```txt
GET /api/cultivation-areas/:id
```

#### Mục đích

Xem chi tiết một khu canh tác.

#### Authentication

Yêu cầu JWT. API lấy `userId` từ token.

#### Business rules

* User chỉ được xem dữ liệu của chính mình.
* Nếu dữ liệu đã soft-delete (`archived`) có thể trả về 404 hoặc thông báo tùy logic.

#### Response 200

```json
{
  "success": true,
  "message": "Cultivation area fetched successfully.",
  "data": {
    "id": "area_id",
    "name": "Vườn sầu riêng chính",
    "cropType": "sầu riêng",
    "location": {
      "province": "Tây Ninh",
      "district": "Dương Minh Châu"
    },
    "status": "active",
    "image": null
  }
}
```

---

### 8.4 Update cultivation area

```txt
PUT /api/cultivation-areas/:id
```

#### Mục đích

Cập nhật khu canh tác.

#### Authentication

Yêu cầu JWT. API lấy `userId` từ token.

#### Business rules

* User chỉ được cập nhật dữ liệu của chính mình.

#### Request body

* Nếu không có ảnh: dùng `application/json`.
* Nếu có ảnh: dùng `multipart/form-data`.

Ví dụ `application/json`:

```json
{
  "name": "Vườn sầu riêng chính",
  "currentStage": "Chuẩn bị ra hoa",
  "note": "Cần theo dõi độ ẩm"
}
```

#### Response 200

```json
{
  "success": true,
  "message": "Cultivation area updated successfully.",
  "data": {
    "id": "area_id",
    "name": "Vườn sầu riêng chính",
    "currentStage": "Chuẩn bị ra hoa"
  }
}
```

---

### 8.5 Delete cultivation area

```txt
DELETE /api/cultivation-areas/:id
```

#### Mục đích

Xóa mềm (soft-delete) khu canh tác. Cập nhật `status = 'archived'` và `archivedAt`. Không xóa cứng.

#### Authentication

Yêu cầu JWT. API lấy `userId` từ token.

#### Business rules

* User chỉ được xóa dữ liệu của chính mình.

#### Response 200

```json
{
  "success": true,
  "message": "Cultivation area deleted successfully.",
  "data": null
}
```

---

## 9. Crop Season APIs

### 9.1 Create crop season

```txt
POST /api/crop-seasons
```

#### Mục đích

Tạo mùa vụ cho một khu canh tác.

#### Authentication

Yêu cầu JWT.

#### Request body

```json
{
  "cultivationAreaId": "area_id",
  "name": "Mùa sầu riêng 2026",
  "cropType": "sầu riêng",
  "startDate": "2026-01-01",
  "expectedEndDate": "2026-08-30",
  "goal": "Theo dõi mùa sầu riêng chính",
  "note": "Tập trung kiểm soát nấm bệnh"
}
```

#### Validation

* `cultivationAreaId` bắt buộc.
* `name` bắt buộc.
* `cropType` bắt buộc.
* `startDate` bắt buộc.
* Khu canh tác phải thuộc về người dùng hiện tại.

#### Response 201

```json
{
  "success": true,
  "message": "Crop season created successfully.",
  "data": {
    "id": "season_id",
    "name": "Mùa sầu riêng 2026",
    "status": "active"
  }
}
```

---

### 9.2 Get crop seasons

```txt
GET /api/crop-seasons
```

#### Query params

```txt
page=1
limit=10
cultivationAreaId=area_id
status=active
cropType=sầu riêng
```

#### Authentication

Yêu cầu JWT.

#### Response 200

```json
{
  "success": true,
  "message": "Crop seasons fetched successfully.",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

---

### 9.3 Get crop season detail

```txt
GET /api/crop-seasons/:id
```

#### Authentication

Yêu cầu JWT.

#### Business rules

* Chỉ chủ sở hữu được xem.

---

### 9.4 Update crop season

```txt
PUT /api/crop-seasons/:id
```

#### Authentication

Yêu cầu JWT.

#### Request body

```json
{
  "name": "Mùa sầu riêng 2026",
  "expectedEndDate": "2026-09-15",
  "status": "active",
  "note": "Cập nhật dự kiến thu hoạch"
}
```

---

### 9.5 Complete crop season

```txt
PATCH /api/crop-seasons/:id/complete
```

#### Mục đích

Đánh dấu mùa vụ đã kết thúc.

#### Authentication

Yêu cầu JWT.

#### Request body

```json
{
  "actualEndDate": "2026-09-10"
}
```

#### Response 200

```json
{
  "success": true,
  "message": "Crop season completed successfully.",
  "data": {
    "id": "season_id",
    "status": "completed",
    "actualEndDate": "2026-09-10"
  }
}
```

---

### 9.6 Delete crop season

```txt
DELETE /api/crop-seasons/:id
```

#### Authentication

Yêu cầu JWT.

#### Business rules

* Chỉ chủ sở hữu được xóa.
* Nếu mùa vụ đã có nhật ký, chi phí hoặc thu hoạch, cần cân nhắc không xóa cứng.

---

## 10. Farming Diary APIs

### 10.1 Create farming diary

```txt
POST /api/farming-diaries
```

#### Mục đích

Tạo nhật ký canh tác.

#### Authentication

Yêu cầu JWT.

#### Content-Type

```txt
multipart/form-data
```

#### Request body

```json
{
  "cultivationAreaId": "area_id",
  "cropSeasonId": "season_id",
  "activityType": "fertilizing",
  "activityDate": "2026-06-15",
  "title": "Bón phân lần 1",
  "description": "Bón phân cho vườn sầu riêng",
  "costAmount": 1200000,
  "note": "Đất còn ẩm"
}
```

File upload:

```txt
images[]
```

#### Validation

* `cultivationAreaId` bắt buộc.
* `cropSeasonId` bắt buộc.
* `activityType` bắt buộc.
* `activityDate` bắt buộc.
* `costAmount` không được âm.
* Mùa vụ phải thuộc về người dùng hiện tại.

#### Response 201

```json
{
  "success": true,
  "message": "Farming diary created successfully.",
  "data": {
    "id": "diary_id",
    "activityType": "fertilizing",
    "activityDate": "2026-06-15",
    "title": "Bón phân lần 1"
  }
}
```

---

### 10.2 Get farming diaries

```txt
GET /api/farming-diaries
```

#### Authentication

Yêu cầu JWT.

#### Query params

```txt
page=1
limit=10
cultivationAreaId=area_id
cropSeasonId=season_id
activityType=fertilizing
fromDate=2026-01-01
toDate=2026-12-31
```

#### Response 200

```json
{
  "success": true,
  "message": "Farming diaries fetched successfully.",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 0,
    "totalPages": 0
  }
}
```

---

### 10.3 Get farming diary detail

```txt
GET /api/farming-diaries/:id
```

#### Authentication

Yêu cầu JWT.

#### Business rules

* Chỉ chủ sở hữu được xem.

---

### 10.4 Update farming diary

```txt
PUT /api/farming-diaries/:id
```

#### Authentication

Yêu cầu JWT.

#### Content-Type

```txt
multipart/form-data
```

#### Business rules

* Chỉ chủ sở hữu được cập nhật.

---

### 10.5 Delete farming diary

```txt
DELETE /api/farming-diaries/:id
```

#### Authentication

Yêu cầu JWT.

#### Business rules

* Chỉ chủ sở hữu được xóa.

---

## 11. Farming Cost APIs

### 11.1 Create cost

```txt
POST /api/costs
```

#### Mục đích

Tạo chi phí mùa vụ.

#### Authentication

Yêu cầu JWT.

#### Request body

```json
{
  "cultivationAreaId": "area_id",
  "cropSeasonId": "season_id",
  "diaryId": "diary_id",
  "category": "fertilizer",
  "amount": 1200000,
  "costDate": "2026-06-15",
  "description": "Mua phân bón",
  "paymentMethod": "cash",
  "note": "3 bao phân"
}
```

#### Validation

* `cultivationAreaId` bắt buộc.
* `cropSeasonId` bắt buộc.
* `category` bắt buộc.
* `amount` bắt buộc và không được âm.
* `costDate` bắt buộc.
* Mùa vụ phải thuộc về user hiện tại.

#### Response 201

```json
{
  "success": true,
  "message": "Cost created successfully.",
  "data": {
    "id": "cost_id",
    "category": "fertilizer",
    "amount": 1200000
  }
}
```

---

### 11.2 Get costs

```txt
GET /api/costs
```

#### Authentication

Yêu cầu JWT.

#### Query params

```txt
page=1
limit=10
cropSeasonId=season_id
category=fertilizer
fromDate=2026-01-01
toDate=2026-12-31
```

---

### 11.3 Get cost detail

```txt
GET /api/costs/:id
```

#### Authentication

Yêu cầu JWT.

---

### 11.4 Update cost

```txt
PUT /api/costs/:id
```

#### Authentication

Yêu cầu JWT.

#### Request body

```json
{
  "category": "fertilizer",
  "amount": 1500000,
  "description": "Cập nhật chi phí phân bón"
}
```

---

### 11.5 Delete cost

```txt
DELETE /api/costs/:id
```

#### Authentication

Yêu cầu JWT.

---

### 11.6 Get cost summary by season

```txt
GET /api/costs/summary/:cropSeasonId
```

#### Mục đích

Lấy tổng chi phí và phân bổ chi phí theo nhóm.

#### Authentication

Yêu cầu JWT.

#### Response 200

```json
{
  "success": true,
  "message": "Cost summary fetched successfully.",
  "data": {
    "cropSeasonId": "season_id",
    "totalCost": 16500000,
    "breakdown": [
      {
        "category": "fertilizer",
        "amount": 5500000
      },
      {
        "category": "labor",
        "amount": 4000000
      }
    ]
  }
}
```

---

## 12. Weather Alert APIs

### 12.1 Get weather for cultivation area

```txt
GET /api/weather/cultivation-area/:cultivationAreaId
```

#### Mục đích

Lấy dữ liệu thời tiết theo khu canh tác.

#### Authentication

Yêu cầu JWT.

#### Business rules

* Khu canh tác phải thuộc về user hiện tại.
* Backend gọi Weather API, frontend không gọi trực tiếp Weather API.

#### Response 200

```json
{
  "success": true,
  "message": "Weather fetched successfully.",
  "data": {
    "temperature": 32,
    "humidity": 80,
    "rainProbability": 75,
    "windSpeed": 18,
    "condition": "Rain",
    "recommendations": [
      "Khả năng mưa cao, không nên phun thuốc trong hôm nay.",
      "Độ ẩm cao, cần theo dõi nguy cơ nấm bệnh."
    ]
  }
}
```

---

### 12.2 Generate weather alerts

```txt
POST /api/weather/alerts/generate
```

#### Mục đích

Tạo cảnh báo nông vụ dựa trên dữ liệu thời tiết.

#### Authentication

Yêu cầu JWT.

#### Request body

```json
{
  "cultivationAreaId": "area_id",
  "cropSeasonId": "season_id"
}
```

#### Response 201

```json
{
  "success": true,
  "message": "Weather alerts generated successfully.",
  "data": [
    {
      "id": "alert_id",
      "alertType": "rain_risk",
      "severity": "medium",
      "title": "Khả năng mưa cao",
      "recommendation": "Không nên phun thuốc trong hôm nay."
    }
  ]
}
```

---

### 12.3 Get weather alerts

```txt
GET /api/weather/alerts
```

#### Authentication

Yêu cầu JWT.

#### Query params

```txt
page=1
limit=10
cultivationAreaId=area_id
cropSeasonId=season_id
severity=high
isRead=false
```

---

### 12.4 Mark alert as read

```txt
PATCH /api/weather/alerts/:id/read
```

#### Authentication

Yêu cầu JWT.

#### Response 200

```json
{
  "success": true,
  "message": "Weather alert marked as read.",
  "data": null
}
```

---

## 13. AI Diagnosis APIs

### 13.1 Create diagnosis

```txt
POST /api/diagnoses
```

#### Mục đích

Upload ảnh và mô tả triệu chứng để AI hỗ trợ chẩn đoán sâu bệnh.

#### Authentication

Yêu cầu JWT.

#### Content-Type

```txt
multipart/form-data
```

#### Request body

```json
{
  "cultivationAreaId": "area_id",
  "cropSeasonId": "season_id",
  "cropType": "sầu riêng",
  "symptomDescription": "Lá vàng, một số cây có dấu hiệu thối rễ"
}
```

File upload:

```txt
images[]
```

#### Validation

* `cropType` bắt buộc.
* Ít nhất một hình ảnh bắt buộc.
* File phải là ảnh.
* Kích thước file phải nằm trong giới hạn cho phép.
* Nếu có `cultivationAreaId` hoặc `cropSeasonId`, dữ liệu phải thuộc user hiện tại.

#### Response 201

```json
{
  "success": true,
  "message": "Diagnosis created successfully.",
  "data": {
    "id": "diagnosis_id",
    "cropType": "sầu riêng",
    "aiResult": {
      "suspectedIssue": "Có khả năng liên quan đến nấm hoặc úng nước",
      "severity": "medium",
      "possibleCauses": [
        "Độ ẩm đất cao",
        "Thoát nước kém",
        "Nấm gây hại vùng rễ"
      ],
      "recommendedActions": [
        "Kiểm tra độ ẩm đất",
        "Theo dõi vùng gốc cây",
        "Liên hệ kỹ thuật viên nếu bệnh lan rộng"
      ],
      "confidenceLevel": 70
    },
    "disclaimer": "Kết quả chẩn đoán từ AI chỉ mang tính tham khảo, không thay thế tư vấn từ chuyên gia nông nghiệp."
  }
}
```

#### Error cases

* Thiếu ảnh.
* Ảnh không hợp lệ.
* AI API lỗi.
* Dữ liệu không thuộc người dùng hiện tại.

---

### 13.2 Get diagnoses

```txt
GET /api/diagnoses
```

#### Authentication

Yêu cầu JWT.

#### Query params

```txt
page=1
limit=10
cropType=sầu riêng
cultivationAreaId=area_id
cropSeasonId=season_id
status=completed
```

---

### 13.3 Get diagnosis detail

```txt
GET /api/diagnoses/:id
```

#### Authentication

Yêu cầu JWT.

#### Business rules

* Chỉ chủ sở hữu được xem.

---

### 13.4 Delete diagnosis

```txt
DELETE /api/diagnoses/:id
```

#### Authentication

Yêu cầu JWT.

#### Business rules

* Chỉ chủ sở hữu được xóa.

---

## 14. Harvest APIs

### 14.1 Create harvest

```txt
POST /api/harvests
```

#### Mục đích

Ghi nhận thông tin thu hoạch.

#### Authentication

Yêu cầu JWT.

#### Request body

```json
{
  "cultivationAreaId": "area_id",
  "cropSeasonId": "season_id",
  "harvestDate": "2026-08-20",
  "quantity": 1200,
  "quantityUnit": "kg",
  "unitPrice": 50000,
  "buyerName": "Thương lái A",
  "note": "Đợt thu hoạch đầu tiên"
}
```

#### Business rules

* `quantity` không được âm.
* `unitPrice` không được âm.
* `totalRevenue = quantity * unitPrice`.
* Mùa vụ phải thuộc user hiện tại.

#### Response 201

```json
{
  "success": true,
  "message": "Harvest created successfully.",
  "data": {
    "id": "harvest_id",
    "quantity": 1200,
    "unitPrice": 50000,
    "totalRevenue": 60000000
  }
}
```

---

### 14.2 Get harvests

```txt
GET /api/harvests
```

#### Authentication

Yêu cầu JWT.

#### Query params

```txt
page=1
limit=10
cropSeasonId=season_id
cultivationAreaId=area_id
fromDate=2026-01-01
toDate=2026-12-31
```

---

### 14.3 Get harvest detail

```txt
GET /api/harvests/:id
```

#### Authentication

Yêu cầu JWT.

---

### 14.4 Update harvest

```txt
PUT /api/harvests/:id
```

#### Authentication

Yêu cầu JWT.

#### Request body

```json
{
  "quantity": 1500,
  "unitPrice": 52000,
  "note": "Cập nhật sản lượng"
}
```

---

### 14.5 Delete harvest

```txt
DELETE /api/harvests/:id
```

#### Authentication

Yêu cầu JWT.

---

### 14.6 Get harvest summary by season

```txt
GET /api/harvests/summary/:cropSeasonId
```

#### Mục đích

Lấy tổng sản lượng, tổng doanh thu và giá bán trung bình của mùa vụ.

#### Authentication

Yêu cầu JWT.

#### Response 200

```json
{
  "success": true,
  "message": "Harvest summary fetched successfully.",
  "data": {
    "cropSeasonId": "season_id",
    "totalQuantity": 1800,
    "quantityUnit": "kg",
    "totalRevenue": 90000000,
    "averageUnitPrice": 50000
  }
}
```

---

## 15. Season Report APIs

### 15.1 Generate season report

```txt
POST /api/reports/season/:cropSeasonId/generate
```

#### Mục đích

Tạo báo cáo cuối vụ dựa trên chi phí và thu hoạch.

#### Authentication

Yêu cầu JWT.

#### Business rules

* Mùa vụ phải thuộc user hiện tại.
* Tổng chi phí lấy từ `farming_costs`.
* Tổng doanh thu lấy từ `harvests`.
* Lợi nhuận = Tổng doanh thu - Tổng chi phí.

#### Response 201

```json
{
  "success": true,
  "message": "Season report generated successfully.",
  "data": {
    "id": "report_id",
    "cropSeasonId": "season_id",
    "totalCost": 16500000,
    "totalRevenue": 36000000,
    "profit": 19500000,
    "profitStatus": "profit"
  }
}
```

---

### 15.2 Get season report

```txt
GET /api/reports/season/:cropSeasonId
```

#### Authentication

Yêu cầu JWT.

#### Response 200

```json
{
  "success": true,
  "message": "Season report fetched successfully.",
  "data": {
    "cropSeasonId": "season_id",
    "totalCost": 16500000,
    "totalRevenue": 36000000,
    "profit": 19500000,
    "profitStatus": "profit",
    "costBreakdown": [],
    "harvestSummary": {}
  }
}
```

---

### 15.3 Export season report as Excel

```txt
GET /api/reports/season/:cropSeasonId/export/excel
```

#### Authentication

Yêu cầu JWT.

#### Response

Trả về file `.xlsx`.

#### Business rules

* Chỉ chủ sở hữu được export.
* File phải có tên dễ nhận biết.

Tên file đề xuất:

```txt
bao-cao-mua-vu-[cropSeasonId].xlsx
```

---

### 15.4 Export season report as PDF

```txt
GET /api/reports/season/:cropSeasonId/export/pdf
```

#### Authentication

Yêu cầu JWT.

#### Response

Trả về file `.pdf`.

Tên file đề xuất:

```txt
bao-cao-mua-vu-[cropSeasonId].pdf
```

---

## 16. Dashboard APIs

### 16.1 Farmer dashboard

```txt
GET /api/dashboard/farmer
```

#### Mục đích

Lấy dữ liệu tổng quan cho nông dân.

#### Authentication

Yêu cầu JWT.

#### Response 200

```json
{
  "success": true,
  "message": "Farmer dashboard fetched successfully.",
  "data": {
    "totalCultivationAreas": 4,
    "activeCropSeasons": 3,
    "currentTotalCost": 25000000,
    "recentWeatherAlerts": [],
    "recentDiaries": [],
    "diagnosisCount": 5,
    "latestProfitSummary": {
      "totalRevenue": 36000000,
      "totalCost": 16500000,
      "profit": 19500000
    },
    "costBreakdown": [],
    "profitBySeason": []
  }
}
```

---

### 16.2 Admin dashboard

```txt
GET /api/dashboard/admin
```

#### Authentication

Yêu cầu JWT.

#### Role

Admin.

#### Response 200

```json
{
  "success": true,
  "message": "Admin dashboard fetched successfully.",
  "data": {
    "totalUsers": 100,
    "totalCultivationAreas": 250,
    "totalCropSeasons": 300,
    "totalDiagnoses": 50
  }
}
```

---

## 17. Admin APIs

### 17.1 Get users

```txt
GET /api/admin/users
```

#### Authentication

Yêu cầu JWT.

#### Role

Admin.

#### Query params

```txt
page=1
limit=10
role=farmer
isActive=true
search=nguyen
```

---

### 17.2 Update user status

```txt
PATCH /api/admin/users/:id/status
```

#### Authentication

Yêu cầu JWT.

#### Role

Admin.

#### Request body

```json
{
  "isActive": false
}
```

#### Response 200

```json
{
  "success": true,
  "message": "User status updated successfully.",
  "data": {
    "id": "user_id",
    "isActive": false
  }
}
```

---

### 17.3 Create reference item

```txt
POST /api/admin/reference-items
```

#### Authentication

Yêu cầu JWT.

#### Role

Admin.

#### Request body

```json
{
  "type": "crop_type",
  "name": "Sầu riêng",
  "code": "durian",
  "description": "Cây ăn trái lâu năm"
}
```

---

### 17.4 Get reference items

```txt
GET /api/reference-items
```

#### Authentication

Có thể public hoặc yêu cầu JWT tùy triển khai.

#### Query params

```txt
type=crop_type
isActive=true
```

---

### 17.5 Update reference item

```txt
PUT /api/admin/reference-items/:id
```

#### Authentication

Yêu cầu JWT.

#### Role

Admin.

---

### 17.6 Disable reference item

```txt
PATCH /api/admin/reference-items/:id/disable
```

#### Authentication

Yêu cầu JWT.

#### Role

Admin.

---

## 18. Health Check API

### 18.1 Health check

```txt
GET /api/health
```

#### Mục đích

Kiểm tra backend còn hoạt động không.

#### Authentication

Không yêu cầu.

#### Response 200

```json
{
  "success": true,
  "message": "Nong Tro AI API is running.",
  "data": {
    "status": "ok",
    "timestamp": "2026-06-14T00:00:00.000Z"
  }
}
```

---

## 19. Quy tắc validate chung

### 19.1 Dữ liệu số không được âm

Các field sau không được âm:

* `areaSize`
* `treeCount`
* `costAmount`
* `amount`
* `quantity`
* `unitPrice`
* `totalRevenue`
* `totalCost`

Lưu ý:

* `profit` có thể âm vì dùng để thể hiện bị lỗ.

---

### 19.2 Dữ liệu ngày

* `startDate` không nên lớn hơn `actualEndDate`.
* `harvestDate` không nên nhỏ hơn `startDate` của mùa vụ.
* `costDate` nên nằm trong khoảng mùa vụ nếu có thể.
* `activityDate` nên nằm trong khoảng mùa vụ nếu có thể.

---

### 19.3 Quyền sở hữu dữ liệu

Với mọi resource của farmer, backend phải kiểm tra:

```txt
resource.ownerId === req.user.id
```

Áp dụng cho:

* CultivationArea
* CropSeason
* FarmingDiary
* FarmingCost
* WeatherAlert
* Diagnosis
* Harvest
* SeasonReport

---

## 20. Quy tắc bảo mật API

* Không trả password về frontend.
* Không trả API key về frontend.
* Không expose stack trace.
* Không tin `ownerId` từ frontend.
* Không cho user thường truy cập API admin.
* Không cho user sửa/xóa dữ liệu của user khác.
* Upload ảnh phải kiểm tra loại file và dung lượng.
* API gọi AI và Weather phải được thực hiện từ backend.

---

## 21. Manual API test plan tổng quát

Khi test API bằng Postman hoặc Thunder Client, cần kiểm tra:

1. Đăng ký tài khoản farmer.
2. Đăng nhập lấy JWT token.
3. Gọi API private không có token và xác nhận trả `401`.
4. Tạo khu canh tác.
5. Tạo mùa vụ cho khu canh tác.
6. Ghi nhật ký canh tác.
7. Tạo chi phí mùa vụ.
8. Ghi nhận thu hoạch.
9. Tạo báo cáo mùa vụ.
10. Kiểm tra công thức lời/lỗ.
11. Upload ảnh chẩn đoán AI.
12. Lấy cảnh báo thời tiết.
13. Kiểm tra user không xem/sửa/xóa dữ liệu của user khác.
14. Kiểm tra admin API chỉ admin dùng được.

---

## 22. Ghi chú cập nhật

Khi thêm hoặc thay đổi endpoint, cần cập nhật:

* docs/API_SPEC.md
* docs/DATABASE.md nếu có thay đổi dữ liệu
* docs/ARCHITECTURE.md nếu thay đổi luồng xử lý
* docs/CHANGELOG.md để ghi nhận thay đổi

Tài liệu này phải luôn được giữ đồng bộ với backend implementation.
