import React, { useEffect, useState } from 'react';
import { DoorOpen, Gift, Send, Trophy, Users, X } from 'lucide-react';
import { GROWTH_STAGE_META, ROOMS_META, SPECIES_META, STATUS_META, type ColleagueSummary, type PetData } from '../types/game.ts';
import { apiRequest } from '../utils/api.ts';
import { ItemArtwork } from './ItemArtwork.tsx';
import { PetSprite } from './PetSprite.tsx';

interface SocialHubProps {
  onGiftSent: (feedback: string) => void;
}

interface RoomVisitData {
  colleague: {
    id: number;
    character_name: string;
    department: string;
    care_score: number;
    login_streak: number;
  };
  pet: PetData;
  recentGifts: Array<{
    id: number;
    message: string;
    coins_gift: number;
    created_at: number;
    from_name: string;
  }>;
}

export const SocialHub: React.FC<SocialHubProps> = ({ onGiftSent }) => {
  const [tab, setTab] = useState<'directory' | 'leaderboard'>('directory');
  const [colleagues, setColleagues] = useState<ColleagueSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visitingRoom, setVisitingRoom] = useState<RoomVisitData | null>(null);
  const [giftMessage, setGiftMessage] = useState('Chúc bé luôn khỏe mạnh và vui vẻ nhé!');
  const [sendingGift, setSendingGift] = useState(false);

  const loadColleagues = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ colleagues: ColleagueSummary[] }>('/api/social/colleagues');
      setColleagues(data.colleagues);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách đồng nghiệp.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadColleagues();
  }, []);

  const openRoom = async (userId: number) => {
    try {
      const data = await apiRequest<RoomVisitData>(`/api/social/colleagues/${userId}/room`);
      setVisitingRoom(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể mở phòng đồng nghiệp.');
    }
  };

  const handleSendGift = async (userId: number) => {
    setSendingGift(true);
    setError(null);
    try {
      const res = await apiRequest<{ feedback: string }>(`/api/social/colleagues/${userId}/gift`, {
        method: 'POST',
        body: JSON.stringify({ message: giftMessage }),
      });
      onGiftSent(res.feedback);
      await loadColleagues();
      if (visitingRoom && visitingRoom.colleague.id === userId) {
        await openRoom(userId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi quà.');
    } finally {
      setSendingGift(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            Đồng nghiệp & Bảng xếp hạng
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ghé thăm phòng thú cưng của đồng nghiệp, gửi quà động viên và thi đua điểm chăm sóc.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setTab('directory')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'directory' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Phòng đồng nghiệp
          </button>
          <button
            type="button"
            onClick={() => setTab('leaderboard')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'leaderboard' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bảng xếp hạng
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          Đang tải dữ liệu đồng nghiệp...
        </div>
      ) : tab === 'directory' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {colleagues.map((col) => {
            const st = STATUS_META[col.status];
            return (
              <div key={col.user_id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-1.5 shrink-0">
                    <PetSprite
                      species={col.species}
                      status={col.status}
                      animMode={col.is_sleeping ? 'sleep' : 'idle'}
                      growthStage={col.growthStage || 'baby'}
                      equippedHat={col.equipped_hat}
                      equippedAccessory={col.equipped_accessory}
                      size={76}
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {col.pet_name} {col.isMe ? '(Của bạn)' : ''}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">
                      {col.character_name} · {col.department}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Cấp {col.level} · <span className={`font-semibold ${st.colorClass}`}>{st.label}</span>
                    </p>
                    <p className="text-xs font-mono tabular-nums text-indigo-700 font-semibold mt-1">
                      Điểm chăm sóc: {col.care_score}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openRoom(col.user_id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                  >
                    <DoorOpen className="w-3.5 h-3.5" />
                    Thăm phòng
                  </button>
                  {!col.isMe && (
                    <button
                      type="button"
                      disabled={col.giftedToday || sendingGift}
                      onClick={() => handleSendGift(col.user_id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                        col.giftedToday
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      }`}
                    >
                      <Gift className="w-3.5 h-3.5" />
                      {col.giftedToday ? 'Đã tặng hôm nay' : 'Tặng quà'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-slate-900">Bảng xếp hạng chăm sóc thú cưng tốt nhất</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold">Hạng</th>
                  <th className="py-3 px-4 font-semibold">Nhân viên</th>
                  <th className="py-3 px-4 font-semibold">Phòng ban</th>
                  <th className="py-3 px-4 font-semibold">Thú cưng</th>
                  <th className="py-3 px-4 font-semibold">Cấp độ</th>
                  <th className="py-3 px-4 font-semibold">Sức khỏe</th>
                  <th className="py-3 px-4 font-semibold text-right">Điểm chăm sóc</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {colleagues.map((col, idx) => (
                  <tr key={col.user_id} className={col.isMe ? 'bg-indigo-50/40' : ''}>
                    <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900">#{idx + 1}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {col.character_name} {col.isMe ? '(Bạn)' : ''}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{col.department}</td>
                    <td className="py-3 px-4 text-slate-800">
                      {col.pet_name} · <span className="text-xs text-slate-500">{SPECIES_META[col.species].label}</span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">Lv.{col.level}</td>
                    <td className="py-3 px-4 font-mono tabular-nums">{Math.round(col.health)}%</td>
                    <td className="py-3 px-4 font-mono tabular-nums font-bold text-indigo-700 text-right">
                      {col.care_score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Visit Colleague Room Modal */}
      {visitingRoom && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Phòng của {visitingRoom.pet.name} (Chủ: {visitingRoom.colleague.character_name})
                </h2>
                <p className="text-xs text-slate-500">
                  {visitingRoom.colleague.department} · {GROWTH_STAGE_META[visitingRoom.pet.growthStage || 'baby'].label} · Cấp {visitingRoom.pet.level} · {ROOMS_META[visitingRoom.pet.current_room || 'studio'].name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVisitingRoom(null)}
                aria-label="Đóng"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 bg-sky-50">
                <img
                  src={ROOMS_META[visitingRoom.pet.current_room || 'studio'].dayImg}
                  alt="Phòng đồng nghiệp"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                {visitingRoom.pet.equipped_decor === 'decor_monstera' && (
                  <div className="absolute left-6 bottom-[18%] z-10">
                    <ItemArtwork iconKey="plant" className="w-16 h-16" />
                  </div>
                )}
                {visitingRoom.pet.equipped_bed && (
                  <div className="absolute left-[18%] bottom-[10%] z-10">
                    <ItemArtwork
                      iconKey={visitingRoom.pet.equipped_bed === 'bed_wood' ? 'bed_wood' : 'bed_cloud'}
                      className="w-24 h-24"
                    />
                  </div>
                )}
                <div className="absolute left-1/2 bottom-[10%] -translate-x-1/2 z-20">
                  <PetSprite
                    species={visitingRoom.pet.species}
                    status={visitingRoom.pet.status}
                    animMode={visitingRoom.pet.is_sleeping ? 'sleep' : 'idle'}
                    growthStage={visitingRoom.pet.growthStage || 'baby'}
                    equippedHat={visitingRoom.pet.equipped_hat}
                    equippedAccessory={visitingRoom.pet.equipped_accessory}
                    size={144}
                  />
                </div>
              </div>

              {/* Positive Gift Box */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  maxLength={120}
                  placeholder="Lời nhắn động viên gửi tới đồng nghiệp..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  disabled={sendingGift}
                  onClick={() => handleSendGift(visitingRoom.colleague.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  Gửi quà (+15 Xu cho bé)
                </button>
              </div>

              {visitingRoom.recentGifts.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <h3 className="text-xs font-semibold text-slate-500 mb-2">Lời chúc gần đây</h3>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {visitingRoom.recentGifts.map((g) => (
                      <li key={g.id} className="flex items-center justify-between">
                        <span>
                          <strong>{g.from_name}:</strong> {g.message}
                        </span>
                        <span className="font-mono text-emerald-700">+{g.coins_gift} Xu</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
