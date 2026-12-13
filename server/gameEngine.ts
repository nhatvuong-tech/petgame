import { db } from './db.ts';

export type PetSpecies = 'mochi_cat' | 'corgi_pup' | 'cloud_bunny' | 'pebble_fox';
export type PetStatus = 'healthy' | 'hungry' | 'sick' | 'critical' | 'dead';
export type GrowthStage = 'baby' | 'junior' | 'adult' | 'master';
export type RoomId = 'studio' | 'spa' | 'garden' | 'lounge';

export interface PetRecord {
  id: number;
  user_id: number;
  name: string;
  species: PetSpecies;
  level: number;
  xp: number;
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
  last_petted_at: number;
  last_trick_at?: number;
  last_bubble_at?: number;
  daily_combo_date?: string | null;
  created_at: number;
}

export interface ItemRecord {
  id: number;
  slug: string;
  name: string;
  category: string;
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
}

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, val));
}

export function getTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function xpNeededForLevel(level: number): number {
  return 45 + (level - 1) * 35;
}

export function getGrowthStage(level: number): GrowthStage {
  if (level >= 10) return 'master';
  if (level >= 6) return 'adult';
  if (level >= 3) return 'junior';
  return 'baby';
}

export function derivePetStatus(pet: Pick<PetRecord, 'hunger' | 'hygiene' | 'health' | 'energy'>): PetStatus {
  if (pet.health <= 0) return 'dead';
  if (pet.health <= 25) return 'critical';
  if (pet.health <= 55 || pet.hygiene <= 15) return 'sick';
  if (pet.hunger <= 30) return 'hungry';
  return 'healthy';
}

/**
 * Computes real-time elapsed decay since pet.last_tick_at and persists updated stats.
 * Runs authoritatively on the server whenever pet data is fetched or an action occurs.
 */
export function syncPetStats(petId: number): PetRecord | null {
  const pet = db.prepare('SELECT * FROM pets WHERE id = ?').get(petId) as PetRecord | undefined;
  if (!pet) return null;

  const now = Date.now();
  const elapsedMs = Math.max(0, now - pet.last_tick_at);
  // Apply updates if at least 10 seconds passed (prevents unnecessary DB writes on rapid refreshes)
  if (elapsedMs < 10_000) {
    return pet;
  }

  if (pet.status === 'dead' || pet.health <= 0) {
    db.prepare('UPDATE pets SET health = 0, status = ?, is_sleeping = 0, last_tick_at = ? WHERE id = ?').run(
      'dead',
      now,
      pet.id
    );
    return db.prepare('SELECT * FROM pets WHERE id = ?').get(pet.id) as unknown as PetRecord;
  }

  const elapsedMinutes = Math.min(elapsedMs / 60_000, 60 * 72); // Cap catch-up simulation at 72 hours
  let hunger = pet.hunger;
  let happiness = pet.happiness;
  let energy = pet.energy;
  let hygiene = pet.hygiene;
  let health = pet.health;
  let isSleeping = pet.is_sleeping;

  // Simulate in 5-minute slices for accurate progressive neglect penalties
  const stepMinutes = 5;
  let remaining = elapsedMinutes;
  while (remaining > 0) {
    const dt = Math.min(stepMinutes, remaining);
    const hours = dt / 60;

    if (isSleeping) {
      // Sleeping restores energy rapidly and slows hunger/hygiene decay
      energy = clamp(energy + 22 * hours);
      hunger = clamp(hunger - 2.2 * hours);
      hygiene = clamp(hygiene - 1.2 * hours);
      happiness = clamp(happiness - 0.8 * hours);
      // Auto wake up once energy hits 100
      if (energy >= 100) {
        isSleeping = 0;
      }
    } else {
      hunger = clamp(hunger - 4.8 * hours);
      happiness = clamp(happiness - 3.6 * hours);
      energy = clamp(energy - 4.2 * hours);
      hygiene = clamp(hygiene - 3.0 * hours);
    }

    // Neglect health penalties if critical needs are ignored
    let healthDeltaPerHour = 0;
    if (hunger <= 15) healthDeltaPerHour -= 8.5;
    else if (hunger <= 30) healthDeltaPerHour -= 2.5;

    if (hygiene <= 15) healthDeltaPerHour -= 4.0;
    if (energy <= 10 && !isSleeping) healthDeltaPerHour -= 2.5;
    if (happiness <= 15) healthDeltaPerHour -= 2.0;

    // Gentle recovery if well-fed, clean, and rested
    if (hunger >= 70 && hygiene >= 65 && energy >= 40 && happiness >= 60) {
      healthDeltaPerHour += 2.0;
    }

    health = clamp(health + healthDeltaPerHour * hours);
    if (health <= 0) {
      health = 0;
      isSleeping = 0;
      break;
    }

    remaining -= dt;
  }

  const nextStatus = derivePetStatus({ hunger, hygiene, health, energy });

  db.prepare(
    `UPDATE pets
     SET hunger = ?, happiness = ?, energy = ?, hygiene = ?, health = ?, is_sleeping = ?, status = ?, last_tick_at = ?
     WHERE id = ?`
  ).run(
    Math.round(hunger * 10) / 10,
    Math.round(happiness * 10) / 10,
    Math.round(energy * 10) / 10,
    Math.round(hygiene * 10) / 10,
    Math.round(health * 10) / 10,
    isSleeping,
    nextStatus,
    now,
    pet.id
  );

  // Sync health-based mission check
  if (health >= 80) {
    updateMissionProgress(pet.user_id, 'health_above', Math.round(health), true);
  }

  return db.prepare('SELECT * FROM pets WHERE id = ?').get(pet.id) as unknown as PetRecord;
}

