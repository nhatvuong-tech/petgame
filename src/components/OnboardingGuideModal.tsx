import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Film, Home, Sparkles } from 'lucide-react';
import {
  GROWTH_STAGE_META,
  ROOMS_META,
  SPECIES_META,
  type GrowthStage,
  type PetData,
  type RoomId,
} from '../types/game.ts';
import { PetSprite } from './PetSprite.tsx';

interface OnboardingGuideModalProps {
  characterName: string;
  pet: PetData;
  onReplayMovie?: () => void;
  onComplete: () => Promise<void>;
}

export const OnboardingGuideModal: React.FC<OnboardingGuideModalProps> = ({
  characterName,
  pet,
  onReplayMovie,
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [closing, setClosing] = useState(false);
  const currentStage: GrowthStage = pet.growthStage || 'baby';

  const handleFinish = async () => {
    setClosing(true);
    try {
      await onComplete();
    } finally {
      setClosing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl overflow-hidden shadow-xl">
        {/* Progress Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <span className="text-sm font-bold text-slate-900">
              Chào mừng {characterName} đến với My Little Companion
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-500">Bước {step}/3</span>
        </div>

        <div className="p-6 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-5 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                <div className="shrink-0">
                  <PetSprite
                    species={pet.species}
                    status={pet.status}
                    animMode="play"
                    growthStage={currentStage}
                    size={128}
                  />
                </div>
                <div className="space-y-1.5 text-center sm:text-left">
                  <div className="text-xs font-semibold text-indigo-700">
                    Người bạn đồng hành của bạn · {SPECIES_META[pet.species].label}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Xin chào! Mình là {pet.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Hiện tại {pet.name} đang ở giai đoạn <strong>{GROWTH_STAGE_META[currentStage].label}</strong>. Các chỉ số sinh tồn của bé sẽ thay đổi theo thời gian thực ngay cả khi bạn đóng trình duyệt.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="border border-slate-200 rounded-xl p-3">
                  <div className="font-bold text-slate-900">1. Mỗi phòng một chức năng</div>
                  <p className="text-slate-600 mt-1">
                    <strong>Phòng Ngủ:</strong> Đi ngủ & chữa bệnh · <strong>Lounge:</strong> Cho ăn · <strong>Khu Vườn:</strong> Chơi & biểu diễn · <strong>Spa:</strong> Tắm rửa.
                  </p>
                </div>
                <div className="border border-slate-200 rounded-xl p-3">
                  <div className="font-bold text-slate-900">2. Tăng từng thanh chỉ số</div>
                  <p className="text-slate-600 mt-1">
                    Ngay dưới mỗi thanh chỉ số đều có gợi ý cách tăng và nút <strong>Đến phòng →</strong> chỉ với 1 lần bấm.
                  </p>
                </div>
                <div className="border border-slate-200 rounded-xl p-3">
                  <div className="font-bold text-slate-900">3. Combo thưởng ngày</div>
                  <p className="text-slate-600 mt-1">
                    Ghé đủ 3 phòng <em>Lounge (Ăn) + Vườn (Chơi) + Spa (Tắm)</em> trong ngày để nhận ngay <strong>+30 Xu</strong>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Vòng đời lớn lên của {pet.name}</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Khi bạn cho ăn, vui chơi, tắm rửa và hoàn thành nhiệm vụ, bé sẽ tích lũy XP để lên cấp và lớn dần qua 4 giai đoạn rõ rệt:
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(['baby', 'junior', 'adult', 'master'] as GrowthStage[]).map((stage) => {
                  const meta = GROWTH_STAGE_META[stage];
                  const isCurrent = stage === currentStage;
                  return (
                    <div
                      key={stage}
                      className={`rounded-2xl border p-3 text-center flex flex-col items-center justify-between ${
                        isCurrent ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <PetSprite
                        species={pet.species}
                        status="healthy"
                        animMode="idle"
                        growthStage={stage}
                        size={86}
                      />
                      <div className="mt-1">
                        <div className="text-xs font-bold text-slate-900">{meta.label}</div>
                        <div className="text-[11px] font-mono text-indigo-700 font-semibold">{meta.levelRange}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-slate-500">
                Mỗi lần tiến hóa sang giai đoạn mới, bạn nhận thêm thưởng <strong>+40 Xu</strong> và huy hiệu cột mốc đặc biệt!
              </p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Home className="w-5 h-5 text-indigo-600" />
                  Hệ thống 4 Căn phòng chuyên biệt
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Bạn có thể chuyển đổi tự do giữa 4 căn phòng ngay phía trên sân khấu thú cưng. Mỗi phòng mang lại phần thưởng cộng thêm riêng:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(Object.keys(ROOMS_META) as RoomId[]).map((roomId) => {
                  const r = ROOMS_META[roomId];
                  return (
                    <div key={roomId} className="border border-slate-200 rounded-xl overflow-hidden flex items-center gap-3 p-2.5 bg-slate-50/60">
                      <img
                        src={r.dayImg}
                        alt={r.name}
                        referrerPolicy="no-referrer"
                        className="w-20 h-14 object-cover rounded-lg shrink-0 border border-slate-200"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {r.name} · {r.roleTitle}
                        </div>
                        <div className="text-[11px] text-indigo-700 font-medium mt-0.5">{r.bonusLabel}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={closing}
              onClick={handleFinish}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Bỏ qua hướng dẫn
            </button>
            {onReplayMovie && (
              <button
                type="button"
                onClick={onReplayMovie}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                <Film className="w-3.5 h-3.5" />
                <span>Xem lại phim chào đời</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Quay lại
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                Tiếp theo
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={closing}
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {closing ? 'Đang vào phòng...' : 'Bắt đầu chăm sóc bé'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
