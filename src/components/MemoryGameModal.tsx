import React, { useEffect, useState } from 'react';
import { Brain, RotateCcw, X } from 'lucide-react';
import { soundFX } from '../utils/sound.ts';
import { ItemArtwork } from './ItemArtwork.tsx';

interface MemoryGameModalProps {
  petName: string;
  onFinish: (score: number) => Promise<void>;
  onClose: () => void;
}

interface CardTile {
  uid: number;
  iconKey: string;
  label: string;
  flipped: boolean;
  matched: boolean;
}

const DECK_PAIRS: Array<{ iconKey: string; label: string }> = [
  { iconKey: 'biscuit', label: 'Bánh quy' },
  { iconKey: 'salmon', label: 'Cá hồi' },
  { iconKey: 'yarn', label: 'Cuộn len' },
  { iconKey: 'crown', label: 'Vương miện' },
  { iconKey: 'plant', label: 'Cây xanh' },
  { iconKey: 'phoenix', label: 'Phượng hoàng' },
];

function createShuffledDeck(): CardTile[] {
  const doubled = [...DECK_PAIRS, ...DECK_PAIRS].map((item, index) => ({
    uid: index + 1,
    iconKey: item.iconKey,
    label: item.label,
    flipped: false,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

export const MemoryGameModal: React.FC<MemoryGameModalProps> = ({ petName, onFinish, onClose }) => {
  const [cards, setCards] = useState<CardTile[]>(() => createShuffledDeck());
  const [selected, setSelected] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const matchedPairs = cards.filter((c) => c.matched).length / 2;
  const completed = matchedPairs === DECK_PAIRS.length;
  const computedScore = Math.max(12, Math.min(40, 42 - Math.max(0, moves - 6) * 2));

  useEffect(() => {
    if (selected.length !== 2) return;
    const [firstIdx, secondIdx] = selected;
    const first = cards[firstIdx];
    const second = cards[secondIdx];
    if (!first || !second) return;

    setLocked(true);
    setMoves((m) => m + 1);

    if (first.iconKey === second.iconKey) {
      soundFX.playCoin();
      window.setTimeout(() => {
        setCards((prev) =>
          prev.map((card, idx) =>
            idx === firstIdx || idx === secondIdx ? { ...card, matched: true } : card
          )
        );
        setSelected([]);
        setLocked(false);
      }, 260);
    } else {
      window.setTimeout(() => {
        setCards((prev) =>
          prev.map((card, idx) =>
            idx === firstIdx || idx === secondIdx ? { ...card, flipped: false } : card
          )
        );
        setSelected([]);
        setLocked(false);
      }, 650);
    }
  }, [selected, cards]);

  const handleCardClick = (index: number) => {
    if (locked || completed) return;
    const card = cards[index];
    if (!card || card.flipped || card.matched) return;

    soundFX.playTap();
    setCards((prev) => prev.map((c, idx) => (idx === index ? { ...c, flipped: true } : c)));
    setSelected((prev) => [...prev, index]);
  };

  const resetDeck = () => {
    setCards(createShuffledDeck());
    setSelected([]);
    setMoves(0);
    setLocked(false);
  };

  const handleClaim = async () => {
    setSubmitting(true);
    try {
      await onFinish(computedScore);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Brain className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Lật Thẻ Đồng Hành cùng {petName}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trò chơi"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="text-slate-600">
              Cặp đã ghép:{' '}
              <strong className="font-mono tabular-nums text-indigo-700">
                {matchedPairs}/{DECK_PAIRS.length}
              </strong>
            </span>
            <span className="text-slate-600">
              Số lượt lật: <strong className="font-mono tabular-nums text-slate-900">{moves}</strong>
            </span>
            <button
              type="button"
              onClick={resetDeck}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Xếp lại
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
            {cards.map((card, index) => {
              const revealed = card.flipped || card.matched;
              return (
                <button
                  key={card.uid}
                  type="button"
                  disabled={revealed || locked}
                  onClick={() => handleCardClick(index)}
                  className={`aspect-square rounded-xl border flex flex-col items-center justify-center p-2 transition-transform duration-150 cursor-pointer ${
                    card.matched
                      ? 'bg-emerald-50 border-emerald-300 scale-95'
                      : revealed
                        ? 'bg-white border-indigo-400'
                        : 'bg-indigo-600 hover:bg-indigo-700 border-indigo-700 text-white'
                  }`}
                >
                  {revealed ? (
                    <>
                      <ItemArtwork iconKey={card.iconKey} className="w-10 h-10 sm:w-12 sm:h-12" />
                      <span className="text-[10px] font-semibold text-slate-700 mt-1 truncate max-w-full">
                        {card.label}
                      </span>
                    </>
                  ) : (
                    <span className="font-display text-lg font-bold tracking-tight text-indigo-100">?</span>
                  )}
                </button>
              );
            })}
          </div>

          {completed ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-emerald-950">
                  Xuất sắc! Hoàn thành trong {moves} lượt
                </div>
                <div className="text-xs text-emerald-800 mt-0.5">
                  Điểm thưởng: <strong className="font-mono">{computedScore} điểm</strong> · Cộng Vui vẻ, Thân thiết và Xu.
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleClaim}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Đang lưu...' : 'Nhận thưởng ngay'}
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center">
              Tìm 6 cặp thẻ vật phẩm giống nhau với ít lượt lật nhất để đạt điểm thưởng tối đa.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
