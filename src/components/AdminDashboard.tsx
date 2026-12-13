import React, { useEffect, useState } from 'react';
import { CalendarPlus, PackagePlus, ShieldCheck, Target, Users } from 'lucide-react';
import { CATEGORY_LABELS, STATUS_META, type CatalogItem, type PetSpecies, type PetStatus } from '../types/game.ts';
import { apiRequest } from '../utils/api.ts';

interface AdminOverview {
  totalEmployees: number;
  activeEmployees: number;
  totalPets: number;
  healthyPets: number;
  criticalPets: number;
  totalCoins: number;
  actionsToday: number;
}

interface AdminEmployeeRow {
  id: number;
  email: string;
  character_name: string;
  department: string;
  coins: number;
  care_score: number;
  login_streak: number;
  is_active: number;
  pet_name: string | null;
  species: PetSpecies | null;
  level: number | null;
  health: number | null;
  status: PetStatus | null;
}

interface AdminMissionRow {
  id: number;
  title: string;
  description: string;
  metric_type: string;
  target_value: number;
  reward_coins: number;
  is_daily: number;
  is_active: number;
}

interface AdminEventRow {
  id: number;
  title: string;
  description: string;
  reward_coins: number;
  ends_at: number;
  is_active: number;
  participant_count: number;
}