export function grantXpAndCareScore(userId: number, petId: number, xpGain: number, careScoreGain: number): { leveledUp: boolean; newLevel: number; evolvedStage: GrowthStage | null } {
  const pet = db.prepare('SELECT level, xp FROM pets WHERE id = ?').get(petId) as { level: number; xp: number };
  const prevStage = getGrowthStage(pet.level);
  let level = pet.level;
  let xp = pet.xp + xpGain;
  let leveledUp = false;

  while (xp >= xpNeededForLevel(level)) {
    xp -= xpNeededForLevel(level);
    level += 1;
    leveledUp = true;
  }

  const nextStage = getGrowthStage(level);
  const evolvedStage = nextStage !== prevStage ? nextStage : null;

  db.prepare('UPDATE pets SET level = ?, xp = ? WHERE id = ?').run(level, xp, petId);
  if (careScoreGain > 0) {
    db.prepare('UPDATE users SET care_score = care_score + ? WHERE id = ?').run(careScoreGain, userId);
  }
  if (leveledUp) {
    const stageLabels: Record<GrowthStage, string> = {
      baby: 'Sơ sinh',
      junior: 'Thiếu niên',
      adult: 'Trưởng thành',
      master: 'Huyền thoại',
    };
    const bonus = level * 20 + (evolvedStage ? 40 : 0);
    db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(bonus, userId);
    const msg = evolvedStage
      ? `Thú cưng đạt cấp ${level} và trưởng thành lên giai đoạn ${stageLabels[evolvedStage]} (+${bonus} Xu)!`
      : `Thú cưng đạt cấp ${level} (+${bonus} Xu thưởng)`;
    db.prepare('INSERT INTO care_logs (user_id, pet_id, action, details, coins_delta, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      userId,
      petId,
      'level_up',
      msg,
      bonus,
      Date.now()
    );
    if (evolvedStage === 'junior') unlockAchievement(userId, 'stage_junior', 'Bước Vào Tuổi Thiếu Niên');
    if (evolvedStage === 'adult') unlockAchievement(userId, 'stage_adult', 'Thú Cưng Trưởng Thành');
    if (evolvedStage === 'master') unlockAchievement(userId, 'stage_master', 'Người Bạn Huyền Thoại');
  }

  return { leveledUp, newLevel: level, evolvedStage };
}

