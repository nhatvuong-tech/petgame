import React, { useEffect, useMemo, useState } from 'react';
import {
  Bath,
  BookOpen,
  Brain,
  Coffee,
  Coins,
  Clock,
  Droplets,
  Film,
  Gift,
  Heart,
  Home,
  Moon,
  Music,
  Package,
  ShoppingBag,
  Sparkles,
  Sun,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  GROWTH_STAGE_META,
  ROOMS_META,
  SPECIES_META,
  STATUS_META,
  type CareLogItem,
  type CatalogItem,
  type GrowthStage,
  type MissionItem,
  type PetData,
  type RoomId,
  type UserProfile,
} from '../types/game.ts';
import { ItemArtwork } from './ItemArtwork.tsx';
import { PetSprite, type PetAnimMode } from './PetSprite.tsx';

const ROOM_ICONS: Record<RoomId, React.ReactNode> = {
  studio: <Home className="w-3.5 h-3.5" />,
  lounge: <Coffee className="w-3.5 h-3.5" />,
  garden: <Trees className="w-3.5 h-3.5" />,
  spa: <Droplets className="w-3.5 h-3.5" />,
};

interface PetRoomProps {
  user: UserProfile;
  pet: PetData;
  inventory: CatalogItem[];
  missions: MissionItem[];
  logs: CareLogItem[];
  actionBusy: boolean;
  transientAnim: PetAnimMode | null;
  floatingText: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onOpenGuide: () => void;
  onOpenBirthMovie: () => void;
  onChangeRoom: (room: RoomId) => void;
  onInteract: () => void;
  onFeed: (itemSlug: string) => void;
  onPlayToy: (itemSlug: string) => void;
  onOpenMiniGame: () => void;
  onOpenMemoryGame: () => void;
  onPerformTrick: (trick: 'spin' | 'wave' | 'sing') => void;
  onClaimLuckyBubble: () => void;
  onClean: () => void;
  onToggleSleep: () => void;
  onHeal: (itemSlug: string) => void;
  onRevive: () => void;
  onOpenShop: () => void;
  onOpenInventory: () => void;
  onOpenDailyMissions: () => void;
}

interface StatBarConfig {
  key: 'hunger' | 'happiness' | 'energy' | 'hygiene' | 'health';
  label: string;
  value: number;
  lowHint: string;
  boostGuide: string;
  targetRoom: RoomId;
  targetRoomShort: string;
}

function getBarColor(value: number): { bar: string; text: string; stateLabel: string } {
  if (value >= 70) return { bar: 'bg-emerald-500', text: 'text-emerald-700', stateLabel: 'Tốt' };
  if (value >= 35) return { bar: 'bg-amber-500', text: 'text-amber-700', stateLabel: 'Trung bình' };
  return { bar: 'bg-rose-500', text: 'text-rose-700', stateLabel: 'Thấp' };
}

