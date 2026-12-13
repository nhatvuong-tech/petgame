import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Film,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  GROWTH_STAGE_META,
  ROOMS_META,
  SPECIES_META,
  type GrowthStage,
  type PetData,
  type RoomId,
} from '../types/game.ts';
import { soundFX } from '../utils/sound.ts';
import { PetSprite } from './PetSprite.tsx';

interface BirthMovieModalProps {
  characterName: string;
  pet: PetData;
  isReplay?: boolean;
  onFinish: () => void;
}

const SCENE_DURATIONS_MS = [4400, 4400, 5000, 5200, 4500];
const TOTAL_SCENES = 5;

export const BirthMovieModal: React.FC<BirthMovieModalProps> = ({
  characterName,
  pet,
  isReplay = false,
  onFinish,
}) => {
  const [scene, setScene] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(() => soundFX.isMuted());

  const speciesLabel = SPECIES_META[pet.species].label;
  const accentColor = SPECIES_META[pet.species].accent;

  // Play scene audio cue on scene change
  useEffect(() => {
    if (!playing) return;
    soundFX.playBirthSceneSound(scene);
  }, [scene, playing]);

  // Auto-advance scenes
  useEffect(() => {
    if (!playing || scene >= TOTAL_SCENES) return;
    const duration = SCENE_DURATIONS_MS[scene - 1] || 4500;
    const timer = window.setTimeout(() => {
      setScene((prev) => Math.min(TOTAL_SCENES, prev + 1));
    }, duration);
    return () => window.clearTimeout(timer);
  }, [scene, playing]);

  const toggleMute = () => {
    setMuted(soundFX.toggleMute());
  };

  const restartMovie = () => {
    setScene(1);
    setPlaying(true);
  };

  const captions: Record<number, { title: string; subtitle: string }> = {
    1: {
      title: 'Cảnh 1 · Đêm tĩnh lặng nơi góc bàn làm việc',
      subtitle: `Một buổi tối đầy sao, món quà kỳ diệu dành riêng cho ${characterName} đang khẽ tỏa sáng trên chiếc đệm ấm...`,
    },
    2: {
      title: 'Cảnh 2 · Khoảnh khắc kỳ diệu sắp bắt đầu',
      subtitle: 'Tách... tách... Những vết nứt ánh vàng bừng sáng. Sinh linh bé nhỏ sắp cất tiếng chào thế giới!',
    },
    3: {
      title: `Cảnh 3 · ${pet.name} chính thức chào đời!`,
      subtitle: `"Xin chào ${characterName}! Con là ${pet.name} (${speciesLabel} Sơ sinh). Từ hôm nay con sẽ là bạn đồng hành của bạn!"`,
    },
    4: {
      title: 'Cảnh 4 · 4 Căn phòng & Hành trình lớn khôn',
      subtitle: `Hãy chăm sóc ${pet.name} qua Phòng Ngủ, Lounge Ăn uống, Khu Vườn Vui chơi và Phòng Spa để bé lớn lên qua 4 giai đoạn!`,
    },
    5: {
      title: 'Cảnh 5 · Ngôi nhà mới đã sẵn sàng',
      subtitle: `Chào mừng ${characterName} và ${pet.name} về nhà! Hãy khám phá cách tăng từng thanh chỉ số ngay bây giờ.`,
    },
  };

  const currentCaption = captions[scene];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden shadow-2xl text-white flex flex-col">
        {/* Cinema Top Bar */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Film className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
              Phim Giới Thiệu Chào Đời · {pet.name}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Bật âm thanh phim' : 'Tắt âm thanh phim'}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onFinish}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {isReplay ? 'Đóng phim' : 'Bỏ qua phim'}
            </button>
          </div>
        </div>

        {/* 16:9 Animated Movie Viewport */}
        <div className="relative w-full aspect-[16/9] bg-slate-950 overflow-hidden select-none">
          <AnimatePresence mode="wait">
            {/* SCENE 1: Starry Night Room & Glowing Egg */}
            {scene === 1 && (
              <motion.div
                key="scene-1"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0"
              >
                <motion.img
                  src={ROOMS_META.studio.nightImg || ROOMS_META.studio.dayImg}
                  alt="Đêm tĩnh lặng trước khi thú cưng chào đời"
                  referrerPolicy="no-referrer"
                  initial={{ scale: 1.08 }}
                  animate={{ scale: 1.0 }}
                  transition={{ duration: 4.4, ease: 'easeOut' }}
                  className="absolute inset-0 w-full h-full object-cover opacity-75"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-indigo-950/40" />

                {/* Floating Starlight Particles */}
                {[15, 28, 44, 62, 76, 86].map((leftPct, idx) => (
                  <motion.div
                    key={leftPct}
                    initial={{ opacity: 0.2, y: 10 }}
                    animate={{ opacity: [0.2, 0.9, 0.3], y: [-6, -18, -6] }}
                    transition={{ duration: 2.5 + idx * 0.3, repeat: Infinity }}
                    style={{ left: `${leftPct}%`, top: `${18 + (idx % 3) * 12}%` }}
                    className="absolute text-amber-200"
                  >
                    <Sparkles className="w-4 h-4" />
                  </motion.div>
                ))}

                {/* Glowing Cozy Egg Nest */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pb-10">
                  <motion.div
                    animate={{ scale: [1, 1.05, 1], rotate: [0, -2, 2, 0] }}
                    transition={{ duration: 2.2, repeat: Infinity }}
                    className="relative"
                  >
                    <div
                      className="absolute -inset-6 rounded-full blur-2xl opacity-45"
                      style={{ backgroundColor: accentColor }}
                    />
                    <svg width="128" height="148" viewBox="0 0 128 148" className="relative drop-shadow-2xl">
                      <ellipse cx="64" cy="128" rx="48" ry="12" fill="#312E81" opacity="0.7" />
                      <path
                        d="M64 16 C36 16 20 60 20 92 C20 118 39 130 64 130 C89 130 108 118 108 92 C108 60 92 16 64 16 Z"
                        fill="#FEF3C7"
                        stroke="#F59E0B"
                        strokeWidth="4"
                      />
                      <path d="M36 74 Q64 88 92 74" fill="none" stroke={accentColor} strokeWidth="5" strokeLinecap="round" />
                      <circle cx="50" cy="54" r="6" fill="#FDE68A" />
                      <circle cx="78" cy="96" r="7" fill="#FDE68A" />
                    </svg>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* SCENE 2: Egg Cracking & Golden Light Burst */}
            {scene === 2 && (
              <motion.div
                key="scene-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0 bg-gradient-to-b from-indigo-950 via-slate-900 to-amber-950/50 flex items-center justify-center pb-10"
              >
                <motion.div
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: [0.6, 1.3, 1.7], opacity: [0.3, 0.85, 0.65] }}
                  transition={{ duration: 3.6 }}
                  className="absolute w-72 h-72 rounded-full bg-amber-300/35 blur-3xl"
                />

                <motion.div
                  animate={{
                    rotate: [-4, 5, -6, 6, -3, 0],
                    scale: [1, 1.04, 1.08, 1.12],
                  }}
                  transition={{ duration: 2.8, ease: 'easeInOut' }}
                  className="relative"
                >
                  <svg width="144" height="162" viewBox="0 0 128 148" className="drop-shadow-2xl">
                    <path
                      d="M64 16 C36 16 20 60 20 92 C20 118 39 130 64 130 C89 130 108 118 108 92 C108 60 92 16 64 16 Z"
                      fill="#FFFBEB"
                      stroke="#F59E0B"
                      strokeWidth="4"
                    />
                    {/* Glowing crack lines */}
                    <motion.path
                      d="M64 26 L54 48 L70 64 L52 84 L68 102"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 2.0 }}
                    />
                    <motion.path
                      d="M36 62 L54 68 L44 88"
                      fill="none"
                      stroke="#FBBF24"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.6, delay: 0.6 }}
                    />
                  </svg>
                </motion.div>
              </motion.div>
            )}

            {/* SCENE 3: Baby Pet Emerges! */}
            {scene === 3 && (
              <motion.div
                key="scene-3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0"
              >
                <img
                  src={ROOMS_META.studio.dayImg}
                  alt="Thú cưng sơ sinh chào đời"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/20 to-amber-500/15" />

                <div className="absolute inset-0 flex flex-col items-center justify-center pb-12">
                  <motion.div
                    initial={{ scale: 0.3, y: 40, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 16 }}
                    className="relative flex flex-col items-center"
                  >
                    <div className="px-4 py-1.5 rounded-xl bg-white/95 text-slate-900 text-xs font-bold shadow-lg mb-2">
                      Bé {pet.name} · {speciesLabel} (Sơ sinh)
                    </div>
                    <PetSprite
                      species={pet.species}
                      status="healthy"
                      animMode="play"
                      growthStage="baby"
                      size={172}
                    />
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* SCENE 4: 4 Rooms + Growth Lifecycle Journey */}
            {scene === 4 && (
              <motion.div
                key="scene-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0 bg-slate-900 p-5 sm:p-7 flex flex-col justify-between pb-24"
              >
                <div className="grid grid-cols-4 gap-2.5">
                  {(['studio', 'lounge', 'garden', 'spa'] as RoomId[]).map((rId, idx) => (
                    <motion.div
                      key={rId}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.2 }}
                      className="rounded-xl overflow-hidden border border-slate-700 bg-slate-800"
                    >
                      <img
                        src={ROOMS_META[rId].dayImg}
                        alt={ROOMS_META[rId].name}
                        referrerPolicy="no-referrer"
                        className="w-full h-16 sm:h-24 object-cover"
                      />
                      <div className="p-2">
                        <div className="text-[11px] font-bold text-white truncate">{ROOMS_META[rId].name}</div>
                        <div className="text-[10px] text-indigo-300 truncate">{ROOMS_META[rId].roleTitle}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-2.5 items-end">
                  {(['baby', 'junior', 'adult', 'master'] as GrowthStage[]).map((st, idx) => (
                    <motion.div
                      key={st}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.6 + idx * 0.3 }}
                      className="flex flex-col items-center bg-slate-800/80 border border-slate-700 rounded-xl py-2"
                    >
                      <PetSprite species={pet.species} status="healthy" animMode="idle" growthStage={st} size={68} />
                      <div className="text-[11px] font-bold text-amber-200">{GROWTH_STAGE_META[st].label.split(' ')[0]}</div>
                      <div className="text-[10px] font-mono text-slate-400">{GROWTH_STAGE_META[st].levelRange}</div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* SCENE 5: Welcome Home Finale */}
            {scene === 5 && (
              <motion.div
                key="scene-5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0"
              >
                <img
                  src={ROOMS_META.studio.dayImg}
                  alt="Ngôi nhà mới của thú cưng"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

                <div className="absolute inset-0 flex flex-col items-center justify-center pb-14">
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    className="flex flex-col items-center text-center"
                  >
                    <PetSprite
                      species={pet.species}
                      status="healthy"
                      animMode="play"
                      growthStage={pet.growthStage || 'baby'}
                      size={156}
                    />
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-white drop-shadow mt-1">
                      Chào mừng {pet.name} về nhà!
                    </h3>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Scrim Subtitle Overlay */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-5 pt-8 pb-4">
            <div className="text-[11px] font-semibold text-amber-300">{currentCaption.title}</div>
            <p className="text-xs sm:text-sm text-white font-medium mt-0.5 leading-relaxed">
              {currentCaption.subtitle}
            </p>
          </div>
        </div>

        {/* Cinema Controls & Timeline */}
        <div className="px-5 py-3.5 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 cursor-pointer"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{playing ? 'Tạm dừng' : 'Phát tiếp'}</span>
            </button>
            <button
              type="button"
              onClick={restartMovie}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xem lại</span>
            </button>
          </div>

          {/* Clickable Scene Progress Dots / Segments */}
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setScene(num)}
                aria-label={`Chuyển đến cảnh ${num}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  scene === num ? 'w-8 bg-amber-400' : num < scene ? 'w-4 bg-indigo-400' : 'w-4 bg-slate-700'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onFinish}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>{scene === TOTAL_SCENES ? (isReplay ? 'Quay lại phòng' : 'Xem hướng dẫn & Bắt đầu') : 'Vào phòng ngay'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