export const AdminDashboard: React.FC = () => {
  const [section, setSection] = useState<'employees' | 'items' | 'missions' | 'events'>('employees');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [employees, setEmployees] = useState<AdminEmployeeRow[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [missions, setMissions] = useState<AdminMissionRow[]>([]);
  const [events, setEvents] = useState<AdminEventRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Forms
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<CatalogItem['category']>('food');
  const [newItemPrice, setNewItemPrice] = useState(30);
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemHunger, setNewItemHunger] = useState(25);

  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [newMissionDesc, setNewMissionDesc] = useState('');
  const [newMissionMetric, setNewMissionMetric] = useState('feed_count');
  const [newMissionTarget, setNewMissionTarget] = useState(2);
  const [newMissionCoins, setNewMissionCoins] = useState(40);

  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDesc, setNewEventDesc] = useState('');
  const [newEventCoins, setNewEventCoins] = useState(75);
  const [newEventDays, setNewEventDays] = useState(7);

  const loadAll = async () => {
    setError(null);
    try {
      const [ov, emp, it, mi, ev] = await Promise.all([
        apiRequest<{ overview: AdminOverview }>('/api/admin/overview'),
        apiRequest<{ employees: AdminEmployeeRow[] }>('/api/admin/employees'),
        apiRequest<{ items: CatalogItem[] }>('/api/admin/items'),
        apiRequest<{ missions: AdminMissionRow[] }>('/api/admin/missions'),
        apiRequest<{ events: AdminEventRow[] }>('/api/admin/events'),
      ]);
      setOverview(ov.overview);
      setEmployees(emp.employees);
      setItems(it.items);
      setMissions(mi.missions);
      setEvents(ev.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị.');
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const toggleEmployeeActive = async (emp: AdminEmployeeRow) => {
    await apiRequest(`/api/admin/employees/${emp.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: emp.is_active === 0 }),
    });
    setNotice(`Đã cập nhật trạng thái tài khoản ${emp.character_name}.`);
    await loadAll();
  };

  const grantBonusCoins = async (emp: AdminEmployeeRow) => {
    await apiRequest(`/api/admin/employees/${emp.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ bonusCoins: 50 }),
    });
    setNotice(`Đã thưởng +50 Xu cho ${emp.character_name}.`);
    await loadAll();
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admin/items', {
        method: 'POST',
        body: JSON.stringify({
          name: newItemName,
          category: newItemCategory,
          price: newItemPrice,
          description: newItemDesc || 'Vật phẩm mới trong cửa hàng công ty.',
          effectHunger: newItemCategory === 'food' || newItemCategory === 'premium_food' ? newItemHunger : 0,
        }),
      });
      setNewItemName('');
      setNewItemDesc('');
      setNotice('Đã thêm vật phẩm mới.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể thêm vật phẩm.');
    }
  };

  const toggleItemActive = async (item: CatalogItem) => {
    await apiRequest(`/api/admin/items/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: item.is_active === 0 }),
    });
    await loadAll();
  };

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admin/missions', {
        method: 'POST',
        body: JSON.stringify({
          title: newMissionTitle,
          description: newMissionDesc,
          metricType: newMissionMetric,
          targetValue: newMissionTarget,
          rewardCoins: newMissionCoins,
          isDaily: true,
        }),
      });
      setNewMissionTitle('');
      setNewMissionDesc('');
      setNotice('Đã tạo nhiệm vụ mới.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo nhiệm vụ.');
    }
  };

  const toggleMissionActive = async (m: AdminMissionRow) => {
    await apiRequest(`/api/admin/missions/${m.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: m.is_active === 0 }),
    });
    await loadAll();
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admin/events', {
        method: 'POST',
        body: JSON.stringify({
          title: newEventTitle,
          description: newEventDesc,
          rewardCoins: newEventCoins,
          durationDays: newEventDays,
        }),
      });
      setNewEventTitle('');
      setNewEventDesc('');
      setNotice('Đã phát động sự kiện công ty mới!');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo sự kiện.');
    }
  };

  const toggleEventActive = async (ev: AdminEventRow) => {
    await apiRequest(`/api/admin/events/${ev.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: ev.is_active === 0 }),
    });
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            Bảng Điều Khiển Quản Trị Công Ty
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Theo dõi nhân viên, tình trạng thú cưng, cửa hàng vật phẩm, nhiệm vụ và sự kiện nội bộ.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
          {(
            [
              ['employees', 'Nhân viên & Pet'],
              ['items', 'Vật phẩm'],
              ['missions', 'Nhiệm vụ'],
              ['events', 'Sự kiện'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                section === key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* Overview Stats */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            ['Nhân viên hoạt động', `${overview.activeEmployees}/${overview.totalEmployees}`],
            ['Tổng thú cưng', String(overview.totalPets)],
            ['Thú cưng khỏe mạnh', String(overview.healthyPets)],
            ['Cần hỗ trợ / Nguy kịch', String(overview.criticalPets)],
            ['Hoạt động hôm nay', String(overview.actionsToday)],
            ['Tổng Xu lưu hành', `${overview.totalCoins} Xu`],
          ].map(([label, val]) => (
            <div key={label} className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{label}</div>
              <div className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">{val}</div>
            </div>
          ))}
        </div>
      )}

      {/* Section: Employees */}
      {section === 'employees' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">Danh sách nhân viên & Thú cưng</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold">Nhân viên</th>
                  <th className="py-3 px-4 font-semibold">Phòng ban</th>
                  <th className="py-3 px-4 font-semibold">Thú cưng</th>
                  <th className="py-3 px-4 font-semibold">Sức khỏe</th>
                  <th className="py-3 px-4 font-semibold">Xu / Điểm</th>
                  <th className="py-3 px-4 font-semibold">Trạng thái</th>
                  <th className="py-3 px-4 font-semibold text-right">Quản lý</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{emp.character_name}</div>
                      <div className="text-slate-400">{emp.email}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{emp.department}</td>
                    <td className="py-3 px-4">
                      {emp.pet_name ? (
                        <span>
                          <strong>{emp.pet_name}</strong> · Lv.{emp.level}
                        </span>
                      ) : (
                        <span className="text-slate-400">Chưa có</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">
                      {emp.health !== null && emp.status ? (
                        <span className={STATUS_META[emp.status].colorClass}>
                          {Math.round(emp.health)}% · {STATUS_META[emp.status].label}
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">
                      {emp.coins} Xu · {emp.care_score}đ
                    </td>
                    <td className="py-3 px-4">
                      <span className={emp.is_active ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>
                        {emp.is_active ? 'Đang hoạt động' : 'Tạm khóa'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => grantBonusCoins(emp)}
                        className="px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold cursor-pointer"
                      >
                        +50 Xu
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleEmployeeActive(emp)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                      >
                        {emp.is_active ? 'Khóa' : 'Mở khóa'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Section: Items */}
      {section === 'items' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreateItem} className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 h-fit">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <PackagePlus className="w-4 h-4 text-indigo-600" />
              Thêm vật phẩm mới
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tên vật phẩm</label>
              <input
                type="text"
                required
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Ví dụ: Bánh Mì Pate"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Danh mục</label>
                <select
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value as CatalogItem['category'])}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Giá (Xu)</label>
                <input
                  type="number"
                  min={1}
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>
            </div>
            {(newItemCategory === 'food' || newItemCategory === 'premium_food') && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hồi phục Độ no (+)</label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={newItemHunger}
                  onChange={(e) => setNewItemHunger(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mô tả công dụng</label>
              <textarea
                rows={2}
                value={newItemDesc}
                onChange={(e) => setNewItemDesc(e.target.value)}
                placeholder="Mô tả ngắn gọn công dụng..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              Thêm vào cửa hàng
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">Danh mục vật phẩm ({items.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Tên</th>
                    <th className="py-2.5 px-4 font-semibold">Loại</th>
                    <th className="py-2.5 px-4 font-semibold">Giá</th>
                    <th className="py-2.5 px-4 font-semibold">Trạng thái</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{item.name}</td>
                      <td className="py-2.5 px-4 text-slate-600">{CATEGORY_LABELS[item.category]}</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums">{item.price} Xu</td>
                      <td className="py-2.5 px-4">
                        <span className={item.is_active ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                          {item.is_active ? 'Đang bán' : 'Đã ẩn'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => toggleItemActive(item)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                        >
                          {item.is_active ? 'Ẩn' : 'Mở bán'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Section: Missions */}
      {section === 'missions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreateMission} className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 h-fit">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-4 h-4 text-indigo-600" />
              Tạo nhiệm vụ mới
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tiêu đề</label>
              <input
                type="text"
                required
                value={newMissionTitle}
                onChange={(e) => setNewMissionTitle(e.target.value)}
                placeholder="Chăm sóc giờ nghỉ trưa"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mô tả</label>
              <input
                type="text"
                required
                value={newMissionDesc}
                onChange={(e) => setNewMissionDesc(e.target.value)}
                placeholder="Cho thú cưng ăn 3 lần hôm nay"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Loại</label>
                <select
                  value={newMissionMetric}
                  onChange={(e) => setNewMissionMetric(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  <option value="feed_count">Cho ăn</option>
                  <option value="play_count">Vui chơi</option>
                  <option value="clean_count">Tắm rửa</option>
                  <option value="gift_count">Tặng quà</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mục tiêu</label>
                <input
                  type="number"
                  min={1}
                  value={newMissionTarget}
                  onChange={(e) => setNewMissionTarget(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Thưởng Xu</label>
                <input
                  type="number"
                  min={5}
                  value={newMissionCoins}
                  onChange={(e) => setNewMissionCoins(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              Phát hành nhiệm vụ
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900">Danh sách nhiệm vụ</h2>
            <div className="divide-y divide-slate-100">
              {missions.map((m) => (
                <div key={m.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{m.title}</div>
                    <div className="text-slate-500">
                      {m.description} · Thưởng {m.reward_coins} Xu
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleMissionActive(m)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold cursor-pointer shrink-0"
                  >
                    {m.is_active ? 'Tạm dừng' : 'Kích hoạt'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Section: Events */}
      {section === 'events' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreateEvent} className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 h-fit">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CalendarPlus className="w-4 h-4 text-indigo-600" />
              Tổ chức sự kiện công ty
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tên sự kiện</label>
              <input
                type="text"
                required
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                placeholder="Ngày Hội Thú Cưng Tháng 12"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nội dung</label>
              <textarea
                rows={2}
                required
                value={newEventDesc}
                onChange={(e) => setNewEventDesc(e.target.value)}
                placeholder="Mô tả thể lệ và mục tiêu gắn kết..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Thưởng (Xu)</label>
                <input
                  type="number"
                  min={10}
                  value={newEventCoins}
                  onChange={(e) => setNewEventCoins(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Số ngày diễn ra</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={newEventDays}
                  onChange={(e) => setNewEventDays(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              Phát động sự kiện
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900">Sự kiện đang quản lý</h2>
            <div className="divide-y divide-slate-100">
              {events.map((ev) => (
                <div key={ev.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{ev.title}</div>
                    <div className="text-slate-500 mt-0.5">
                      {ev.description} · Thưởng {ev.reward_coins} Xu · {ev.participant_count} người tham gia
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleEventActive(ev)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold cursor-pointer shrink-0"
                  >
                    {ev.is_active ? 'Đang mở · Đóng' : 'Đã đóng · Mở'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