export const PetRoom: React.FC<PetRoomProps> = ({
  user,
  pet,
  inventory,
  missions,
  logs,
  actionBusy,
  transientAnim,
  floatingText,
  muted,
  onToggleMute,
  onOpenGuide,
  onOpenBirthMovie,
  onChangeRoom,
  onInteract,
  onFeed,
  onPlayToy,
  onOpenMiniGame,
  onOpenMemoryGame,
  onPerformTrick,
  onClaimLuckyBubble,
  onClean,
  onToggleSleep,
  onHeal,
  onRevive,
  onOpenShop,
  onOpenInventory,
  onOpenDailyMissions,
}) => {
  const [clockNow, setClockNow] = useState(() => new Date());
  const [petX, setPetX] = useState(50);
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [isWalking, setIsWalking] = useState(false);
  const [bubblePos, setBubblePos] = useState({ x: 76, y: 24 });

  // Real-time clock tick every second
  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Autonomous pet walking inside the room when awake and healthy
  useEffect(() => {
    if (pet.is_sleeping || pet.status === 'dead' || transientAnim) {
      setIsWalking(false);
      if (pet.is_sleeping) setPetX(26);
      return;
    }

    const roamInterval = window.setInterval(() => {
      const nextTarget = 24 + Math.random() * 52;
      setPetX((prev) => {
        setFacing(nextTarget >= prev ? 'right' : 'left');
        return nextTarget;
      });
      setIsWalking(true);
      window.setTimeout(() => setIsWalking(false), 1400);
    }, 4500);

    return () => window.clearInterval(roamInterval);
  }, [pet.is_sleeping, pet.status, transientAnim]);

  const hour = clockNow.getHours();
  const isNight = hour >= 18 || hour < 6 || Boolean(pet.is_sleeping);
  const formattedTime = clockNow.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  const resolvedAnimMode: PetAnimMode = useMemo(() => {
    if (pet.status === 'dead') return 'dead';
    if (transientAnim) return transientAnim;
    if (pet.is_sleeping) return 'sleep';
    if (pet.status === 'sick' || pet.status === 'critical') return 'sick';
    if (pet.status === 'hungry') return 'sad';
    if (isWalking) return 'walk';
    return 'idle';
  }, [pet.status, pet.is_sleeping, transientAnim, isWalking]);

  const foodsInBag = useMemo(
    () => inventory.filter((item) => item.category === 'food' || item.category === 'premium_food'),
    [inventory]
  );
  const toysInBag = useMemo(() => inventory.filter((item) => item.category === 'toy'), [inventory]);
  const medsInBag = useMemo(() => inventory.filter((item) => item.category === 'medicine'), [inventory]);
  const hasPhoenix = useMemo(() => inventory.some((item) => item.category === 'revival'), [inventory]);

  const statBars: StatBarConfig[] = [
    {
      key: 'hunger',
      label: 'Độ no (Hunger)',
      value: pet.hunger,
      lowHint: 'Cần cho ăn',
      boostGuide: 'Tăng bằng: Cho ăn món từ Kho tại Góc Lounge Công Sở.',
      targetRoom: 'lounge',
      targetRoomShort: 'Lounge',
    },
    {
      key: 'happiness',
      label: 'Vui vẻ (Happiness)',
      value: pet.happiness,
      lowHint: 'Cần vui chơi',
      boostGuide: 'Tăng bằng: Chơi Mini-game, đồ chơi, biểu diễn tại Khu Vườn.',
      targetRoom: 'garden',
      targetRoomShort: 'Khu Vườn',
    },
    {
      key: 'energy',
      label: 'Năng lượng (Energy)',
      value: pet.energy,
      lowHint: 'Cần đi ngủ',
      boostGuide: 'Tăng bằng: Tắt đèn cho bé ngủ tại Phòng Ngủ Ấm Áp (+22%/giờ).',
      targetRoom: 'studio',
      targetRoomShort: 'Phòng Ngủ',
    },
    {
      key: 'hygiene',
      label: 'Vệ sinh (Hygiene)',
      value: pet.hygiene,
      lowHint: 'Cần tắm rửa',
      boostGuide: 'Tăng bằng: Tắm bọt thư giãn tại Phòng Tắm & Spa.',
      targetRoom: 'spa',
      targetRoomShort: 'Phòng Spa',
    },
    {
      key: 'health',
      label: 'Sức khỏe (Health)',
      value: pet.health,
      lowHint: 'Cần chữa bệnh',
      boostGuide: 'Tăng bằng: Dùng Thuốc ở Phòng Ngủ / Spa hoặc ăn món cao cấp.',
      targetRoom: 'studio',
      targetRoomShort: 'Phòng Ngủ',
    },
  ];

  const statusMeta = STATUS_META[pet.status];
  const speciesMeta = SPECIES_META[pet.species];
  const currentRoom: RoomId = pet.current_room || 'studio';
  const roomMeta = ROOMS_META[currentRoom];
  const growthStage: GrowthStage = pet.growthStage || 'baby';
  const growthMeta = GROWTH_STAGE_META[growthStage];
  const xpPercent = Math.min(100, Math.round((pet.xp / Math.max(1, pet.xpNeeded)) * 100));

  const luckyBubbleReady =
    pet.status !== 'dead' &&
    pet.is_sleeping === 0 &&
    clockNow.getTime() - (pet.last_bubble_at || 0) >= 45_000;

  useEffect(() => {
    if (!luckyBubbleReady) return;
    setBubblePos({
      x: 18 + Math.round(Math.random() * 64),
      y: 18 + Math.round(Math.random() * 28),
    });
  }, [luckyBubbleReady]);

  const comboStatus = useMemo(() => {
    const fed = missions.some((m) => m.metric_type === 'feed_count' && m.progress >= 1);
    const played = missions.some((m) => m.metric_type === 'play_count' && m.progress >= 1);
    const cleaned = missions.some((m) => m.metric_type === 'clean_count' && m.progress >= 1);
    const completedCount = [fed, played, cleaned].filter(Boolean).length;
    return { fed, played, cleaned, completedCount };
  }, [missions]);

  const coachHint = useMemo(() => {
    if (pet.status === 'dead') {
      return 'Bé đang kiệt sức. Hãy mở Cửa hàng mua Lông Phượng Hoàng để hồi sinh cho bé.';
    }
    if (pet.is_sleeping) {
      return `${pet.name} đang ngủ ngon lành để hồi Năng lượng. Khi muốn chơi tiếp, hãy vào Phòng Ngủ Ấm Áp để đánh thức bé.`;
    }
    if (pet.health < 55) {
      return `Sức khỏe của ${pet.name} đang yếu (${Math.round(pet.health)}%). Vào Phòng Ngủ hoặc Spa để dùng thuốc chữa bệnh, hoặc cho ăn món cao cấp tại Lounge!`;
    }
    if (pet.hunger < 45) {
      return `Bụng ${pet.name} đang đói rồi (${Math.round(pet.hunger)}%). Chuyển sang Góc Lounge Công Sở để cho bé ăn nhé!`;
    }
    if (pet.energy < 25) {
      return `${pet.name} đã thấm mệt (${Math.round(pet.energy)}% Năng lượng). Chuyển về Phòng Ngủ Ấm Áp và tắt đèn cho bé nghỉ ngơi.`;
    }
    if (pet.hygiene < 40) {
      return `Đến giờ vệ sinh rồi! Chuyển sang Phòng Tắm & Spa để tắm bọt giúp ${pet.name} sạch thơm và nhận thêm Xu.`;
    }
    if (comboStatus.completedCount < 3) {
      return `Mục tiêu ngày: Ghé đủ Lounge (Ăn) + Khu Vườn (Chơi) + Spa (Tắm) (${comboStatus.completedCount}/3) để nhận thưởng Combo +30 Xu!`;
    }
    return `Tuyệt vời! Mỗi căn phòng có chức năng riêng — chọn phòng ở trên để chăm sóc ${pet.name}, hoặc nhấn trực tiếp vào bé để vuốt ve!`;
  }, [pet, comboStatus]);

  return (
    <div className="space-y-6">
      {/* Workspace HUD strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">{pet.name}</h1>
              <span className={`text-xs font-semibold ${statusMeta.colorClass}`}>
                {statusMeta.label}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {speciesMeta.label} · {growthMeta.label} · Cấp {pet.level} · Thân thiết {Math.round(pet.affection)}/100 · Chủ nhân {user.characterName}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {/* XP Progress */}
          <div className="w-32 hidden sm:block">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>Kinh nghiệm</span>
              <span className="font-mono tabular-nums font-medium text-slate-700">
                {pet.xp}/{pet.xpNeeded}
              </span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-600 transition-all duration-300" style={{ width: `${xpPercent}%` }} />
            </div>
          </div>

          {/* Game Clock */}
          <div className="flex items-center gap-2 text-sm text-slate-700">
            {isNight ? <Moon className="w-4 h-4 text-indigo-600" /> : <Sun className="w-4 h-4 text-amber-500" />}
            <Clock className="w-4 h-4 text-slate-400" />
            <span className="font-mono tabular-nums font-medium">{formattedTime}</span>
            <span className="text-xs text-slate-500">{isNight ? 'Ban đêm' : 'Ban ngày'}</span>
          </div>

          {/* Coins */}
          <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
            <Coins className="w-4 h-4 text-amber-600" />
            <span className="font-mono tabular-nums font-bold text-amber-900 text-sm">{user.coins}</span>
            <span className="text-xs text-amber-700">Xu</span>
          </div>

          {/* Daily Reward quick prompt */}
          {user.canClaimDaily && (
            <button
              type="button"
              onClick={onOpenDailyMissions}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Nhận quà hôm nay (+{user.dailyRewardCoins} Xu)
            </button>
          )}

          {/* Birth Movie Replay Button */}
          <button
            type="button"
            onClick={onOpenBirthMovie}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Film className="w-4 h-4 text-amber-600" />
            <span>Phim chào đời</span>
          </button>

          {/* Guide Button */}
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>Hướng dẫn</span>
          </button>

          {/* Mute Toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Contextual Care Coach & Daily Combo Tracker */}
      <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-slate-700">
          <strong className="text-indigo-700">Mẹo chăm sóc:</strong> {coachHint}
        </p>
        <div className="flex items-center gap-3 text-xs font-medium text-slate-600 shrink-0">
          <span className={comboStatus.fed ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
            {comboStatus.fed ? '✓ Cho ăn' : '○ Cho ăn'}
          </span>
          <span className={comboStatus.played ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
            {comboStatus.played ? '✓ Vui chơi' : '○ Vui chơi'}
          </span>
          <span className={comboStatus.cleaned ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
            {comboStatus.cleaned ? '✓ Tắm rửa' : '○ Tắm rửa'}
          </span>
        </div>
      </div>

      {/* Main 2-column Stage + Status Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left/Center: Interactive Room Stage */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Room Switcher Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {(Object.keys(ROOMS_META) as RoomId[]).map((rId) => {
                const r = ROOMS_META[rId];
                const active = rId === currentRoom;
                return (
                  <button
                    key={rId}
                    type="button"
                    disabled={actionBusy}
                    onClick={() => onChangeRoom(rId)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {ROOM_ICONS[rId]}
                    <span>{r.name}</span>
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-medium text-indigo-700 px-2 whitespace-nowrap">
              Hiệu ứng phòng: {roomMeta.bonusLabel}
            </span>
          </div>

          <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 bg-gradient-to-b from-sky-50 to-amber-50 select-none">
            <img
              src={isNight && roomMeta.nightImg ? roomMeta.nightImg : roomMeta.dayImg}
              alt={`${roomMeta.name} của ${pet.name}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
            />

            {/* Subtle night overlay when sleeping or during nighttime in rooms without a separate night backdrop */}
            {(pet.is_sleeping === 1 || (isNight && !roomMeta.nightImg)) && (
              <div className="absolute inset-0 bg-indigo-950/30 pointer-events-none transition-opacity duration-500" />
            )}

            {/* Equipped Room Decor */}
            {pet.equipped_decor === 'decor_monstera' && (
              <div className="absolute left-6 bottom-[18%] z-10 pointer-events-none drop-shadow-md">
                <ItemArtwork iconKey="plant" className="w-16 h-16 sm:w-20 sm:h-20" />
              </div>
            )}
            {pet.equipped_decor === 'decor_starlight' && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
                <ItemArtwork iconKey="lamp" className="w-20 h-16 drop-shadow" />
              </div>
            )}
            {pet.equipped_decor === 'decor_portrait' && (
              <div className="absolute right-8 top-8 z-10 pointer-events-none drop-shadow">
                <ItemArtwork iconKey="frame" className="w-14 h-14 sm:w-16 sm:h-16" />
              </div>
            )}

            {/* Equipped Bed (clickable in Studio to toggle sleep) */}
            {pet.equipped_bed && (
              <button
                type="button"
                disabled={actionBusy || pet.status === 'dead' || currentRoom !== 'studio'}
                onClick={() => {
                  if (currentRoom === 'studio') onToggleSleep();
                }}
                title={
                  currentRoom === 'studio'
                    ? pet.is_sleeping
                      ? 'Nhấn vào giường để đánh thức bé'
                      : 'Nhấn vào giường để cho bé đi ngủ'
                    : undefined
                }
                className={`absolute left-[18%] bottom-[9%] z-10 drop-shadow-md ${
                  currentRoom === 'studio' ? 'cursor-pointer hover:scale-105 transition-transform' : 'pointer-events-none'
                }`}
              >
                <ItemArtwork
                  iconKey={pet.equipped_bed === 'bed_wood' ? 'bed_wood' : 'bed_cloud'}
                  className="w-24 h-24 sm:w-28 sm:h-28"
                />
              </button>
            )}

            {/* Lucky Floating Gift Bubble */}
            {luckyBubbleReady && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={onClaimLuckyBubble}
                title="Nhấn để mở Hộp quà may mắn"
                style={{ left: `${bubblePos.x}%`, top: `${bubblePos.y}%` }}
                className="absolute z-25 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-amber-400/95 hover:bg-amber-300 text-slate-950 border border-amber-200 shadow-md text-xs font-bold transition-transform hover:scale-105 cursor-pointer animate-pet-breathe"
              >
                <Gift className="w-4 h-4" />
                <span>Quà may mắn</span>
              </button>
            )}

            {/* Interactive Moving Pet */}
            <div
              className="absolute bottom-[10%] z-20 transition-all duration-[1400ms] ease-in-out"
              style={{ left: `${petX}%`, transform: 'translateX(-50%)' }}
            >
              {floatingText && (
                <div className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap bg-white/95 border border-slate-200 shadow-sm rounded-xl px-3 py-1 text-xs font-semibold text-indigo-700 animate-float-up z-30">
                  {floatingText}
                </div>
              )}

              <PetSprite
                species={pet.species}
                status={pet.status}
                animMode={resolvedAnimMode}
                facing={facing}
                growthStage={growthStage}
                equippedHat={pet.equipped_hat}
                equippedAccessory={pet.equipped_accessory}
                size={168}
                onClick={onInteract}
              />
            </div>

            {/* Dead overlay prompt inside stage */}
            {pet.status === 'dead' && (
              <div className="absolute inset-0 bg-slate-900/55 backdrop-blur-[2px] z-30 flex flex-col items-center justify-center p-6 text-center text-white">
                <p className="font-display text-xl sm:text-2xl font-bold mb-2">
                  {pet.name} đã kiệt sức vì bị bỏ bê quá lâu
                </p>
                <p className="text-sm text-slate-200 max-w-md mb-5">
                  Hãy sử dụng vật phẩm Lông Phượng Hoàng để hồi sinh và chăm sóc bé đều đặn hơn mỗi ngày.
                </p>
                {hasPhoenix ? (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={onRevive}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
                  >
                    Dùng Lông Phượng Hoàng hồi sinh ngay
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenShop}
                    className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm transition-colors cursor-pointer"
                  >
                    Mở Cửa hàng mua Lông Phượng Hoàng (240 Xu)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Room-Exclusive Functional Area */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  {ROOM_ICONS[currentRoom]}
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    {roomMeta.name} · {roomMeta.roleTitle}
                  </h2>
                  <p className="text-xs text-slate-500">{roomMeta.bonusLabel}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Cửa hàng</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenInventory}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Kho đồ</span>
                </button>
              </div>
            </div>

            {pet.status === 'dead' ? (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-slate-700">
                  {pet.name} đang kiệt sức. Cần dùng <strong>Lông Phượng Hoàng</strong> để hồi sinh bé.
                </p>
                {hasPhoenix ? (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={onRevive}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Hồi sinh ngay
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenShop}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Mua Lông Phượng Hoàng
                  </button>
                )}
              </div>
            ) : pet.is_sleeping === 1 && currentRoom !== 'studio' ? (
              <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-indigo-950 font-medium">
                  {pet.name} đang ngủ say để hồi phục Năng lượng. Hãy về <strong>Phòng Ngủ Ấm Áp</strong> để đánh thức bé dậy trước khi dùng phòng này.
                </p>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => onChangeRoom('studio')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Về Phòng Ngủ Ấm Áp
                </button>
              </div>
            ) : (
              <>
                {/* ROOM 1: STUDIO (Rest & Medical Care) */}
                {currentRoom === 'studio' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-slate-900">Giường nghỉ ngơi · Hồi Năng lượng</div>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {pet.is_sleeping === 1
                            ? `${pet.name} đang ngủ êm ái và tự động hồi +22% Năng lượng mỗi giờ. Bạn có thể bấm đánh thức khi bé đã đủ khỏe.`
                            : 'Tắt đèn cho bé ngủ trên nệm ấm (hoặc nhấn trực tiếp vào giường trong phòng) để hồi phục Năng lượng nhanh chóng.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={onToggleSleep}
                        className={`inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                          pet.is_sleeping === 1
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                      >
                        {pet.is_sleeping === 1 ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                        <span>{pet.is_sleeping === 1 ? `Đánh thức ${pet.name} dậy` : 'Tắt đèn cho bé đi ngủ'}</span>
                      </button>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">Tủ thuốc y tế · Tăng Sức khỏe</span>
                        <button
                          type="button"
                          onClick={onOpenShop}
                          className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Mua thuốc
                        </button>
                      </div>
                      {medsInBag.length === 0 ? (
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Chưa có thuốc trong tủ. Hãy ghé Cửa hàng mua Vitamin hoặc Si-rô Phục Hồi để chăm sóc khi bé ốm.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {medsInBag.map((med) => (
                            <button
                              key={med.id}
                              type="button"
                              disabled={actionBusy}
                              onClick={() => onHeal(med.slug)}
                              className="w-full flex items-center gap-3 p-2 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40 text-left transition-colors cursor-pointer"
                            >
                              <ItemArtwork iconKey={med.icon_key} className="w-9 h-9 shrink-0" />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-slate-900 truncate">
                                  {med.name} · Còn {med.quantity}
                                </div>
                                <div className="text-[11px] text-emerald-700 font-medium">+{med.effect_health} Sức khỏe</div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ROOM 2: LOUNGE (Dining & Food) */}
                {currentRoom === 'lounge' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">
                        Bàn ăn Lounge · Chọn món từ kho đồ để tăng Độ no
                      </h3>
                      <button
                        type="button"
                        onClick={onOpenShop}
                        className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        Mua thêm thức ăn
                      </button>
                    </div>
                    {foodsInBag.length === 0 ? (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs sm:text-sm text-slate-600">
                          Kho đồ đang hết thức ăn. Hãy ghé Cửa hàng để mua Bánh Quy Cá, Cá Hồi Nướng Bơ hoặc Bento Hoàng Gia!
                        </p>
                        <button
                          type="button"
                          onClick={onOpenShop}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          Mở Cửa hàng
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {foodsInBag.map((food) => (
                          <button
                            key={food.id}
                            type="button"
                            disabled={actionBusy}
                            onClick={() => onFeed(food.slug)}
                            className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-left transition-colors cursor-pointer"
                          >
                            <ItemArtwork iconKey={food.icon_key} className="w-10 h-10 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-slate-900 truncate">
                                {food.name} · Còn {food.quantity}
                              </div>
                              <div className="text-xs text-slate-500">
                                +{food.effect_hunger} Độ no
                                {food.effect_happiness > 0 ? ` · +${food.effect_happiness} Vui` : ''}
                                {food.effect_health > 0 ? ` · +${food.effect_health} Sức khỏe` : ''}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* ROOM 3: GARDEN (Mini-games, Toys, Tricks) */}
                {currentRoom === 'garden' && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      Sân chơi ngoài trời · Tăng Vui vẻ, Thân thiết & kiếm Xu
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={onOpenMiniGame}
                        className="flex items-center gap-3 p-3 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100/70 text-left transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-indigo-950">Mini-game Hứng Sao</div>
                          <div className="text-xs text-indigo-700">Phản xạ 20 giây · +6 Vui vẻ thưởng Sân Vườn</div>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={onOpenMemoryGame}
                        className="flex items-center gap-3 p-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100/70 text-left transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                          <Brain className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-emerald-950">Lật Thẻ Đồng Hành</div>
                          <div className="text-xs text-emerald-700">Trí nhớ 12 thẻ · Thưởng Xu theo điểm</div>
                        </div>
                      </button>

                      {toysInBag.map((toy) => (
                        <button
                          key={toy.id}
                          type="button"
                          disabled={actionBusy}
                          onClick={() => onPlayToy(toy.slug)}
                          className="flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-slate-50 text-left transition-colors cursor-pointer"
                        >
                          <ItemArtwork iconKey={toy.icon_key} className="w-10 h-10 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-slate-900 truncate">
                              {toy.name} · Còn {toy.quantity}
                            </div>
                            <div className="text-xs text-slate-500">
                              +{toy.effect_happiness} Vui vẻ · +{toy.effect_affection} Thân thiết
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* Pet Tricks Bar */}
                    <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
                        <Music className="w-3.5 h-3.5 text-indigo-600" />
                        Huấn luyện biểu diễn (+5 Thân thiết · +6 Xu):
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => onPerformTrick('spin')}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                          Xoay vòng
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => onPerformTrick('wave')}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                          Vẫy tay chào
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => onPerformTrick('sing')}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                          Hát vui
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ROOM 4: SPA (Bath & Hygiene Recovery) */}
                {currentRoom === 'spa' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-slate-900">Bồn tắm bong bóng · Tăng Vệ sinh</div>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          Tắm rửa giúp {pet.name} sạch thơm (+50 Vệ sinh, +9 Vui vẻ) và nhận thưởng thêm <strong>+12 Xu</strong> tại Phòng Spa!
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={onClean}
                        className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Bath className="w-4 h-4" />
                        <span>Tắm bọt Spa cho {pet.name}</span>
                      </button>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">Dưỡng sức Spa · Tăng Sức khỏe</span>
                        <button
                          type="button"
                          onClick={onOpenShop}
                          className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Mua thuốc
                        </button>
                      </div>
                      {medsInBag.length === 0 ? (
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Bạn chưa có thuốc dưỡng sức trong kho. Có thể mua thêm Vitamin hoặc Si-rô tại Cửa hàng.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {medsInBag.map((med) => (
                            <button
                              key={med.id}
                              type="button"
                              disabled={actionBusy}
                              onClick={() => onHeal(med.slug)}
                              className="w-full flex items-center gap-3 p-2 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40 text-left transition-colors cursor-pointer"
                            >
                              <ItemArtwork iconKey={med.icon_key} className="w-9 h-9 shrink-0" />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-slate-900 truncate">
                                  {med.name} · Còn {med.quantity}
                                </div>
                                <div className="text-[11px] text-emerald-700 font-medium">+{med.effect_health} Sức khỏe</div>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right Panel: Survival Stats & Recent Care History */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Chỉ số sinh tồn</h2>
              <span className="text-xs text-slate-500">Cập nhật theo thời gian thực</span>
            </div>

            <div className="space-y-4">
              {statBars.map((stat) => {
                const rounded = Math.round(stat.value);
                const visual = getBarColor(rounded);
                const isInTargetRoom = currentRoom === stat.targetRoom;
                return (
                  <div key={stat.key}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-800">{stat.label}</span>
                      <span className={`font-mono tabular-nums font-semibold ${visual.text}`}>
                        {rounded}/100 · {rounded < 35 ? stat.lowHint : visual.stateLabel}
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${visual.bar}`}
                        style={{ width: `${Math.max(0, Math.min(100, rounded))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-[11px] text-slate-500 leading-snug">{stat.boostGuide}</span>
                      {!isInTargetRoom && (
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => onChangeRoom(stat.targetRoom)}
                          className="text-[11px] font-semibold text-indigo-600 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Đến {stat.targetRoomShort} →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Affection Meter */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-500" />
                    Thân thiết (Affection)
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-rose-600">
                    {Math.round(pet.affection)}/100
                  </span>
                </div>
                <div className="h-2 bg-rose-50 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-500 rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(0, Math.min(100, Math.round(pet.affection)))}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                  Tăng bằng: Nhấn trực tiếp vào {pet.name} để vuốt ve, cho ăn ở Lounge hoặc biểu diễn tại Khu Vườn.
                </p>
              </div>

              {/* Growth Lifecycle Strip */}
              <div className="pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-slate-800">Vòng đời phát triển</span>
                  <span className="font-semibold text-indigo-700">{growthMeta.label}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['baby', 'junior', 'adult', 'master'] as GrowthStage[]).map((stageKey) => {
                    const meta = GROWTH_STAGE_META[stageKey];
                    const isCurrent = stageKey === growthStage;
                    return (
                      <div
                        key={stageKey}
                        title={meta.description}
                        className={`rounded-lg border px-2 py-1.5 text-center ${
                          isCurrent
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                            : 'border-slate-200 bg-slate-50 text-slate-500'
                        }`}
                      >
                        <div className="text-[11px] font-bold truncate">{meta.label.split(' ')[0]}</div>
                        <div className="text-[10px] font-mono">{meta.levelRange}</div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">{growthMeta.description}</p>
              </div>
            </div>
          </div>

          {/* Care History */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex-1">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900">Nhật ký chăm sóc</h2>
              <span className="text-xs text-slate-500">Điểm: {user.careScore}</span>
            </div>
            {logs.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có hoạt động chăm sóc nào hôm nay.</p>
            ) : (
              <ul className="divide-y divide-slate-100 max-h-60 overflow-y-auto pr-1">
                {logs.map((log) => (
                  <li key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <p className="text-slate-800 font-medium">{log.details}</p>
                      <p className="text-slate-400 mt-0.5">
                        {new Date(log.created_at).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    {log.coins_delta !== 0 && (
                      <span
                        className={`font-mono tabular-nums font-semibold shrink-0 ${
                          log.coins_delta > 0 ? 'text-emerald-600' : 'text-slate-500'
                        }`}
                      >
                        {log.coins_delta > 0 ? `+${log.coins_delta}` : log.coins_delta} Xu
                      </span>
                    )}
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
