export type PetSpecies = 'mochi_cat' | 'corgi_pup' | 'cloud_bunny' | 'pebble_fox';
export type PetStatus = 'healthy' | 'hungry' | 'sick' | 'critical' | 'dead';
export type GrowthStage = 'baby' | 'junior' | 'adult' | 'master';
export type RoomId = 'studio' | 'spa' | 'garden' | 'lounge';

export interface UserProfile {
  id: number;
  email: string;
  characterName: string;
  department: string;
  role: 'employee' | 'admin';
  coins: number;
  careScore: number;
  loginStreak: number;
  canClaimDaily: boolean;
  dailyRewardCoins: number;
  dailySchedule: number[];
  tutorialSeen?: boolean;
}

export interface PetData {
  id: number;
  user_id: number;
  name: string;
  species: PetSpecies;
  level: number;
  growthStage?: GrowthStage;
  xp: number;
  xpNeeded: number;
  hunger: number;
  happiness: number;
  energy: number;
  hygiene: number;
  health: number;
  affection: number;
  is_sleeping: number;
  status: PetStatus;
  current_room?: RoomId;
  equipped_hat: string | null;
  equipped_accessory: string | null;
  equipped_bed: string | null;
  equipped_decor: string | null;
  last_tick_at: number;
  last_trick_at?: number;
  last_bubble_at?: number;
  daily_combo_date?: string | null;
}

export const GROWTH_STAGE_META: Record<
  GrowthStage,
  { label: string; levelRange: string; description: string; visualScale: number }
> = {
  baby: {
    label: 'Sơ sinh (Bé con)',
    levelRange: 'Lv.1 – 2',
    description: 'Nhỏ nhắn ngây thơ, cần bạn chăm chút từng bữa ăn và giấc ngủ.',
    visualScale: 0.78,
  },
  junior: {
    label: 'Thiếu niên',
    levelRange: 'Lv.3 – 5',
    description: 'Lanh lợi, thích chạy nhảy và khám phá các căn phòng mới.',
    visualScale: 0.92,
  },
  adult: {
    label: 'Trưởng thành',
    levelRange: 'Lv.6 – 9',
    description: 'Khỏe khoắn, chững chạc và đồng hành thân thiết cùng bạn mỗi ngày.',
    visualScale: 1.04,
  },
  master: {
    label: 'Huyền thoại',
    levelRange: 'Lv.10+',
    description: 'Biểu tượng gắn kết công sở với hào quang vàng rực rỡ.',
    visualScale: 1.12,
  },
};

export const ROOMS_META: Record<
  RoomId,
  {
    name: string;
    roleTitle: string;
    bonusLabel: string;
    dayImg: string;
    nightImg?: string;
  }
> = {
  studio: {
    name: 'Phòng Ngủ Ấm Áp',
    roleTitle: 'Nghỉ ngơi & Y tế',
    bonusLabel: 'Đi ngủ hồi Năng lượng (+22%/giờ) & Chữa bệnh',
    dayImg: '/src/assets/images/room_day_cozy_1797147123928.jpg',
    nightImg: '/src/assets/images/room_night_cozy_1797147124796.jpg',
  },
  lounge: {
    name: 'Góc Lounge Công Sở',
    roleTitle: 'Ăn uống & Nạp năng lượng',
    bonusLabel: 'Cho ăn tăng Độ no (+4 XP & +3 Thân thiết thưởng Lounge)',
    dayImg: '/src/assets/images/room_office_lounge_1797148068087.jpg',
  },
  garden: {
    name: 'Khu Vườn Sân Chơi',
    roleTitle: 'Vui chơi & Biểu diễn',
    bonusLabel: 'Mini-game, Đồ chơi & Biểu diễn (+6 Vui vẻ & +5 XP)',
    dayImg: '/src/assets/images/room_garden_play_1797148067291.jpg',
  },
  spa: {
    name: 'Phòng Tắm & Spa',
    roleTitle: 'Tắm rửa & Vệ sinh',
    bonusLabel: 'Tắm bọt Spa (+50 Vệ sinh, +9 Vui vẻ & +12 Xu)',
    dayImg: '/src/assets/images/room_spa_bath_1797148066415.jpg',
  },
};

