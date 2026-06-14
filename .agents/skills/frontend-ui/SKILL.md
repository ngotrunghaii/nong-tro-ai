---

name: frontend-ui
description: Use this skill when designing or implementing frontend UI for the Nông Trợ AI graduation thesis project.
---------------------------------------------------------------------------------------------------------------------

# Frontend UI Skill - Nông Trợ AI

## Goal

Design and implement clean, modern, practical, and farmer-friendly user interfaces for the project:

"Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng"

The UI must look professional enough for a graduation thesis defense while staying simple enough for real farming households to understand.

---

## Required Context

Before designing or implementing UI, always read:

* .agents/rules/GEMINI.md
* docs/PRD.md
* docs/ARCHITECTURE.md
* docs/API_SPEC.md
* docs/UI_DESIGN.md
* docs/CHANGELOG.md

If docs/UI_DESIGN.md is empty, follow this skill as the temporary UI guideline and mention that UI_DESIGN.md should be updated later.

---

## Target Users

Primary users are Vietnamese farming households managing multiple crops such as:

* Mì / sắn
* Lúa
* Bắp
* Sầu riêng
* Other similar crops

Assume users may not be highly technical. The UI should prioritize clarity, simple wording, and obvious actions.

---

## UI Design Principles

Follow these principles:

1. Clarity first, decoration second.
2. Use simple Vietnamese labels for user-facing text.
3. Keep screens focused on one main purpose.
4. Avoid unnecessary animations and visual effects.
5. Avoid overly complex dashboards.
6. Use consistent spacing, typography, and button styles.
7. Make important actions easy to find.
8. Always show loading, empty, error, and success states.
9. Use modern layout but keep it familiar and easy to understand.
10. Make forms clear, with helpful validation messages.
11. Prioritize desktop layout first, but keep responsive design reasonable.
12. The interface must be explainable during thesis defense.

---

## Visual Direction

Use a clean agriculture-inspired visual style.

Recommended direction:

* Primary color: green or emerald
* Supporting colors: neutral gray, white, light green
* Warning color: yellow/orange
* Danger color: red
* Success color: green
* Background: soft neutral or very light green
* Cards: clean, rounded, subtle border or shadow
* Typography: readable and simple

Avoid:

* Heavy gradients
* Too much purple/blue AI-style design
* Overly dark interfaces for main farmer screens
* Too many glassmorphism effects
* Excessive shadows
* Too many icons without meaning
* Layouts that look like generic SaaS templates without farming context

---

## Layout Rules

### Public pages

For public pages such as landing page or login page:

* Use clear headline.
* Explain what the system does in simple language.
* Show the main benefits:

  * Quản lý khu canh tác
  * Ghi nhật ký canh tác
  * Theo dõi chi phí
  * Cảnh báo thời tiết
  * AI hỗ trợ sâu bệnh
  * Báo cáo lời/lỗ cuối vụ
* Use one clear primary call-to-action.

### Authenticated layout

For logged-in users:

* Use sidebar or top navigation.
* Main navigation should include:

  * Tổng quan
  * Khu canh tác
  * Mùa vụ
  * Nhật ký
  * Chi phí
  * Thời tiết
  * Chẩn đoán AI
  * Thu hoạch
  * Báo cáo
  * Cài đặt
* Admin navigation should be separated from farmer navigation.

### Dashboard layout

Dashboard should show practical farming information, not just decoration.

Recommended dashboard cards:

* Tổng khu canh tác
* Mùa vụ đang theo dõi
* Tổng chi phí hiện tại
* Công việc cần chú ý
* Cảnh báo thời tiết
* Số lần ghi nhận sâu bệnh
* Doanh thu / lợi nhuận gần nhất

Dashboard should also include:

* Recent farming diary entries
* Upcoming tasks or alerts
* Cost breakdown chart
* Profit/loss summary if data exists

---

## Component Rules

Create reusable components only when there is real reuse.

Useful shared components may include:

* Button
* Input
* Select
* Textarea
* Card
* Modal
* Badge
* Alert
* Table
* EmptyState
* LoadingSpinner
* PageHeader
* StatCard
* FormField

Do not over-engineer a design system too early.

---

## Form Design Rules

Forms are important because farmers will input real cultivation data.

Every form should include:

* Clear title
* Short description if needed
* Required field indicators
* Simple Vietnamese labels
* Placeholder examples
* Validation messages
* Submit button
* Cancel/back button when appropriate
* Success message after saving
* Error message if save fails

