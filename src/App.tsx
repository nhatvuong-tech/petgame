import { useCallback, useEffect, useState } from 'react';
import { AuthScreen } from './components/AuthScreen.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { BirthMovieModal } from './components/BirthMovieModal.tsx';
import { GuideModal } from './components/GuideModal.tsx';
import { InventoryPanel } from './components/InventoryPanel.tsx';
import { MemoryGameModal } from './components/MemoryGameModal.tsx';
import { MiniGameModal } from './components/MiniGameModal.tsx';
import { MissionsAndDailyPanel } from './components/MissionsAndDailyPanel.tsx';
import { OnboardingGuideModal } from './components/OnboardingGuideModal.tsx';
import { PetRoom } from './components/PetRoom.tsx';
import { type PetAnimMode } from './components/PetSprite.tsx';
import { ShopPanel } from './components/ShopPanel.tsx';
import { SocialHub } from './components/SocialHub.tsx';
import { ROOMS_META, type GameStateResponse, type RoomId } from './types/game.ts';
import { apiRequest, setAuthToken } from './utils/api.ts';
import { soundFX } from './utils/sound.ts';

type EmployeeTab = 'room' | 'shop' | 'inventory' | 'missions' | 'social';
type AdminTab = 'admin' | 'social';

export default function App() {
  const [role, setRole] = useState<'guest' | 'employee' | 'admin'>('guest');
  const [employeeTab, setEmployeeTab] = useState<EmployeeTab>('room');
  const [adminTab, setAdminTab] = useState<AdminTab>('admin');

  const [gameState, setGameState] = useState<GameStateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [transientAnim, setTransientAnim] = useState<PetAnimMode | null>(null);
  const [floatingText, setFloatingText] = useState<string | null>(null);
  const [showMiniGame, setShowMiniGame] = useState(false);
  const [showMemoryGame, setShowMemoryGame] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showBirthMovie, setShowBirthMovie] = useState(false);
  const [introMovieDone, setIntroMovieDone] = useState(false);
  const [muted, setMuted] = useState(() => soundFX.isMuted());

  const showToast = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4200);
  }, []);

  const triggerPetFx = useCallback((anim: PetAnimMode, floatLabel?: string) => {
    setTransientAnim(anim);
    if (floatLabel) {
      setFloatingText(floatLabel);
      window.setTimeout(() => setFloatingText(null), 1500);
    }
    window.setTimeout(() => setTransientAnim(null), 1700);
  }, []);

  const fetchGameState = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await apiRequest<GameStateResponse>('/api/game/state');
      setGameState(data);
    } catch (err) {
      if (!silent) {
        showToast('err', err instanceof Error ? err.message : 'Không thể tải dữ liệu.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (role !== 'employee') return;
    void fetchGameState(false);
    const interval = window.setInterval(() => {
      void fetchGameState(true);
    }, 25_000);
    return () => window.clearInterval(interval);
  }, [role, fetchGameState]);

  const handleAuthenticated = (authedRole: 'employee' | 'admin') => {
    setRole(authedRole);
    setEmployeeTab('room');
    setAdminTab('admin');
    setIntroMovieDone(false);
    setShowBirthMovie(false);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setRole('guest');
    setGameState(null);
    setToast(null);
    setIntroMovieDone(false);
    setShowBirthMovie(false);
  };

  const runGameAction = async (
    path: string,
    body: Record<string, unknown> | undefined,
    fx?: { anim: PetAnimMode; floatLabel: string; sound: () => void }
  ) => {
    setActionBusy(true);
    try {
      const res = await apiRequest<{ feedback: string; state: GameStateResponse }>(path, {
        method: 'POST',
        body: body ? JSON.stringify(body) : undefined,
      });
      setGameState(res.state);
      if (fx) {
        fx.sound();
        triggerPetFx(fx.anim, fx.floatLabel);
      }
      showToast('ok', res.feedback);
    } catch (err) {
      soundFX.playAlert();
      showToast('err', err instanceof Error ? err.message : 'Thao tác thất bại.');
    } finally {
      setActionBusy(false);
    }
  };

  if (role === 'guest') {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-[#F6F7FB] text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => (role === 'admin' ? setAdminTab('admin') : setEmployeeTab('room'))}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            My Little Companion
          </button>

          {role === 'employee' ? (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              {(
                [
                  ['room', 'Phòng của bé'],
                  ['shop', 'Cửa hàng'],
                  ['inventory', 'Kho đồ'],
                  ['missions', 'Nhiệm vụ'],
                  ['social', 'Đồng nghiệp'],
                ] as const
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setEmployeeTab(tabKey)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    employeeTab === tabKey
                      ? 'text-indigo-600 font-semibold border-b-2 border-indigo-600'
                      : 'hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          ) : (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <button
                type="button"
                onClick={() => setAdminTab('admin')}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  adminTab === 'admin'
                    ? 'text-indigo-600 font-semibold border-b-2 border-indigo-600'
                    : 'hover:text-slate-900'
                }`}
              >
                Quản trị công ty
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('social')}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  adminTab === 'social'
                    ? 'text-indigo-600 font-semibold border-b-2 border-indigo-600'
                    : 'hover:text-slate-900'
                }`}
              >
                Bảng xếp hạng
              </button>
            </nav>
          )}

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Đăng xuất
            </button>
          </div>
        </div>

        {/* Mobile Secondary Nav Row */}
        <div className="md:hidden border-t border-slate-100 px-3 py-2 flex items-center gap-2 overflow-x-auto">
          {role === 'employee'
            ? (
                [
                  ['room', 'Phòng'],
                  ['shop', 'Shop'],
                  ['inventory', 'Kho đồ'],
                  ['missions', 'Nhiệm vụ'],
                  ['social', 'Đồng nghiệp'],
                ] as const
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setEmployeeTab(tabKey)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                    employeeTab === tabKey ? 'bg-indigo-600 text-white' : 'text-slate-600 bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))
            : (
                [
                  ['admin', 'Quản trị'],
                  ['social', 'Xếp hạng'],
                ] as const
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setAdminTab(tabKey)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                    adminTab === tabKey ? 'bg-indigo-600 text-white' : 'text-slate-600 bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {toast && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium border ${
              toast.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {toast.text}
          </div>
        )}

        {role === 'admin' ? (
          adminTab === 'admin' ? (
            <AdminDashboard />
          ) : (
            <SocialHub onGiftSent={(msg) => showToast('ok', msg)} />
          )
        ) : loading && !gameState ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-500">
            Đang tải phòng thú cưng của bạn...
          </div>
        ) : gameState && gameState.pet ? (
          <>
            {employeeTab === 'room' && (
              <PetRoom
                user={gameState.user}
                pet={gameState.pet}
                inventory={gameState.inventory}
                missions={gameState.missions}
                logs={gameState.logs}
                actionBusy={actionBusy}
                transientAnim={transientAnim}
                floatingText={floatingText}
                muted={muted}
                onToggleMute={() => setMuted(soundFX.toggleMute())}
                onOpenGuide={() => setShowGuide(true)}
                onOpenBirthMovie={() => setShowBirthMovie(true)}
                onChangeRoom={(room: RoomId) =>
                  void runGameAction(
                    '/api/game/pet/room',
                    { room },
                    { anim: 'walk', floatLabel: ROOMS_META[room].name, sound: () => soundFX.playTap() }
                  )
                }
                onInteract={() =>
                  void runGameAction('/api/game/pet/interact', undefined, {
                    anim: 'play',
                    floatLabel: '+3 Thân thiết · +4 Xu',
                    sound: () => soundFX.playTap(),
                  })
                }
                onFeed={(itemSlug) =>
                  void runGameAction(
                    '/api/game/pet/feed',
                    { itemSlug },
                    { anim: 'eat', floatLabel: 'Ngon quá!', sound: () => soundFX.playEat() }
                  )
                }
                onPlayToy={(itemSlug) =>
                  void runGameAction(
                    '/api/game/pet/play',
                    { mode: 'toy', itemSlug },
                    { anim: 'play', floatLabel: 'Vui quá đi!', sound: () => soundFX.playHappy() }
                  )
                }
                onOpenMiniGame={() => setShowMiniGame(true)}
                onOpenMemoryGame={() => setShowMemoryGame(true)}
                onPerformTrick={(trick) =>
                  void runGameAction(
                    '/api/game/pet/trick',
                    { trick },
                    { anim: 'play', floatLabel: 'Biểu diễn siêu đỉnh!', sound: () => soundFX.playHappy() }
                  )
                }
                onClaimLuckyBubble={() =>
                  void runGameAction('/api/game/pet/bonus-bubble', undefined, {
                    anim: 'play',
                    floatLabel: 'Quà may mắn!',
                    sound: () => soundFX.playCoin(),
                  })
                }
                onClean={() =>
                  void runGameAction('/api/game/pet/clean', undefined, {
                    anim: 'clean',
                    floatLabel: '+38 Vệ sinh',
                    sound: () => soundFX.playClean(),
                  })
                }
                onToggleSleep={() =>
                  void runGameAction('/api/game/pet/sleep', undefined, {
                    anim: gameState.pet?.is_sleeping ? 'idle' : 'sleep',
                    floatLabel: gameState.pet?.is_sleeping ? 'Chào buổi sáng!' : 'Chúc ngủ ngon...',
                    sound: () => soundFX.playSleep(),
                  })
                }
                onHeal={(itemSlug) =>
                  void runGameAction(
                    '/api/game/pet/heal',
                    { itemSlug },
                    { anim: 'play', floatLabel: 'Khỏe hơn rồi!', sound: () => soundFX.playHappy() }
                  )
                }
                onRevive={() =>
                  void runGameAction('/api/game/pet/revive', undefined, {
                    anim: 'play',
                    floatLabel: 'Hồi sinh thành công!',
                    sound: () => soundFX.playHappy(),
                  })
                }
                onOpenShop={() => setEmployeeTab('shop')}
                onOpenInventory={() => setEmployeeTab('inventory')}
                onOpenDailyMissions={() => setEmployeeTab('missions')}
              />
            )}

            {employeeTab === 'shop' && (
              <ShopPanel
                coins={gameState.user.coins}
                onBuy={async (itemId, quantity) => {
                  await runGameAction(
                    '/api/game/shop/buy',
                    { itemId, quantity },
                    { anim: 'play', floatLabel: 'Đã mua đồ mới!', sound: () => soundFX.playCoin() }
                  );
                }}
              />
            )}

            {employeeTab === 'inventory' && (
              <InventoryPanel
                pet={gameState.pet}
                inventory={gameState.inventory}
                busy={actionBusy}
                onFeed={(slug) =>
                  void runGameAction(
                    '/api/game/pet/feed',
                    { itemSlug: slug },
                    { anim: 'eat', floatLabel: 'Ngon quá!', sound: () => soundFX.playEat() }
                  )
                }
                onPlayToy={(slug) =>
                  void runGameAction(
                    '/api/game/pet/play',
                    { mode: 'toy', itemSlug: slug },
                    { anim: 'play', floatLabel: 'Vui quá!', sound: () => soundFX.playHappy() }
                  )
                }
                onHeal={(slug) =>
                  void runGameAction(
                    '/api/game/pet/heal',
                    { itemSlug: slug },
                    { anim: 'play', floatLabel: 'Đã hồi phục!', sound: () => soundFX.playHappy() }
                  )
                }
                onRevive={() =>
                  void runGameAction('/api/game/pet/revive', undefined, {
                    anim: 'play',
                    floatLabel: 'Hồi sinh!',
                    sound: () => soundFX.playHappy(),
                  })
                }
                onEquip={(slug) =>
                  void runGameAction(
                    '/api/game/inventory/equip',
                    { itemSlug: slug },
                    { anim: 'play', floatLabel: 'Đồ mới xinh quá!', sound: () => soundFX.playTap() }
                  )
                }
                onOpenShop={() => setEmployeeTab('shop')}
              />
            )}

            {employeeTab === 'missions' && (
              <MissionsAndDailyPanel
                user={gameState.user}
                missions={gameState.missions}
                events={gameState.events}
                achievements={gameState.achievements}
                busy={actionBusy}
                onClaimDaily={() =>
                  void runGameAction('/api/game/daily-reward/claim', undefined, {
                    anim: 'play',
                    floatLabel: 'Nhận thưởng ngày mới!',
                    sound: () => soundFX.playCoin(),
                  })
                }
                onClaimMission={(missionId) =>
                  void runGameAction(`/api/game/missions/${missionId}/claim`, undefined, {
                    anim: 'play',
                    floatLabel: 'Hoàn thành nhiệm vụ!',
                    sound: () => soundFX.playCoin(),
                  })
                }
                onJoinEvent={(eventId) =>
                  void runGameAction(`/api/game/events/${eventId}/join`, undefined, {
                    anim: 'play',
                    floatLabel: 'Tham gia sự kiện!',
                    sound: () => soundFX.playHappy(),
                  })
                }
              />
            )}

            {employeeTab === 'social' && (
              <SocialHub
                onGiftSent={(msg) => {
                  soundFX.playCoin();
                  showToast('ok', msg);
                  void fetchGameState(true);
                }}
              />
            )}

            {showMiniGame && (
              <MiniGameModal
                petName={gameState.pet.name}
                species={gameState.pet.species}
                onClose={() => setShowMiniGame(false)}
                onFinish={async (score) => {
                  await runGameAction(
                    '/api/game/pet/play',
                    { mode: 'minigame', score },
                    { anim: 'play', floatLabel: `+${score} điểm!`, sound: () => soundFX.playHappy() }
                  );
                  setShowMiniGame(false);
                }}
              />
            )}

            {showMemoryGame && (
              <MemoryGameModal
                petName={gameState.pet.name}
                onClose={() => setShowMemoryGame(false)}
                onFinish={async (score) => {
                  await runGameAction(
                    '/api/game/pet/play',
                    { mode: 'memory', score },
                    { anim: 'play', floatLabel: `+${score} điểm!`, sound: () => soundFX.playHappy() }
                  );
                  setShowMemoryGame(false);
                }}
              />
            )}

            {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}

            {(showBirthMovie || (gameState.user.tutorialSeen === false && !introMovieDone)) && (
              <BirthMovieModal
                characterName={gameState.user.characterName}
                pet={gameState.pet}
                isReplay={showBirthMovie && gameState.user.tutorialSeen !== false}
                onFinish={() => {
                  if (showBirthMovie) {
                    setShowBirthMovie(false);
                  }
                  if (gameState.user.tutorialSeen === false) {
                    setIntroMovieDone(true);
                  }
                }}
              />
            )}

            {gameState.user.tutorialSeen === false && introMovieDone && !showBirthMovie && (
              <OnboardingGuideModal
                characterName={gameState.user.characterName}
                pet={gameState.pet}
                onReplayMovie={() => setShowBirthMovie(true)}
                onComplete={async () => {
                  try {
                    const res = await apiRequest<{ state: GameStateResponse }>('/api/game/tutorial-seen', {
                      method: 'POST',
                    });
                    setGameState(res.state);
                  } catch {
                    setGameState((prev) =>
                      prev ? { ...prev, user: { ...prev.user, tutorialSeen: true } } : prev
                    );
                  }
                }}
              />
            )}
          </>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
            Không tìm thấy dữ liệu thú cưng. Vui lòng thử đăng nhập lại.
          </div>
        )}
      </main>
    </div>
  );
}