export interface CatalogItem {
  id: number;
  slug: string;
  name: string;
  category: 'food' | 'premium_food' | 'toy' | 'medicine' | 'decor' | 'clothing' | 'bed' | 'revival';
  price: number;
  description: string;
  effect_hunger: number;
  effect_happiness: number;
  effect_energy: number;
  effect_hygiene: number;
  effect_health: number;
  effect_affection: number;
  icon_key: string;
  is_active: number;
  owned_quantity?: number;
  quantity?: number;
}

export interface MissionItem {
  id: number;
  code: string;
  title: string;
  description: string;
  metric_type: string;
  target_value: number;
  reward_coins: number;
  reward_xp: number;
  is_daily: number;
  progress: number;
  claimed: number;
}

export interface CareLogItem {
  id: number;
  action: string;
  details: string;
  coins_delta: number;
  created_at: number;
}

export interface AchievementItem {
  id: number;
  code: string;
  title: string;
  unlocked_at: number;
}

export interface CompanyEventItem {
  id: number;
  title: string;
  description: string;
  reward_coins: number;
  starts_at: number;
  ends_at: number;
  joined: number;
}

export interface GameStateResponse {
  user: UserProfile;
  pet: PetData | null;
  inventory: CatalogItem[];
  missions: MissionItem[];
  logs: CareLogItem[];
  achievements: AchievementItem[];
  events: CompanyEventItem[];
}

export interface ColleagueSummary {
  user_id: number;
  character_name: string;
  department: string;
  care_score: number;
  login_streak: number;
  pet_id: number;
  pet_name: string;
  species: PetSpecies;
  level: number;
  health: number;
  happiness: number;
  affection: number;
  status: PetStatus;
  current_room?: RoomId;
  growthStage?: GrowthStage;
  equipped_hat: string | null;
  equipped_accessory: string | null;
  equipped_bed: string | null;
  equipped_decor: string | null;
  is_sleeping: number;
  isMe: boolean;
  giftedToday: boolean;
}

export const SPECIES_META: Record<PetSpecies, { label: string; trait: string; accent: string }> = {
  mochi_cat: {
    label: 'Mèo Mochi',
    trait: 'Điềm tĩnh, thích nằm nắng bên cửa sổ',
    accent: '#F59E0B',
  },
  corgi_pup: {
    label: 'Cún Corgi',
    trait: 'Năng động, vẫy đuôi đón bạn mỗi sáng',
    accent: '#D97706',
  },
  cloud_bunny: {
    label: 'Thỏ Mây Trắng',
    trait: 'Dịu dàng, yêu thích đồ chơi mềm mại',
    accent: '#EC4899',
  },
  pebble_fox: {
    label: 'Cáo Đỏ Nhỏ',
    trait: 'Thông minh, tò mò với mọi góc phòng',
    accent: '#EA580C',
  },
};

export const STATUS_META: Record<PetStatus, { label: string; colorClass: string; barClass: string }> = {
  healthy: { label: 'Khỏe mạnh', colorClass: 'text-emerald-700', barClass: 'bg-emerald-500' },
  hungry: { label: 'Đang đói', colorClass: 'text-amber-700', barClass: 'bg-amber-500' },
  sick: { label: 'Sức khỏe yếu', colorClass: 'text-orange-700', barClass: 'bg-orange-500' },
  critical: { label: 'Nguy kịch', colorClass: 'text-rose-700', barClass: 'bg-rose-600' },
  dead: { label: 'Kiệt sức (Cần hồi sinh)', colorClass: 'text-slate-600', barClass: 'bg-slate-400' },
};

export const CATEGORY_LABELS: Record<CatalogItem['category'], string> = {
  food: 'Thức ăn thường',
  premium_food: 'Thức ăn cao cấp',
  toy: 'Đồ chơi',
  medicine: 'Thuốc chữa bệnh',
  decor: 'Trang trí phòng',
  clothing: 'Phụ kiện & Trang phục',
  bed: 'Giường ngủ',
  revival: 'Vật phẩm hồi sinh',
};
