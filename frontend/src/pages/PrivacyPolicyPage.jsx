import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const CONTACT_EMAIL = 'ngotrunghai050920@gmail.com';

const contactLink = (
  <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-emerald-700 underline [overflow-wrap:anywhere]">
    {CONTACT_EMAIL}
  </a>
);

// Every statement here describes what the code does. Update this page when data handling changes.
const SECTIONS = [
  {
    title: '1. Dữ liệu chúng tôi lưu',
    items: [
      ['Tài khoản', 'họ tên, email, số điện thoại (không bắt buộc) và ảnh đại diện nếu bạn tải lên. Mật khẩu được lưu dưới dạng mã băm, không lưu mật khẩu gốc.'],
      ['Đăng nhập bằng Google', 'nếu bạn chọn cách này, chúng tôi nhận mã định danh tài khoản Google, email và tên hiển thị. Chúng tôi không nhận mật khẩu Google và không truy cập Gmail, Drive hay danh bạ của bạn.'],
      ['Hoạt động canh tác', 'khu canh tác, loại cây, diện tích, địa chỉ, tọa độ (nếu có), mùa vụ, nhật ký, chi phí, thu hoạch, ghi chú và ảnh bạn tải lên.'],
      ['Chẩn đoán cây trồng', 'ảnh, loại cây, mô tả triệu chứng và kết quả do AI trả về.'],
      ['Phản hồi', 'nội dung bạn gửi ở trang Hướng dẫn, email tài khoản và phần trả lời của quản trị viên.'],
      ['Thông tin kỹ thuật', 'địa chỉ IP được dùng tạm thời để hạn chế đăng nhập sai nhiều lần và chống lạm dụng. Máy chủ và nhà cung cấp hạ tầng có thể ghi nhật ký truy cập. Thao tác của quản trị viên được ghi lại kèm địa chỉ IP và loại trình duyệt của quản trị viên đó.'],
    ],
  },
  {
    title: '2. Mục đích sử dụng',
    items: [
      ['Cung cấp chức năng', 'đăng nhập, quản lý canh tác, tính chi phí và doanh thu, lập báo cáo, xem thời tiết và chẩn đoán cây trồng.'],
      ['Hỗ trợ và bảo vệ tài khoản', 'gửi email đặt lại mật khẩu, trả lời phản hồi, ngăn truy cập trái phép.'],
    ],
    after: 'Chúng tôi không bán dữ liệu và không dùng dữ liệu của bạn để quảng cáo. Website không gắn mã quảng cáo hay công cụ theo dõi hành vi.',
  },
  {
    title: '3. Vị trí thiết bị',
    text: 'Website chỉ lấy vị trí khi bạn bấm nút lấy vị trí và cho phép trên trình duyệt. Tọa độ được dùng để xem thời tiết, và được lưu cùng khu canh tác nếu bạn lưu vào khu đó. Bạn có thể từ chối và nhập địa chỉ bằng chữ.',
  },
  {
    title: '4. Dịch vụ bên thứ ba',
    intro: 'Một số chức năng cần gửi dữ liệu tới dịch vụ khác. Các dịch vụ này xử lý dữ liệu theo chính sách riêng của họ và máy chủ có thể đặt ngoài Việt Nam.',
    items: [
      ['Google Gemini', 'nhận ảnh, loại cây và mô tả triệu chứng khi bạn chẩn đoán; nhận câu hỏi và tối đa 10 tin nhắn gần nhất khi bạn dùng Trợ lý AI. Máy chủ của chúng tôi không lưu nội dung trò chuyện với Trợ lý AI.'],
      ['Google Sign-In', 'xác minh tài khoản khi bạn đăng nhập bằng Google. Nút đăng nhập được tải từ máy chủ của Google.'],
      ['Cloudinary', 'lưu ảnh bạn tải lên. Ảnh không hiển thị công khai trên website, nhưng người có đúng đường dẫn của ảnh vẫn mở được.'],
      ['OpenWeather', 'nhận tọa độ hoặc tên địa điểm để trả về thời tiết.'],
      ['OpenStreetMap (Nominatim)', 'nhận từ khóa khi bạn tìm địa điểm.'],
      ['Gmail', 'gửi email đặt lại mật khẩu.'],
      ['MongoDB Atlas, Vercel và máy chủ thuê', 'lưu trữ cơ sở dữ liệu và vận hành website.'],
    ],
    after: 'Vui lòng không đưa thông tin nhạy cảm, giấy tờ cá nhân hoặc ảnh có mặt người vào phần chẩn đoán và trò chuyện với AI.',
  },
  {
    title: '5. Dữ liệu trên thiết bị của bạn',
    text: 'Trình duyệt lưu phiên đăng nhập, thông tin hiển thị của tài khoản, địa điểm xem thời tiết gần nhất (có thể gồm tọa độ), các bản nháp chưa gửi kèm ảnh và những tệp cần thiết để website mở nhanh hơn. Đăng xuất sẽ xóa phiên đăng nhập nhưng không xóa bản nháp. Trên máy dùng chung, hãy bỏ bản nháp trước khi rời đi hoặc xóa dữ liệu trang web trong cài đặt trình duyệt.',
  },
  {
    title: '6. Ai xem được dữ liệu',
    text: 'Người dùng khác không xem được dữ liệu canh tác của bạn. Quản trị viên xem được thông tin tài khoản (họ tên, email, số điện thoại), thông tin khu canh tác (gồm vị trí, ghi chú, ảnh, tổng chi phí và doanh thu) và phản hồi để vận hành và hỗ trợ.',
  },
  {
    title: '7. Lưu trữ và xóa dữ liệu',
    items: [
      ['Khi bạn bấm Xóa', 'khu canh tác, mùa vụ, nhật ký, chi phí, thu hoạch hoặc kết quả chẩn đoán sẽ được ẩn khỏi tài khoản, nhưng bản ghi và ảnh kèm theo vẫn còn trong hệ thống.'],
      ['Thời gian lưu', 'hiện chưa có thời hạn xóa tự động. Dữ liệu được giữ cho đến khi được xóa thủ công theo yêu cầu.'],
      ['Ảnh', 'thông tin vị trí (GPS) gắn trong ảnh được loại bỏ khi tải lên. Ảnh tải lên trước khi có tính năng này có thể vẫn còn thông tin đó.'],
      ['Tài khoản', 'website chưa có chức năng tự xóa tài khoản. Bạn có thể gửi yêu cầu theo hướng dẫn bên dưới.'],
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:py-10 text-slate-800">
      <main className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-slate-100 p-5 sm:p-8">
        <Link to="/" className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-emerald-700 hover:text-emerald-600 transition-colors">
          <ArrowLeft size={18} />Về trang chính
        </Link>

        <header className="mt-2 mb-6 flex items-center gap-4">
          <img src="/logo-nth-icon.png" alt="" className="w-14 h-14 object-contain shrink-0" />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Chính sách quyền riêng tư</h1>
            <p className="text-sm text-slate-500 mt-1">Nông Trợ AI · Cập nhật ngày 26/12/2026</p>
          </div>
        </header>

        <p className="leading-relaxed">
          Nông Trợ AI là website hỗ trợ nông hộ quản lý canh tác, do Ngô Trung Hải phát triển. Trang này cho biết hệ thống
          lưu dữ liệu nào của bạn, dùng vào việc gì, gửi cho ai và cách yêu cầu chỉnh sửa hoặc xóa.
        </p>

        {SECTIONS.map(({ title, intro, items, text, after }) => (
          <section key={title} className="mt-8">
            <h2 className="text-lg font-bold text-slate-900 mb-3">{title}</h2>
            {intro && <p className="leading-relaxed mb-3">{intro}</p>}
            {text && <p className="leading-relaxed">{text}</p>}
            {items && (
              <ul className="list-disc pl-5 space-y-2 leading-relaxed marker:text-emerald-600">
                {items.map(([name, detail]) => (
                  <li key={name}><strong className="font-semibold text-slate-900">{name}:</strong> {detail}</li>
                ))}
              </ul>
            )}
            {after && <p className="leading-relaxed mt-3">{after}</p>}
          </section>
        ))}

        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900 mb-3">8. Yêu cầu chỉnh sửa hoặc xóa dữ liệu</h2>
          <p className="leading-relaxed">
            Bạn tự sửa được họ tên, số điện thoại và ảnh đại diện ở trang Hồ sơ, và sửa dữ liệu canh tác ở từng trang tương ứng.
            Với các yêu cầu khác, gồm xóa tài khoản hoặc xóa hẳn dữ liệu, hãy gửi email tới {contactLink}:
          </p>
          <ul className="list-disc pl-5 mt-3 space-y-2 leading-relaxed marker:text-emerald-600">
            <li>Gửi từ chính email đã đăng ký để chúng tôi xác nhận bạn là chủ tài khoản.</li>
            <li>Ghi rõ bạn muốn chỉnh sửa hay xóa, và dữ liệu nào.</li>
            <li>Không gửi mật khẩu trong email.</li>
          </ul>
          <p className="leading-relaxed mt-3">
            Yêu cầu được người phát triển xem xét và xử lý thủ công. Chúng tôi sẽ trả lời qua email về kết quả.
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-bold text-slate-900 mb-3">9. Thay đổi và liên hệ</h2>
          <p className="leading-relaxed">
            Khi cách xử lý dữ liệu thay đổi, nội dung và ngày cập nhật ở đầu trang này sẽ được sửa theo.
            Mọi câu hỏi về quyền riêng tư, vui lòng liên hệ Ngô Trung Hải qua {contactLink}.
          </p>
        </section>
      </main>
    </div>
  );
}
