import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { PetSpecies } from '../types/game.ts';
import { soundFX } from '../utils/sound.ts';
import { PetSprite } from './PetSprite.tsx';

interface MiniGameModalProps {
  petName: string;
  species: PetSpecies;
  onFinish: (score: number) => Promise<void>;
  onClose: () => void;
}

interface FallingObject {
  id: number;
  x: number;
  y: number;
  speed: number;
  kind: 'star' | 'treat' | 'alarm';
}

export const MiniGameModal: React.FC<MiniGameModalProps> = ({ petName, species, onFinish, onClose }) => {
  const [phase, setPhase] = useState<'READY' | 'PLAYING' | 'SUMMARY'>('READY');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [playerX, setPlayerX] = useState(50);
  const [items, setItems] = useState<FallingObject[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const playerXRef = useRef(50);
  const scoreRef = useRef(0);
  const areaRef = useRef<HTMLDivElement | null>(null);
  const nextIdRef = useRef(1);

  const movePlayer = (nextX: number) => {
    const clamped = Math.max(10, Math.min(90, nextX));
    playerXRef.current = clamped;
    setPlayerX(clamped);
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        movePlayer(playerXRef.current - 8);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        movePlayer(playerXRef.current + 8);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const countdown = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('SUMMARY');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const spawner = window.setInterval(() => {
      const roll = Math.random();
      const kind: FallingObject['kind'] = roll < 0.22 ? 'alarm' : roll < 0.55 ? 'treat' : 'star';
      setItems((prev) => [
        ...prev,
        {
          id: nextIdRef.current++,
          x: 10 + Math.random() * 80,
          y: -6,
          speed: 1.7 + Math.random() * 1.4,
          kind,
        },
      ]);
    }, 520);

    const tick = window.setInterval(() => {
      setItems((prev) => {
        const next: FallingObject[] = [];
        for (const obj of prev) {
          const ny = obj.y + obj.speed;
          const hitPlayer = ny >= 74 && ny <= 90 && Math.abs(obj.x - playerXRef.current) <= 11;
          if (hitPlayer) {
            if (obj.kind === 'alarm') {
              scoreRef.current = Math.max(0, scoreRef.current - 2);
              soundFX.playAlert();
            } else {
              scoreRef.current += obj.kind === 'treat' ? 2 : 1;
              soundFX.playCoin();
            }
            setScore(scoreRef.current);
            continue;
          }
          if (ny < 102) {
            next.push({ ...obj, y: ny });
          }
        }
        return next;
      });
    }, 32);

    return () => {
      window.clearInterval(countdown);
      window.clearInterval(spawner);
      window.clearInterval(tick);
    };
  }, [phase]);

  const startRound = () => {
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(20);
    setItems([]);
    movePlayer(50);
    setPhase('PLAYING');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'PLAYING' || !areaRef.current) return;
    const rect = areaRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    movePlayer(pct);
  };

  const handleClaimResult = async () => {
    setSubmitting(true);
    try {
      await onFinish(score);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Mini-game Hứng Sao cùng {petName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng mini-game"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {phase === 'READY' && (
            <div className="text-center py-8 space-y-4">
              <div className="flex justify-center">
                <PetSprite species={species} status="healthy" animMode="play" size={128} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Sẵn sàng vui chơi!</h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Di chuyển chuột, chạm màn hình hoặc bấm phím mũi tên trái/phải để giúp {petName} hứng Ngôi sao (+1) và Bánh thưởng (+2). Tránh Đồng hồ báo thức (-2).
              </p>
              <button
                type="button"
                onClick={startRound}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Bắt đầu chơi (20 giây)
              </button>
            </div>
          )}

          {phase === 'PLAYING' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span className="font-mono tabular-nums text-indigo-700">Điểm: {score}</span>
                <span className="font-mono tabular-nums text-slate-700">Thời gian: {timeLeft}s</span>
              </div>

              <div
                ref={areaRef}
                onPointerMove={handlePointerMove}
                onPointerDown={handlePointerMove}
                className="relative h-80 sm:h-96 rounded-2xl bg-gradient-to-b from-indigo-950 via-indigo-900 to-slate-900 overflow-hidden touch-none select-none cursor-ew-resize"
              >
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ left: `${item.x}%`, top: `${item.y}%` }}
                  >
                    {item.kind === 'star' && (
                      <svg viewBox="0 0 32 32" className="w-7 h-7 drop-shadow">
                        <path
                          d="M16 3l3.8 7.8 8.6 1.2-6.2 6 1.5 8.5L16 22.5l-7.7 4 1.5-8.5-6.2-6 8.6-1.2L16 3Z"
                          fill="#FACC15"
                          stroke="#CA8A04"
                          strokeWidth="1.5"
                        />
                      </svg>
                    )}
                    {item.kind === 'treat' && (
                      <svg viewBox="0 0 32 32" className="w-7 h-7 drop-shadow">
                        <circle cx="16" cy="16" r="11" fill="#FB7185" stroke="#BE123C" strokeWidth="2" />
                        <circle cx="16" cy="16" r="5" fill="#FFF1F2" />
                      </svg>
                    )}
                    {item.kind === 'alarm' && (
                      <svg viewBox="0 0 32 32" className="w-7 h-7 drop-shadow">
                        <circle cx="16" cy="17" r="10" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" />
                        <path d="M16 12v5l3 2" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    )}
                  </div>
                ))}

                <div
                  className="absolute bottom-2 -translate-x-1/2 pointer-events-none"
                  style={{ left: `${playerX}%` }}
                >
                  <PetSprite species={species} status="healthy" animMode="play" size={88} />
                </div>
              </div>
            </div>
          )}

          {phase === 'SUMMARY' && (
            <div className="text-center py-8 space-y-4">
              <div className="flex justify-center">
                <PetSprite species={species} status="healthy" animMode="play" size={118} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Kết thúc lượt chơi!</h3>
              <p className="text-sm text-slate-600">
                Bạn và {petName} đạt <strong className="font-mono text-indigo-700">{score} điểm</strong>. Phần thưởng Xu và độ Vui vẻ sẽ được cộng trực tiếp vào tài khoản.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleClaimResult}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Đang lưu kết quả...' : 'Nhận thưởng & Quay lại phòng'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