export function updateMissionProgress(
  userId: number,
  metricType: string,
  amountOrValue: number,
  setAbsolute = false
): void {
  const today = getTodayKey();
  const missions = db
    .prepare('SELECT id, is_daily FROM missions WHERE metric_type = ? AND is_active = 1')
    .all(metricType) as Array<{ id: number; is_daily: number }>;

  for (const m of missions) {
    const periodKey = m.is_daily ? today : 'lifetime';
    const existing = db
      .prepare('SELECT id, progress FROM user_mission_progress WHERE user_id = ? AND mission_id = ? AND period_key = ?')
      .get(userId, m.id, periodKey) as { id: number; progress: number } | undefined;

    if (!existing) {
      db.prepare(
        'INSERT INTO user_mission_progress (user_id, mission_id, period_key, progress, claimed) VALUES (?, ?, ?, ?, 0)'
      ).run(userId, m.id, periodKey, amountOrValue);
    } else {
      const nextProgress = setAbsolute ? Math.max(existing.progress, amountOrValue) : existing.progress + amountOrValue;
      db.prepare('UPDATE user_mission_progress SET progress = ? WHERE id = ?').run(nextProgress, existing.id);
    }
  }
}

export function unlockAchievement(userId: number, code: string, title: string): void {
  const existing = db
    .prepare('SELECT id FROM achievements WHERE user_id = ? AND code = ?')
    .get(userId, code) as { id: number } | undefined;
  if (!existing) {
    db.prepare('INSERT INTO achievements (user_id, code, title, unlocked_at) VALUES (?, ?, ?, ?)').run(
      userId,
      code,
      title,
      Date.now()
    );
  }
}

export function giveStarterPack(userId: number): void {
  const starterSlugs: Array<[string, number]> = [
    ['food_fish_biscuit', 2],
    ['toy_yarn', 1],
    ['med_vitamin', 1],
  ];

  const getItem = db.prepare('SELECT id FROM items WHERE slug = ?');
  const insertInv = db.prepare(`
    INSERT INTO inventory (user_id, item_id, quantity)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, item_id) DO UPDATE SET quantity = quantity + excluded.quantity
  `);

  for (const [slug, qty] of starterSlugs) {
    const item = getItem.get(slug) as { id: number } | undefined;
    if (item) {
      insertInv.run(userId, item.id, qty);
    }
  }
}

export function logCareAction(userId: number, petId: number, action: string, details: string, coinsDelta = 0): void {
  db.prepare(
    'INSERT INTO care_logs (user_id, pet_id, action, details, coins_delta, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(userId, petId, action, details, coinsDelta, Date.now());
}

export function checkDailyCareCombo(userId: number, petId: number): { comboAwarded: boolean; bonusCoins: number } {
  const today = getTodayKey();
  const pet = db.prepare('SELECT daily_combo_date FROM pets WHERE id = ?').get(petId) as
    | { daily_combo_date: string | null }
    | undefined;
  if (!pet || pet.daily_combo_date === today) {
    return { comboAwarded: false, bonusCoins: 0 };
  }

  const rows = db
    .prepare(
      `SELECT m.metric_type, p.progress
       FROM user_mission_progress p
       JOIN missions m ON m.id = p.mission_id
       WHERE p.user_id = ? AND p.period_key = ? AND m.metric_type IN ('feed_count', 'play_count', 'clean_count')`
    )
    .all(userId, today) as Array<{ metric_type: string; progress: number }>;

  const done = new Set(rows.filter((r) => r.progress >= 1).map((r) => r.metric_type));
  if (done.has('feed_count') && done.has('play_count') && done.has('clean_count')) {
    const bonusCoins = 30;
    db.prepare('UPDATE pets SET daily_combo_date = ? WHERE id = ?').run(today, petId);
    db.prepare('UPDATE users SET coins = coins + ?, care_score = care_score + 25 WHERE id = ?').run(bonusCoins, userId);
    unlockAchievement(userId, 'daily_care_combo', 'Chuỗi Chăm Sóc Hoàn Hảo');
    logCareAction(userId, petId, 'care_combo', 'Hoàn thành Combo Chăm Sóc ngày (Ăn + Chơi + Tắm)', bonusCoins);
    return { comboAwarded: true, bonusCoins };
  }

  return { comboAwarded: false, bonusCoins: 0 };
}

