import React from 'react';
import { Package } from 'lucide-react';
import { CATEGORY_LABELS, type CatalogItem, type PetData } from '../types/game.ts';
import { ItemArtwork } from './ItemArtwork.tsx';

interface InventoryPanelProps {
  pet: PetData;
  inventory: CatalogItem[];
  busy: boolean;
  onFeed: (slug: string) => void;
  onPlayToy: (slug: string) => void;
  onHeal: (slug: string) => void;
  onRevive: () => void;
  onEquip: (slug: string) => void;
  onOpenShop: () => void;
}

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  pet,
  inventory,
  busy,
  onFeed,
  onPlayToy,
  onHeal,
  onRevive,
  onEquip,
  onOpenShop,
}) => {
  const isEquipped = (item: CatalogItem): boolean => {
    return (
      pet.equipped_hat === item.slug ||
      pet.equipped_accessory === item.slug ||
      pet.equipped_bed === item.slug ||
      pet.equipped_decor === item.slug
    );
  };

  const renderActionButton = (item: CatalogItem) => {
    if (item.category === 'food' || item.category === 'premium_food') {
      return (
        <button
          type="button"
          disabled={busy || pet.status === 'dead' || pet.is_sleeping === 1}
          onClick={() => onFeed(item.slug)}
          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45"
        >
          Cho ăn
        </button>
      );
    }
    if (item.category === 'toy') {
      return (
        <button
          type="button"
          disabled={busy || pet.status === 'dead' || pet.is_sleeping === 1}
          onClick={() => onPlayToy(item.slug)}
          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45"
        >
          Chơi cùng
        </button>
      );
    }
    if (item.category === 'medicine') {
      return (
        <button
          type="button"
          disabled={busy || pet.status === 'dead'}
          onClick={() => onHeal(item.slug)}
          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45"
        >
          Sử dụng
        </button>
      );
    }
    if (item.category === 'revival') {
      return (
        <button
          type="button"
          disabled={busy || pet.status !== 'dead'}
          onClick={onRevive}
          className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45"
        >
          Hồi sinh
        </button>
      );
    }

    const equipped = isEquipped(item);
    return (
      <button
        type="button"
        disabled={busy}
        onClick={() => onEquip(item.slug)}
        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
          equipped
            ? 'bg-slate-900 text-white hover:bg-slate-800'
            : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
        }`}
      >
        {equipped ? 'Đang dùng · Tháo' : 'Trang bị'}
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-indigo-600" />
            Kho đồ cá nhân
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Sử dụng vật phẩm tiêu hao hoặc trang bị quần áo, giường ngủ và đồ trang trí cho {pet.name}.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenShop}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          Đi tới Cửa hàng
        </button>
      </div>

      {inventory.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">Kho đồ của bạn hiện đang trống.</p>
          <button
            type="button"
            onClick={onOpenShop}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Mua vật phẩm đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {inventory.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <ItemArtwork iconKey={item.icon_key} className="w-12 h-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-900 truncate">{item.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {CATEGORY_LABELS[item.category]} · Số lượng: <span className="font-mono font-semibold">{item.quantity}</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.description}</p>
                </div>
              </div>

              <div className="flex items-center justify-end pt-3 border-t border-slate-100">
                {renderActionButton(item)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
