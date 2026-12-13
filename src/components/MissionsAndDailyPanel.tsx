import React from 'react';
import { Award, CalendarCheck, CheckCircle2, Sparkles, Target } from 'lucide-react';
import type { AchievementItem, CompanyEventItem, MissionItem, UserProfile } from '../types/game.ts';

interface MissionsAndDailyPanelProps {
  user: UserProfile;
  missions: MissionItem[];
  events: CompanyEventItem[];
  achievements: AchievementItem[];
  busy: boolean;
  onClaimDaily: () => void;
  onClaimMission: (missionId: number) => void;
  onJoinEvent: (eventId: number) => void;
}

export const MissionsAndDailyPanel: React.FC<MissionsAndDailyPanelProps> = ({
  user,
  missions,
  events,
  achievements,
  busy,
  onClaimDaily,
  onClaimMission,
  onJoinEvent,
}) => {
  const currentCycleDay = ((user.loginStreak - 1) % 7) + 1;

  return (
    <div className="space-y-6">
      {/* Daily Login Streak */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-indigo-600" />
              Điểm danh & Phần thưởng hằng ngày
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Chuỗi đăng nhập hiện tại: <strong className="text-slate-900 font-mono">{user.loginStreak} ngày</strong> liên tiếp.
            </p>
          </div>

          <button
            type="button"
            disabled={busy || !user.canClaimDaily}
            onClick={onClaimDaily}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
              user.canClaimDaily
                ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            {user.canClaimDaily ? `Nhận thưởng hôm nay (+${user.dailyRewardCoins} Xu)` : 'Đã nhận thưởng hôm nay'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {user.dailySchedule.map((coins, index) => {
            const dayNum = index + 1;
            const isCurrent = dayNum === currentCycleDay;
            const isPast = dayNum < currentCycleDay || (isCurrent && !user.canClaimDaily);
            return (
              <div
                key={dayNum}
                className={`rounded-xl border p-3 text-center transition-colors ${
                  isCurrent && user.canClaimDaily
                    ? 'border-indigo-500 bg-indigo-50'
                    : isPast
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="text-xs font-medium text-slate-500">Ngày {dayNum}</div>
                <div className="font-mono tabular-nums font-bold text-base text-slate-900 mt-1">+{coins} Xu</div>
                <div className="text-[11px] mt-1 font-semibold">
                  {isPast ? (
                    <span className="text-emerald-700">Đã nhận</span>
                  ) : isCurrent ? (
                    <span className="text-indigo-700">Hôm nay</span>
                  ) : (
                    <span className="text-slate-400">Sắp tới</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Missions & Events 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-600" />
              Nhiệm vụ hằng ngày & Cột mốc
            </h2>
            <span className="text-xs text-slate-500">{missions.length} nhiệm vụ</span>
          </div>

          <div className="divide-y divide-slate-100">
            {missions.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target_value)) * 100));
              const canClaim = m.progress >= m.target_value && m.claimed === 0;
              return (
                <div key={m.id} className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-slate-900">{m.title}</h3>
                      <span className="text-xs text-slate-500">
                        · {m.is_daily ? 'Hằng ngày' : 'Cột mốc'} · +{m.reward_coins} Xu · +{m.reward_xp} XP
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{m.description}</p>
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${m.claimed ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-slate-600">
                        {Math.min(m.progress, m.target_value)}/{m.target_value}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {m.claimed ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 px-3 py-2">
                        <CheckCircle2 className="w-4 h-4" />
                        Đã nhận
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !canClaim}
                        onClick={() => onClaimMission(m.id)}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                          canClaim
                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                            : 'bg-slate-100 text-slate-400'
                        }`}
                      >
                        {canClaim ? 'Nhận thưởng' : 'Chưa xong'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Company Events */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Sự kiện toàn công ty
            </h2>
            {events.length === 0 ? (
              <p className="text-sm text-slate-500">Hiện chưa có sự kiện nào đang diễn ra.</p>
            ) : (
              <div className="space-y-3">
                {events.map((ev) => (
                  <div key={ev.id} className="border border-slate-200 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{ev.title}</h3>
                      <span className="font-mono tabular-nums text-xs font-bold text-amber-700 shrink-0">
                        +{ev.reward_coins} Xu
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{ev.description}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs text-slate-400">
                        Kết thúc {new Date(ev.ends_at).toLocaleDateString('vi-VN')}
                      </span>
                      {ev.joined ? (
                        <span className="text-xs font-semibold text-emerald-700">Đã tham gia</span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onJoinEvent(ev.id)}
                          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Tham gia ngay
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Achievements */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-600" />
              Thành tích đạt được
            </h2>
            {achievements.length === 0 ? (
              <p className="text-xs text-slate-500">Hãy chăm sóc thú cưng để mở khóa các danh hiệu đầu tiên.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {achievements.map((a) => (
                  <li key={a.id} className="py-2.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{a.title}</span>
                    <span className="text-slate-400">{new Date(a.unlocked_at).toLocaleDateString('vi-VN')}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
