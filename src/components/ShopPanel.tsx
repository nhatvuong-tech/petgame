import React, { useEffect, useMemo, useState } from 'react';
import { Coins, ShoppingBag } from 'lucide-react';
import { CATEGORY_LABELS, type CatalogItem } from '../types/game.ts';
import { apiRequest } from '../utils/api.ts';
import { ItemArtwork } from './ItemArtwork.tsx';

interface ShopPanelProps {
  coins: number;
  onBuy: (itemId: number, quantity: number) => Promise<void>;
}

const CATEGORY_ORDER: Array<'all' | CatalogItem['category']> = [
  'all',
  'food',
  'premium_food',
  'toy',
  'medicine',
  'clothing',
  'bed',
  'decor',
  'revival',
];

export const ShopPanel: React.FC<ShopPanelProps> = ({ coins, onBuy }) => {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | CatalogItem['category']>('all');
  const [buyingId, setBuyingId] = useState<number | null>(null);

  const loadShop = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ items: CatalogItem[] }>('/api/game/shop');
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải cửa hàng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadShop();
  }, []);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.category === filter);
  }, [items, filter]);

  const handleBuy = async (item: CatalogItem) => {
    setBuyingId(item.id);
    try {
      await onBuy(item.id, 1);
      await loadShop();
    } finally {
      setBuyingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-indigo-600" />
            Cửa hàng Vật phẩm
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Mua thức ăn, đồ chơi, thuốc chữa bệnh, trang phục, giường ngủ và đồ trang trí cho căn phòng.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2">
          <Coins className="w-4 h-4 text-amber-600" />
          <span className="text-xs text-amber-800">Số dư:</span>
          <span className="font-mono tabular-nums font-bold text-amber-950">{coins} Xu</span>
        </div>
      </div>

      {/* Category segmented filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORY_ORDER.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === cat
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {cat === 'all' ? 'Tất cả' : CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          Đang tải danh mục cửa hàng...
        </div>
      ) : error ? (
        <div className="bg-white border border-rose-200 rounded-2xl p-6 text-sm text-rose-700">{error}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const isPermanent = ['clothing', 'decor', 'bed'].includes(item.category);
            const alreadyOwnedPermanent = isPermanent && (item.owned_quantity || 0) > 0;
            const cantAfford = coins < item.price;

            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <ItemArtwork iconKey={item.icon_key} className="w-12 h-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{item.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {CATEGORY_LABELS[item.category]} · Trong kho: <span className="font-mono">{item.owned_quantity || 0}</span>
                    </p>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="font-mono tabular-nums font-bold text-sm text-amber-700">{item.price} Xu</span>

                  <button
                    type="button"
                    disabled={buyingId === item.id || alreadyOwnedPermanent || cantAfford}
                    onClick={() => handleBuy(item)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                      alreadyOwnedPermanent
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : cantAfford
                          ? 'bg-slate-100 text-slate-400'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    {alreadyOwnedPermanent
                      ? 'Đã sở hữu'
                      : buyingId === item.id
                        ? 'Đang mua...'
                        : cantAfford
                          ? 'Chưa đủ Xu'
                          : 'Mua ngay'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
