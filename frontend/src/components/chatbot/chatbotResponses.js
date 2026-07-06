export const getBotResponse = (message) => {
  const lowerMsg = message.toLowerCase();
  
  if (lowerMsg.includes('khu canh tác')) {
    return 'Để quản lý khu canh tác, bạn hãy vào menu "Khu canh tác". Tại đây, bạn có thể thêm tên khu, chọn loại cây trồng, nhập diện tích, vị trí và tọa độ cụ thể để dễ dàng quản lý.';
  }
  
  if (lowerMsg.includes('nhật ký')) {
    return 'Để ghi lại các hoạt động chăm sóc, bạn hãy vào "Nhật ký canh tác". Bạn có thể ghi chép các công việc hàng ngày như tưới nước, bón phân, làm cỏ, hay phun thuốc.';
  }
  
  if (lowerMsg.includes('báo cáo')) {
    return 'Trong phần "Báo cáo", bạn có thể xem tổng quan về chi phí, thông tin thu hoạch, doanh thu và tính toán lợi nhuận. Bạn cũng có thể xuất báo cáo ra file PDF để lưu trữ.';
  }
  
  if (lowerMsg.includes('chẩn đoán') || lowerMsg.includes('ảnh')) {
    return 'Để chẩn đoán vấn đề của cây, bạn hãy chụp 2–3 bức ảnh rõ nét, bao gồm: ảnh toàn cây, ảnh cận cảnh vùng bị bệnh và ảnh mặt dưới lá. Sau đó tải lên để hệ thống AI phân tích nhé.';
  }
  
  if (lowerMsg.includes('thời tiết') || lowerMsg.includes('mưa') || lowerMsg.includes('nhiệt độ')) {
    return 'Bạn có thể theo dõi thời tiết tại mục "Thời tiết" trên menu bên trái. Hệ thống sẽ lấy dữ liệu thời tiết theo tọa độ khu canh tác và đưa ra khuyến nghị canh tác phù hợp như: có nên phun thuốc, tưới nước hay cần đề phòng nấm bệnh.';
  }
  
  if (lowerMsg.includes('thu hoạch') || lowerMsg.includes('sản lượng') || lowerMsg.includes('doanh thu')) {
    return 'Để ghi nhận thu hoạch, bạn vào mục "Chi phí & Thu hoạch" → bấm "Ghi thu hoạch". Nhập sản lượng (kg), đơn giá bán, và hệ thống sẽ tự tính doanh thu. Dữ liệu thu hoạch sẽ được dùng để tính lợi nhuận trong báo cáo.';
  }
  
  if (lowerMsg.includes('hồ sơ') || lowerMsg.includes('tài khoản') || lowerMsg.includes('profile')) {
    return 'Bạn có thể xem thông tin tài khoản tại mục "Hồ sơ" trên menu. Trang hồ sơ hiển thị tên, email, vai trò và các thống kê tổng quan về canh tác của bạn.';
  }
  
  if (lowerMsg.includes('chi phí')) {
    return 'Bạn có thể ghi lại các khoản chi phí liên quan đến giống cây, phân bón, thuốc bảo vệ thực vật, nhân công, hệ thống tưới tiêu và các chi phí khác trong quá trình canh tác để dễ dàng theo dõi.';
  }
  
  return 'Tôi hiện hỗ trợ các nội dung về khu canh tác, chi phí, thu hoạch, nhật ký, thời tiết, chẩn đoán AI và báo cáo. Bạn có thể hỏi cụ thể hơn để tôi hỗ trợ tốt nhất nhé.';
};
