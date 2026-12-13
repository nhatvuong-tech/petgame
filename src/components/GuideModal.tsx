import React, { useState } from 'react';
import { BookOpen, Coins, HeartPulse, Sparkles, Users, X } from 'lucide-react';

interface GuideModalProps {
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<'basics' | 'care' | 'rewards' | 'social'>('basics');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Hướng dẫn chơi My Little Companion</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hướng dẫn"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {(
            [
              ['basics', 'Chỉ số & Cơ chế'],
              ['care', 'Chăm sóc & Sinh tồn'],
              ['rewards', 'Mini-game & Kiếm Xu'],
              ['social', 'Đồng nghiệp & Xếp hạng'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm text-slate-700 leading-relaxed">
          {tab === 'basics' && (
            <div className="space-y-4">
              <p>
                Mỗi nhân viên sở hữu một người bạn đồng hành riêng tại bàn làm việc. Các chỉ số của bé thay đổi theo <strong>thời gian thực trên máy chủ</strong> ngay cả khi bạn đăng xuất.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ['Độ no (Hunger)', 'Cách tăng: Chuyển sang Góc Lounge Công Sở và chọn thức ăn trong kho để cho bé ăn.'],
                  ['Vui vẻ (Happiness)', 'Cách tăng: Sang Khu Vườn Sân Chơi để chơi Mini-game Hứng Sao, Lật Thẻ, dùng đồ chơi hoặc biểu diễn.'],
                  ['Năng lượng (Energy)', 'Cách tăng: Về Phòng Ngủ Ấm Áp, tắt đèn (hoặc bấm vào giường) cho bé ngủ hồi +22%/giờ.'],
                  ['Vệ sinh (Hygiene)', 'Cách tăng: Sang Phòng Tắm & Spa để tắm bọt thư giãn (+50 Vệ sinh & +12 Xu).'],
                  ['Sức khỏe (Health)', 'Cách tăng: Dùng Vitamin/Si-rô tại Tủ thuốc Phòng Ngủ hoặc Spa, kết hợp giữ Độ no & Vệ sinh cao.'],
                  ['Thân thiết (Affection)', 'Cách tăng: Nhấn trực tiếp vào bé để vuốt ve, cho ăn ở Lounge, biểu diễn tại Vườn hoặc tặng quà.'],
                ].map(([title, desc]) => (
                  <div key={title} className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70">
                    <div className="font-bold text-slate-900 text-xs">{title}</div>
                    <p className="text-xs text-slate-600 mt-1">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'care' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <HeartPulse className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-slate-900">Chức năng riêng của 4 Căn phòng & Vòng đời lớn lên</h3>
                  <ul className="list-disc pl-5 mt-2 space-y-1.5 text-xs sm:text-sm text-slate-600">
                    <li>
                      <strong>Phòng Ngủ Ấm Áp (Nghỉ ngơi & Y tế):</strong> Bấm tắt đèn hoặc chạm vào giường để cho bé đi ngủ hồi Năng lượng; mở Tủ thuốc để chữa bệnh và hồi sinh bằng Lông Phượng Hoàng.
                    </li>
                    <li>
                      <strong>Góc Lounge Công Sở (Ăn uống):</strong> Bày thức ăn từ kho lên bàn ăn để cho bé ăn tăng Độ no, nhận thêm +4 XP và +3 Thân thiết thưởng Lounge.
                    </li>
                    <li>
                      <strong>Khu Vườn Sân Chơi (Vui chơi):</strong> Chơi 2 mini-game, dùng đồ chơi và huấn luyện biểu diễn để tăng Vui vẻ (+6 Vui vẻ & +5 XP thưởng Sân Vườn).
                    </li>
                    <li>
                      <strong>Phòng Tắm & Spa (Vệ sinh & Dưỡng sức):</strong> Tắm bọt Spa (+50 Vệ sinh, +9 Vui vẻ, +12 Xu) và dùng thuốc dưỡng sức khi cần.
                    </li>
                    <li>
                      <strong>Vòng đời 4 giai đoạn:</strong> Bé lớn dần qua <em>Sơ sinh (Lv.1–2) → Thiếu niên (Lv.3–5) → Trưởng thành (Lv.6–9) → Huyền thoại (Lv.10+)</em>, nhận thưởng <strong>+40 Xu</strong> và huy hiệu mỗi lần tiến hóa.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {tab === 'rewards' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Coins className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-slate-900">Bí quyết kiếm Xu và làm đẹp căn phòng</h3>
                  <ul className="list-disc pl-5 mt-2 space-y-1.5 text-xs sm:text-sm text-slate-600">
                    <li>
                      <strong>2 Mini-game giải trí:</strong> Chọn <em>Vui chơi</em> để thử sức với <strong>Hứng Sao</strong> (phản xạ) hoặc <strong>Lật Thẻ Đồng Hành</strong> (trí nhớ) để nhận tới +44 Xu/lượt.
                    </li>
                    <li>
                      <strong>Biểu diễn tài năng:</strong> Nhấn <em>Biểu diễn</em> để bé xoay vòng, vẫy tay hoặc hát vang — nhận ngay XP và Xu.
                    </li>
                    <li>
                      <strong>Hộp quà may mắn trong phòng:</strong> Thỉnh thoảng sẽ có hộp quà phát sáng bay ngang căn phòng — nhấn nhanh để mở quà bất ngờ!
                    </li>
                    <li>
                      <strong>Combo Chăm Sóc Hoàn Hảo:</strong> Hoàn thành cả 3 hoạt động <em>Cho ăn + Vui chơi + Tắm rửa</em> trong cùng ngày để nhận thưởng nóng <strong>+30 Xu & +25 Điểm chăm sóc</strong>.
                    </li>
                    <li>
                      <strong>Trang bị & Trang trí:</strong> Mua Mũ, Kính, Khăn quàng, Nệm ngủ và Cây cảnh trong Cửa hàng rồi vào Kho đồ để trang bị trực tiếp lên bé và căn phòng.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {tab === 'social' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-slate-900">Kết nối đồng nghiệp & Sự kiện công ty</h3>
                  <ul className="list-disc pl-5 mt-2 space-y-1.5 text-xs sm:text-sm text-slate-600">
                    <li>
                      <strong>Thăm phòng đồng nghiệp:</strong> Vào mục <em>Đồng nghiệp</em> để ngắm phòng và phong cách trang trí thú cưng của các phòng ban khác.
                    </li>
                    <li>
                      <strong>Gửi quà khích lệ:</strong> Mỗi ngày bạn có thể tặng quà cho từng đồng nghiệp (+15 Xu cho bé của bạn ấy, +8 Xu và +10 Điểm chăm sóc cho bạn). Mọi tương tác đều tích cực và an toàn.
                    </li>
                    <li>
                      <strong>Đua top Bảng xếp hạng & Sự kiện:</strong> Duy trì chuỗi đăng nhập 7 ngày, hoàn thành Nhiệm vụ và tham gia Sự kiện công ty để tăng hạng Điểm chăm sóc.
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            Mẹo: Giữ Sức khỏe trên 80% để hoàn thành nhiệm vụ hằng ngày.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            Đã hiểu, bắt đầu chơi
          </button>
        </div>
      </div>
    </div>
  );
};
