# Hướng dẫn Thiết kế UI/UX (UI/UX Guide)

Tài liệu này ghi rõ các nguyên tắc thiết kế giao diện và trải nghiệm người dùng của Nông Trợ AI.

## 1. Tone màu & Cảm giác (Vibe)
- **Màu chủ đạo**: Xanh lá cây (Emerald) kết hợp Trắng và Kem (Amber-50).
- **Cảm giác mang lại**: Sạch sẽ (Clean), Thân thiện, Chuyên nghiệp và Mang hơi hướng thiên nhiên/nông nghiệp.
- **Phong cách**: Sử dụng Card bo tròn góc (`rounded-2xl`, `rounded-3xl`), border mỏng nhẹ (`border-slate-200`), và đổ bóng rất nhẹ (`shadow-sm`). Hạn chế màu gắt, gradient lòe loẹt.

## 2. Đối tượng người dùng
- Nông dân, chủ trang trại, hoặc kỹ thuật viên quản lý khu vực canh tác.
- Ưu tiên sự trực quan, không dùng từ ngữ tiếng Anh kỹ thuật (trừ các chuẩn web mặc định), sử dụng icon to rõ (Lucide-react).

## 3. Quy tắc Layout
- **Sidebar**: Chứa menu chính. Luôn hiển thị trạng thái `Active` nổi bật (Nền xanh nhạt, text xanh đậm).
- **Topbar**: Gọn gàng, cố định (sticky), chứa nút Đăng xuất và thông tin Avatar.
- **Main Content**: Chứa nội dung trang, thường giới hạn `max-w-6xl` hoặc `7xl` và tự động căn giữa để đảm bảo không bị quá dàn trải trên màn hình siêu rộng.

## 4. Quy tắc Thành phần (Components)
- **Form / Modal**: Rõ ràng, có viền phân cách, chia nhóm logic bằng khoảng cách (spacing) hợp lý. Input có focus ring màu xanh.
- **Table**: Gọn gàng, tiêu đề cột có màu nền nhạt, có nút hành động (Sửa/Xóa) thân thiện khi hover.
- **Badge**: Sử dụng màu sắc tương ứng trạng thái (Đỏ: Cảnh báo/Lỗi, Xanh lá: Tốt/Bình thường, Vàng: Chú ý).

## 5. Quy tắc Trạng thái (States)
- **Loading State**: Sử dụng Spinner (`Loader2` quay tròn) hoặc Skeleton (hiệu ứng nhấp nháy khung xương) thay vì màn hình trắng.
- **Empty State**: Luôn có hình minh họa nhỏ, thông báo "Chưa có dữ liệu" và nút Kêu gọi hành động (CTA) như "Thêm mới ngay". Tuyệt đối không để một bảng trống trơn.
- **Error State**: Banner báo lỗi thân thiện, không bao giờ in stack trace code ra màn hình cho người dùng thấy.

## 6. Quy tắc Xử lý Dữ liệu trên UI
- **Tuyệt đối KHÔNG** hiển thị chữ `undefined`, `null`, hoặc `NaN` trên giao diện.
- Luôn có dữ liệu dự phòng (Fallback): Dùng toán tử `|| 0`, `|| '---'`, hoặc hiển thị "Chưa cập nhật".

## 7. Quy tắc Việt hóa Thuật ngữ (Mapping)
Dữ liệu lưu trong CSDL là tiếng Anh (Enum), khi hiển thị lên giao diện phải Map sang tiếng Việt:
- **Cây trồng**: `rice` → Lúa, `cassava` → Mì / Sắn, `corn` → Bắp, `durian` → Sầu riêng.
- **Hoạt động**: `fertilizing` → Bón phân, `weeding` → Làm cỏ, `watering` → Tưới nước, `pest_control` → Phun thuốc, `harvesting` → Thu hoạch.
- **Chi phí**: `seed` → Giống, `fertilizer` → Phân bón, `pesticide` → Thuốc BVTV.