Example labels:

* Tên khu canh tác
* Loại cây trồng
* Diện tích
* Đơn vị diện tích
* Ngày bắt đầu
* Giai đoạn hiện tại
* Ghi chú
* Chi phí
* Loại chi phí
* Sản lượng thu hoạch
* Giá bán

Avoid technical labels such as:

* cropType
* ownerId
* seasonId
* payload
* request body

Technical names should stay in code, not in the UI.

---

## Table and List Rules

For data lists such as cultivation areas, diaries, costs, and harvests:

* Show important columns only.
* Provide search/filter when useful.
* Provide clear action buttons:

  * Xem
  * Sửa
  * Xóa
* Confirm before destructive actions.
* Show empty state when no data exists.
* Show loading state while fetching data.
* Show error state if API fails.

Example empty state:

"Chưa có khu canh tác nào. Hãy tạo khu đầu tiên để bắt đầu quản lý mùa vụ."

---

## Farming-Specific UI Rules

The UI must reflect real farming workflows.

### Cultivation area page

Should show:

* Crop type
* Area size or number of trees
* Location
* Current stage
* Active season
* Latest diary entry
* Warning badge if attention is needed

### Farming diary page

Should support activity types:

* Tưới nước
* Bón phân
* Phun thuốc
* Làm cỏ
* Kiểm tra sâu bệnh
* Thu hoạch
* Khác

### Cost page

Should show cost categories:

* Giống cây / hạt giống
* Phân bón
* Thuốc bảo vệ thực vật
* Nhân công
* Máy móc
* Tưới tiêu
* Vận chuyển
* Chi phí khác

### Weather alert page

Should not only display weather numbers.

It should show farming recommendations such as:

* Không nên phun thuốc khi khả năng mưa cao.
* Hạn chế phun thuốc khi gió mạnh.
* Kiểm tra nguy cơ nấm bệnh khi độ ẩm cao.
* Kiểm tra thiếu nước khi nắng nóng kéo dài.

### AI diagnosis page

Should include:

* Image upload area
* Crop type selection
* Symptom description
* Diagnosis result card
* Severity badge
* Recommended actions
* Disclaimer

Always show this disclaimer:

"Kết quả chẩn đoán từ AI chỉ mang tính tham khảo, không thay thế tư vấn từ chuyên gia nông nghiệp."

### Harvest and report page

Should clearly show:

* Total cost
* Total revenue
* Profit or loss
* Harvest quantity
* Average selling price
* Export Excel button
* Export PDF button

---

## Accessibility and Usability Rules

The UI should be easy to use for non-technical users.

Always:

* Use readable font sizes.
* Use enough contrast.
* Make buttons large enough to click.
* Avoid tiny icons as the only action.
* Use clear error messages.
* Keep forms not too long when possible.
* Group related fields together.
* Avoid too much text on one screen.

---

## Frontend Implementation Rules

Use:

* React functional components
* React hooks
* React Router
* Tailwind CSS
* Axios for API calls
* Recharts for charts if needed

Keep frontend structure aligned with docs/ARCHITECTURE.md.

Suggested structure:

* src/pages
* src/components
* src/features
* src/services
* src/hooks
* src/utils
* src/layouts
* src/routes

Do not create unnecessary folders before they are needed.

---

## UI State Requirements

Every API-driven page must handle:

1. Loading state
2. Empty state
3. Error state
4. Success state
5. Validation state

Example:

* Loading: "Đang tải dữ liệu..."
* Empty: "Chưa có dữ liệu."
* Error: "Không thể tải dữ liệu. Vui lòng thử lại."
* Success: "Lưu thông tin thành công."
* Validation: "Vui lòng nhập tên khu canh tác."

---

## Output Format

When designing or implementing UI, return:

# Frontend UI Plan: [Screen or Feature Name]

## 1. Screen Purpose

## 2. Target User

## 3. Main Information Displayed

## 4. Main User Actions

## 5. Components Needed

## 6. UI States

## 7. Validation Rules

## 8. Files to Create or Modify

## 9. Manual UI Test Steps

## 10. Suggested Git Commit Message

---

## Important Rules

* Do not make UI beautiful but meaningless.
* Do not create generic dashboards without farming logic.
* Do not use technical field names in user-facing text.
* Do not overload pages with too many features.
* Do not add marketplace, payment, delivery, or social features.
* Keep the UI modern, simple, and suitable for a graduation thesis.
* Always make sure the user can explain the screen during thesis defense.
