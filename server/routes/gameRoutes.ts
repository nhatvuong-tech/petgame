import { Router } from 'express';
import { requireAuth, type AuthedRequest } from '../auth.ts';
import { db } from '../db.ts';
import {
  checkDailyCareCombo,
  derivePetStatus,
  getGrowthStage,
  getTodayKey,
  grantXpAndCareScore,
  logCareAction,
  syncPetStats,
  unlockAchievement,
  updateMissionProgress,
  xpNeededForLevel,
  type ItemRecord,
  type PetRecord,
  type RoomId,
} from '../gameEngine.ts';

export const gameRouter = Router();
gameRouter.use(requireAuth);

const DAILY_REWARD_SCHEDULE = [40, 55, 70, 85, 100, 125, 160];

function buildGameState(userId: number) {
  const user = db
    .prepare(
      'SELECT id, email, character_name, department, role, coins, care_score, login_streak, last_daily_claim_date, tutorial_seen FROM users WHERE id = ?'
    )
    .get(userId) as
    | {
        id: number;
        email: string;
        character_name: string;
        department: string;
        role: string;
        coins: number;
        care_score: number;
        login_streak: number;
        last_daily_claim_date: string | null;
        tutorial_seen: number;
      }
    | undefined;

  if (!user) return null;

  const petRow = db.prepare('SELECT id FROM pets WHERE user_id = ?').get(userId) as { id: number } | undefined;
  const pet = petRow ? syncPetStats(petRow.id) : null;

  const inventory = db
    .prepare(
      `SELECT inv.quantity, i.*
       FROM inventory inv
       JOIN items i ON i.id = inv.item_id
       WHERE inv.user_id = ? AND inv.quantity > 0 AND i.is_active = 1
       ORDER BY i.category, i.price`
    )
    .all(userId);

  const today = getTodayKey();
  // Keep streak mission up to date
  updateMissionProgress(userId, 'streak_days', user.login_streak, true);
  if (pet && pet.health >= 80) {
    updateMissionProgress(userId, 'health_above', Math.round(pet.health), true);
  }

  const missions = db
    .prepare(
      `SELECT m.*,
              COALESCE(p.progress, 0) as progress,
              COALESCE(p.claimed, 0) as claimed
       FROM missions m
       LEFT JOIN user_mission_progress p
         ON p.mission_id = m.id
        AND p.user_id = ?
        AND p.period_key = CASE WHEN m.is_daily = 1 THEN ? ELSE 'lifetime' END
       WHERE m.is_active = 1
       ORDER BY m.is_daily DESC, m.id ASC`
    )
    .all(userId, today);

  const logs = db
    .prepare('SELECT id, action, details, coins_delta, created_at FROM care_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 12')
    .all(userId);

  const achievements = db
    .prepare('SELECT id, code, title, unlocked_at FROM achievements WHERE user_id = ? ORDER BY unlocked_at DESC')
    .all(userId);

  const now = Date.now();
  const events = db
    .prepare(
      `SELECT e.*,
              CASE WHEN ep.id IS NOT NULL THEN 1 ELSE 0 END as joined
       FROM events e
       LEFT JOIN event_participants ep ON ep.event_id = e.id AND ep.user_id = ?
       WHERE e.is_active = 1 AND e.ends_at >= ?
       ORDER BY e.starts_at ASC`
    )
    .all(userId, now);

  const canClaimDaily = user.last_daily_claim_date !== today;
  const streakIndex = Math.max(0, (user.login_streak - 1) % 7);
  const dailyRewardCoins = DAILY_REWARD_SCHEDULE[streakIndex];

  return {
    user: {
      id: user.id,
      email: user.email,
      characterName: user.character_name,
      department: user.department,
      role: user.role,
      coins: user.coins,
      careScore: user.care_score,
      loginStreak: user.login_streak,
      canClaimDaily,
      dailyRewardCoins,
      dailySchedule: DAILY_REWARD_SCHEDULE,
      tutorialSeen: Boolean(user.tutorial_seen),
    },
    pet: pet
      ? {
          ...pet,
          current_room: (pet.current_room || 'studio') as RoomId,
          growthStage: getGrowthStage(pet.level),
          xpNeeded: xpNeededForLevel(pet.level),
        }
      : null,
    inventory,
    missions,
    logs,
    achievements,
    events,
  };
}

function getSyncedUserPet(userId: number): PetRecord | null {
  const row = db.prepare('SELECT id FROM pets WHERE user_id = ?').get(userId) as { id: number } | undefined;
  if (!row) return null;
  return syncPetStats(row.id);
}

gameRouter.get('/state', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  if (userId === 0) {
    res.status(400).json({ error: 'Tài khoản quản trị không sở hữu thú cưng cá nhân.' });
    return;
  }
  const state = buildGameState(userId);
  if (!state) {
    res.status(404).json({ error: 'Không tìm thấy dữ liệu người chơi.' });
    return;
  }
  res.json(state);
});

gameRouter.post('/tutorial-seen', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  db.prepare('UPDATE users SET tutorial_seen = 1 WHERE id = ?').run(userId);
  res.json({ state: buildGameState(userId) });
});

const VALID_ROOMS: RoomId[] = ['studio', 'spa', 'garden', 'lounge'];
const ROOM_NAMES: Record<RoomId, string> = {
  studio: 'Phòng Ngủ Ấm Áp',
  spa: 'Phòng Tắm & Spa',
  garden: 'Khu Vườn Sân Chơi',
  lounge: 'Góc Lounge Công Sở',
};

gameRouter.post('/pet/room', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const { room } = req.body as { room?: RoomId };
  if (!room || !VALID_ROOMS.includes(room)) {
    res.status(400).json({ error: 'Phòng không hợp lệ.' });
    return;
  }
  const pet = getSyncedUserPet(userId);
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }
  db.prepare('UPDATE pets SET current_room = ? WHERE id = ?').run(room, pet.id);
  res.json({
    feedback: `Đã đưa ${pet.name} sang ${ROOM_NAMES[room]}!`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/pet/interact', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const pet = getSyncedUserPet(userId);
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }
  if (pet.status === 'dead') {
    res.status(400).json({ error: 'Thú cưng đang kiệt sức. Hãy dùng Lông Phượng Hoàng để hồi sinh.' });
    return;
  }
  if (pet.is_sleeping) {
    res.status(400).json({ error: 'Bé đang ngủ say, hãy đánh thức bé trước nhé.' });
    return;
  }

  const now = Date.now();
  if (now - pet.last_petted_at < 15_000) {
    res.json({
      feedback: 'Bé vẫy đuôi vui vẻ khi được bạn vuốt ve!',
      cooldown: true,
      state: buildGameState(userId),
    });
    return;
  }

  const nextHappiness = Math.min(100, pet.happiness + 4);
  const nextAffection = Math.min(100, pet.affection + 3);
  const nextStatus = derivePetStatus({
    hunger: pet.hunger,
    hygiene: pet.hygiene,
    health: pet.health,
    energy: pet.energy,
  });

  db.prepare('UPDATE pets SET happiness = ?, affection = ?, status = ?, last_petted_at = ?, last_tick_at = ? WHERE id = ?').run(
    nextHappiness,
    nextAffection,
    nextStatus,
    now,
    now,
    pet.id
  );
  db.prepare('UPDATE users SET coins = coins + 4 WHERE id = ?').run(userId);
  grantXpAndCareScore(userId, pet.id, 6, 4);
  logCareAction(userId, pet.id, 'pet_tap', 'Vuốt ve tương tác cùng thú cưng', 4);

  res.json({
    feedback: 'Bé rất thích được bạn vuốt ve (+3 Thân thiết, +4 Xu)!',
    state: buildGameState(userId),
  });
});

gameRouter.post('/pet/feed', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const { itemSlug } = req.body as { itemSlug?: string };
  if (!itemSlug) {
    res.status(400).json({ error: 'Vui lòng chọn món ăn từ kho đồ.' });
    return;
  }

  const pet = getSyncedUserPet(userId);
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }
  if (pet.status === 'dead') {
    res.status(400).json({ error: 'Không thể cho ăn khi thú cưng đã kiệt sức. Cần hồi sinh trước.' });
    return;
  }
  if (pet.is_sleeping) {
    res.status(400).json({ error: 'Thú cưng đang ngủ, hãy đánh thức bé trước khi cho ăn.' });
    return;
  }

  const owned = db
    .prepare(
      `SELECT inv.id as inv_id, inv.quantity, i.*
       FROM inventory inv
       JOIN items i ON i.id = inv.item_id
       WHERE inv.user_id = ? AND i.slug = ? AND i.category IN ('food', 'premium_food') AND inv.quantity > 0`
    )
    .get(userId, itemSlug) as (ItemRecord & { inv_id: number; quantity: number }) | undefined;

  if (!owned) {
    res.status(400).json({ error: 'Trong kho không còn món ăn này. Hãy ghé Cửa hàng để mua thêm!' });
    return;
  }

  const nextHunger = Math.min(100, pet.hunger + owned.effect_hunger);
  const nextHappiness = Math.min(100, pet.happiness + owned.effect_happiness);
  const nextEnergy = Math.min(100, pet.energy + owned.effect_energy);
  const nextHealth = Math.min(100, pet.health + owned.effect_health);
  const nextAffection = Math.min(100, pet.affection + owned.effect_affection);
  const nextStatus = derivePetStatus({
    hunger: nextHunger,
    hygiene: pet.hygiene,
    health: nextHealth,
    energy: nextEnergy,
  });

  db.prepare('UPDATE inventory SET quantity = quantity - 1 WHERE id = ? AND quantity > 0').run(owned.inv_id);
  db.prepare(
    'UPDATE pets SET hunger = ?, happiness = ?, energy = ?, health = ?, affection = ?, status = ?, last_tick_at = ? WHERE id = ?'
  ).run(nextHunger, nextHappiness, nextEnergy, nextHealth, nextAffection, nextStatus, Date.now(), pet.id);

  const inLounge = pet.current_room === 'lounge';
  const coinReward = owned.category === 'premium_food' ? 12 : 8;
  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(coinReward, userId);

  grantXpAndCareScore(userId, pet.id, (owned.category === 'premium_food' ? 22 : 14) + (inLounge ? 4 : 0), 10);
  if (inLounge) {
    db.prepare('UPDATE pets SET affection = MIN(100, affection + 3) WHERE id = ?').run(pet.id);
  }
  updateMissionProgress(userId, 'feed_count', 1);
  unlockAchievement(userId, 'first_meal', 'Bữa Ăn Đầu Tiên');
  logCareAction(userId, pet.id, 'feed', `Cho ăn ${owned.name}`, coinReward);
  const combo = checkDailyCareCombo(userId, pet.id);

  res.json({
    feedback: combo.comboAwarded
      ? `Đã cho bé ăn ${owned.name} (+${coinReward} Xu) · Combo Chăm Sóc Hoàn Hảo +${combo.bonusCoins} Xu!`
      : `Đã cho bé ăn ${owned.name} (+${owned.effect_hunger} Độ no, +${coinReward} Xu${inLounge ? ', thưởng Lounge +4 XP' : ''})`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/pet/play', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const { mode, itemSlug, score } = req.body as {
    mode?: 'minigame' | 'memory' | 'toy';
    itemSlug?: string;
    score?: number;
  };

  const pet = getSyncedUserPet(userId);
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }
  if (pet.status === 'dead') {
    res.status(400).json({ error: 'Thú cưng đang kiệt sức, không thể vui chơi.' });
    return;
  }
  if (pet.is_sleeping) {
    res.status(400).json({ error: 'Bé đang ngủ. Hãy đánh thức bé để cùng chơi nhé!' });
    return;
  }
  if (pet.energy < 12) {
    res.status(400).json({ error: 'Bé quá mệt để chơi tiếp (Năng lượng dưới 12%). Hãy cho bé đi ngủ!' });
    return;
  }

  let hapGain = 18;
  let energyCost = 12;
  let affGain = 6;
  let coinGain = 15;
  let xpGain = 20;
  let details = 'Chơi mini-game Hứng Sao cùng thú cưng';

  if (mode === 'toy' && itemSlug) {
    const toy = db
      .prepare(
        `SELECT inv.id as inv_id, inv.quantity, i.*
         FROM inventory inv
         JOIN items i ON i.id = inv.item_id
         WHERE inv.user_id = ? AND i.slug = ? AND i.category = 'toy' AND inv.quantity > 0`
      )
      .get(userId, itemSlug) as (ItemRecord & { inv_id: number; quantity: number }) | undefined;

    if (!toy) {
      res.status(400).json({ error: 'Không có đồ chơi này trong kho đồ.' });
      return;
    }
    db.prepare('UPDATE inventory SET quantity = quantity - 1 WHERE id = ? AND quantity > 0').run(toy.inv_id);
    hapGain = toy.effect_happiness || 22;
    energyCost = Math.abs(toy.effect_energy || 8);
    affGain = toy.effect_affection || 7;
    coinGain = 14;
    xpGain = 22;
    details = `Vui chơi với ${toy.name}`;
  } else if (mode === 'memory') {
    const safeScore = Math.max(10, Math.min(40, Math.floor(Number(score) || 20)));
    hapGain = Math.min(30, 16 + Math.floor(safeScore / 3));
    affGain = Math.min(12, 5 + Math.floor(safeScore / 5));
    coinGain = 16 + Math.min(28, safeScore);
    xpGain = 22 + Math.min(20, Math.floor(safeScore / 2));
    details = `Hoàn thành Lật Thẻ Đồng Hành (${safeScore} điểm)`;
  } else {
    // Mini-game score clamped on server to prevent tampering
    const safeScore = Math.max(0, Math.min(35, Math.floor(Number(score) || 0)));
    hapGain = Math.min(32, 14 + Math.floor(safeScore / 2));
    affGain = Math.min(12, 4 + Math.floor(safeScore / 4));
    coinGain = 12 + Math.min(30, safeScore * 2);
    xpGain = 18 + Math.min(24, safeScore);
    details = `Hoàn thành mini-game Hứng Sao (${safeScore} điểm)`;
  }

  const inGarden = pet.current_room === 'garden';
  const bonusHap = inGarden ? 6 : 0;
  const nextHappiness = Math.min(100, pet.happiness + hapGain + bonusHap);
  const nextEnergy = Math.max(0, pet.energy - energyCost);
  const nextHygiene = Math.max(0, pet.hygiene - 4);
  const nextAffection = Math.min(100, pet.affection + affGain);
  const nextStatus = derivePetStatus({
    hunger: pet.hunger,
    hygiene: nextHygiene,
    health: pet.health,
    energy: nextEnergy,
  });

  db.prepare(
    'UPDATE pets SET happiness = ?, energy = ?, hygiene = ?, affection = ?, status = ?, last_tick_at = ? WHERE id = ?'
  ).run(nextHappiness, nextEnergy, nextHygiene, nextAffection, nextStatus, Date.now(), pet.id);

  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(coinGain, userId);
  grantXpAndCareScore(userId, pet.id, xpGain + (inGarden ? 5 : 0), 12);
  updateMissionProgress(userId, 'play_count', 1);
  unlockAchievement(userId, 'playful_bond', 'Bạn Thân Công Sở');
  logCareAction(userId, pet.id, 'play', details, coinGain);
  const combo = checkDailyCareCombo(userId, pet.id);

  res.json({
    feedback: combo.comboAwarded
      ? `${details} (+${coinGain} Xu) · Combo Chăm Sóc Hoàn Hảo +${combo.bonusCoins} Xu!`
      : `${details} (+${hapGain + bonusHap} Vui vẻ, +${coinGain} Xu${inGarden ? ', thưởng Sân Vườn +5 XP' : ''})`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/pet/clean', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const pet = getSyncedUserPet(userId);
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }
  if (pet.status === 'dead') {
    res.status(400).json({ error: 'Không thể tắm khi thú cưng đang kiệt sức.' });
    return;
  }
  if (pet.is_sleeping) {
    res.status(400).json({ error: 'Bé đang ngủ, hãy đánh thức bé trước khi tắm rửa nhé.' });
    return;
  }

  const inSpa = pet.current_room === 'spa';
  const hygieneGain = inSpa ? 50 : 38;
  const coinBonus = inSpa ? 12 : 8;
  const nextHygiene = Math.min(100, pet.hygiene + hygieneGain);
  const nextHappiness = Math.min(100, pet.happiness + (inSpa ? 9 : 5));
  const nextEnergy = Math.max(0, pet.energy - 5);
  const nextAffection = Math.min(100, pet.affection + 3);
  const nextStatus = derivePetStatus({
    hunger: pet.hunger,
    hygiene: nextHygiene,
    health: pet.health,
    energy: nextEnergy,
  });

  db.prepare(
    'UPDATE pets SET hygiene = ?, happiness = ?, energy = ?, affection = ?, status = ?, last_tick_at = ? WHERE id = ?'
  ).run(nextHygiene, nextHappiness, nextEnergy, nextAffection, nextStatus, Date.now(), pet.id);

  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(coinBonus, userId);
  grantXpAndCareScore(userId, pet.id, inSpa ? 18 : 14, 9);
  updateMissionProgress(userId, 'clean_count', 1);
  logCareAction(userId, pet.id, 'clean', inSpa ? 'Tắm bọt Spa cao cấp cho thú cưng' : 'Tắm bọt xà phòng thơm tho cho thú cưng', coinBonus);
  const combo = checkDailyCareCombo(userId, pet.id);

  res.json({
    feedback: combo.comboAwarded
      ? `Bé đã sạch bóng thơm tho (+${coinBonus} Xu) · Combo Chăm Sóc Hoàn Hảo +${combo.bonusCoins} Xu!`
      : `Bé đã sạch bóng thơm tho (+${hygieneGain} Vệ sinh, +${coinBonus} Xu${inSpa ? ', thưởng Phòng Spa' : ''})!`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/pet/trick', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const { trick } = req.body as { trick?: 'spin' | 'wave' | 'sing' };
  const pet = getSyncedUserPet(userId);
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }
  if (pet.status === 'dead') {
    res.status(400).json({ error: 'Thú cưng đang kiệt sức.' });
    return;
  }
  if (pet.is_sleeping) {
    res.status(400).json({ error: 'Bé đang ngủ say, không thể biểu diễn lúc này.' });
    return;
  }
  if (pet.energy < 8) {
    res.status(400).json({ error: 'Bé hơi mệt rồi, hãy cho bé nghỉ ngơi một chút nhé.' });
    return;
  }

  const now = Date.now();
  const lastTrick = pet.last_trick_at || 0;
  if (now - lastTrick < 25_000) {
    const waitSec = Math.ceil((25_000 - (now - lastTrick)) / 1000);
    res.status(400).json({ error: `Bé đang lấy hơi, chờ thêm ${waitSec} giây nữa nhé!` });
    return;
  }

  const trickLabels: Record<string, string> = {
    spin: 'Nhảy xoay vòng',
    wave: 'Vẫy tay chào đồng nghiệp',
    sing: 'Hát vang giai điệu vui tươi',
  };
  const label = trickLabels[trick || 'spin'] || trickLabels.spin;

  const nextHappiness = Math.min(100, pet.happiness + 8);
  const nextEnergy = Math.max(0, pet.energy - 4);
  const nextAffection = Math.min(100, pet.affection + 5);
  const nextStatus = derivePetStatus({
    hunger: pet.hunger,
    hygiene: pet.hygiene,
    health: pet.health,
    energy: nextEnergy,
  });

  db.prepare(
    'UPDATE pets SET happiness = ?, energy = ?, affection = ?, status = ?, last_trick_at = ?, last_tick_at = ? WHERE id = ?'
  ).run(nextHappiness, nextEnergy, nextAffection, nextStatus, now, now, pet.id);

  db.prepare('UPDATE users SET coins = coins + 6 WHERE id = ?').run(userId);
  grantXpAndCareScore(userId, pet.id, 12, 8);
  logCareAction(userId, pet.id, 'trick', `Biểu diễn: ${label}`, 6);

  res.json({
    feedback: `${pet.name} vừa ${label.toLowerCase()} cực dễ thương (+5 Thân thiết, +6 Xu)!`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/pet/bonus-bubble', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const pet = getSyncedUserPet(userId);
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }
  if (pet.status === 'dead') {
    res.status(400).json({ error: 'Hãy hồi sinh bé trước khi nhận quà may mắn.' });
    return;
  }

  const now = Date.now();
  const lastBubble = pet.last_bubble_at || 0;
  if (now - lastBubble < 45_000) {
    res.status(400).json({ error: 'Hộp quà may mắn chưa sẵn sàng.' });
    return;
  }

  const bonusCoins = 10 + Math.floor(Math.random() * 9);
  const nextEnergy = Math.min(100, pet.energy + 4);
  db.prepare('UPDATE pets SET energy = ?, last_bubble_at = ?, last_tick_at = ? WHERE id = ?').run(
    nextEnergy,
    now,
    now,
    pet.id
  );
  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(bonusCoins, userId);
  logCareAction(userId, pet.id, 'lucky_bubble', 'Bắt trúng Hộp quà may mắn trong phòng', bonusCoins);

  res.json({
    feedback: `Bắt trúng Hộp quà may mắn: +${bonusCoins} Xu và +4 Năng lượng!`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/pet/sleep', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const pet = getSyncedUserPet(userId);
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }
  if (pet.status === 'dead') {
    res.status(400).json({ error: 'Không thể cho ngủ khi thú cưng đã kiệt sức.' });
    return;
  }

  const nextSleeping = pet.is_sleeping ? 0 : 1;
  db.prepare('UPDATE pets SET is_sleeping = ?, last_tick_at = ? WHERE id = ?').run(nextSleeping, Date.now(), pet.id);
  logCareAction(userId, pet.id, nextSleeping ? 'sleep' : 'wake', nextSleeping ? 'Cho thú cưng đi ngủ nghỉ ngơi' : 'Đánh thức thú cưng dậy', 0);

  res.json({
    feedback: nextSleeping ? 'Bé đã chìm vào giấc ngủ êm ái để hồi phục Năng lượng.' : 'Bé đã thức dậy tràn đầy năng lượng!',
    state: buildGameState(userId),
  });
});

gameRouter.post('/pet/heal', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const { itemSlug } = req.body as { itemSlug?: string };
  const pet = getSyncedUserPet(userId);
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }
  if (pet.status === 'dead') {
    res.status(400).json({ error: 'Thuốc thông thường không thể hồi sinh. Hãy dùng Lông Phượng Hoàng!' });
    return;
  }

  const med = db
    .prepare(
      `SELECT inv.id as inv_id, inv.quantity, i.*
       FROM inventory inv
       JOIN items i ON i.id = inv.item_id
       WHERE inv.user_id = ? AND i.slug = ? AND i.category = 'medicine' AND inv.quantity > 0`
    )
    .get(userId, itemSlug || 'med_vitamin') as (ItemRecord & { inv_id: number; quantity: number }) | undefined;

  if (!med) {
    res.status(400).json({ error: 'Trong kho không có thuốc chữa bệnh này. Hãy mua tại Cửa hàng.' });
    return;
  }

  const nextHealth = Math.min(100, pet.health + med.effect_health);
  const nextEnergy = Math.min(100, pet.energy + med.effect_energy);
  const nextHappiness = Math.min(100, pet.happiness + med.effect_happiness);
  const nextStatus = derivePetStatus({
    hunger: pet.hunger,
    hygiene: pet.hygiene,
    health: nextHealth,
    energy: nextEnergy,
  });

  db.prepare('UPDATE inventory SET quantity = quantity - 1 WHERE id = ? AND quantity > 0').run(med.inv_id);
  db.prepare(
    'UPDATE pets SET health = ?, energy = ?, happiness = ?, status = ?, last_tick_at = ? WHERE id = ?'
  ).run(nextHealth, nextEnergy, nextHappiness, nextStatus, Date.now(), pet.id);

  grantXpAndCareScore(userId, pet.id, 16, 10);
  logCareAction(userId, pet.id, 'heal', `Sử dụng ${med.name} chăm sóc sức khỏe`, 0);

  res.json({
    feedback: `Đã dùng ${med.name} (+${med.effect_health} Sức khỏe)!`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/pet/revive', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const pet = getSyncedUserPet(userId);
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }
  if (pet.status !== 'dead') {
    res.status(400).json({ error: 'Thú cưng vẫn còn sống, không cần dùng vật phẩm hồi sinh.' });
    return;
  }

  const elixir = db
    .prepare(
      `SELECT inv.id as inv_id, inv.quantity, i.*
       FROM inventory inv
       JOIN items i ON i.id = inv.item_id
       WHERE inv.user_id = ? AND i.category = 'revival' AND inv.quantity > 0`
    )
    .get(userId) as (ItemRecord & { inv_id: number; quantity: number }) | undefined;

  if (!elixir) {
    res.status(400).json({ error: 'Bạn cần mua Lông Phượng Hoàng trong Cửa hàng để hồi sinh cho bé.' });
    return;
  }

  db.prepare('UPDATE inventory SET quantity = quantity - 1 WHERE id = ? AND quantity > 0').run(elixir.inv_id);
  db.prepare(
    `UPDATE pets
     SET hunger = 65, happiness = 60, energy = 70, hygiene = 70, health = 70, affection = MAX(10, affection - 10),
         is_sleeping = 0, status = 'healthy', last_tick_at = ?
     WHERE id = ?`
  ).run(Date.now(), pet.id);

  // Balance penalty on care score for neglect
  db.prepare('UPDATE users SET care_score = MAX(0, CAST(care_score * 0.85 AS INTEGER)) WHERE id = ?').run(userId);
  logCareAction(userId, pet.id, 'revive', `Hồi sinh thú cưng bằng ${elixir.name}`, 0);

  res.json({
    feedback: 'Phép màu đã xảy ra! Bé đã hồi sinh khỏe mạnh. Hãy chú ý chăm sóc bé đều đặn hơn nhé.',
    state: buildGameState(userId),
  });
});

gameRouter.get('/shop', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const items = db
    .prepare(
      `SELECT i.*, COALESCE(inv.quantity, 0) as owned_quantity
       FROM items i
       LEFT JOIN inventory inv ON inv.item_id = i.id AND inv.user_id = ?
       WHERE i.is_active = 1
       ORDER BY i.category, i.price ASC`
    )
    .all(userId);
  res.json({ items });
});

gameRouter.post('/shop/buy', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const { itemId, quantity } = req.body as { itemId?: number; quantity?: number };
  const qty = Math.max(1, Math.min(20, Math.floor(Number(quantity) || 1)));

  const item = db.prepare('SELECT * FROM items WHERE id = ? AND is_active = 1').get(Number(itemId)) as ItemRecord | undefined;
  if (!item) {
    res.status(404).json({ error: 'Vật phẩm không tồn tại.' });
    return;
  }

  const isPermanent = ['clothing', 'decor', 'bed'].includes(item.category);
  const existingInv = db
    .prepare('SELECT quantity FROM inventory WHERE user_id = ? AND item_id = ?')
    .get(userId, item.id) as { quantity: number } | undefined;

  if (isPermanent && existingInv && existingInv.quantity > 0) {
    res.status(400).json({ error: 'Bạn đã sở hữu món đồ trang bị/trang trí này rồi.' });
    return;
  }

  const finalQty = isPermanent ? 1 : qty;
  const totalCost = item.price * finalQty;

  const user = db.prepare('SELECT coins FROM users WHERE id = ?').get(userId) as { coins: number } | undefined;
  if (!user || user.coins < totalCost) {
    res.status(400).json({ error: `Không đủ Xu! Cần ${totalCost} Xu nhưng bạn chỉ có ${user?.coins ?? 0} Xu.` });
    return;
  }

  db.prepare('UPDATE users SET coins = coins - ? WHERE id = ?').run(totalCost, userId);
  db.prepare(
    `INSERT INTO inventory (user_id, item_id, quantity)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id, item_id) DO UPDATE SET quantity = quantity + excluded.quantity`
  ).run(userId, item.id, finalQty);

  const pet = db.prepare('SELECT id FROM pets WHERE user_id = ?').get(userId) as { id: number } | undefined;
  if (pet) {
    logCareAction(userId, pet.id, 'shop_buy', `Mua ${finalQty}x ${item.name}`, -totalCost);
  }

  res.json({
    feedback: `Đã mua ${finalQty}x ${item.name} (-${totalCost} Xu)`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/inventory/equip', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const { itemSlug } = req.body as { itemSlug?: string };
  if (!itemSlug) {
    res.status(400).json({ error: 'Vui lòng chọn vật phẩm cần trang bị.' });
    return;
  }

  const owned = db
    .prepare(
      `SELECT i.*
       FROM inventory inv
       JOIN items i ON i.id = inv.item_id
       WHERE inv.user_id = ? AND i.slug = ? AND inv.quantity > 0`
    )
    .get(userId, itemSlug) as ItemRecord | undefined;

  if (!owned) {
    res.status(404).json({ error: 'Bạn chưa sở hữu vật phẩm này.' });
    return;
  }

  const pet = db.prepare('SELECT * FROM pets WHERE user_id = ?').get(userId) as PetRecord | undefined;
  if (!pet) {
    res.status(404).json({ error: 'Không tìm thấy thú cưng.' });
    return;
  }

  let column: 'equipped_hat' | 'equipped_accessory' | 'equipped_bed' | 'equipped_decor' | null = null;
  if (owned.category === 'clothing') {
    column = owned.slug.startsWith('hat_') ? 'equipped_hat' : 'equipped_accessory';
  } else if (owned.category === 'bed') {
    column = 'equipped_bed';
  } else if (owned.category === 'decor') {
    column = 'equipped_decor';
  }

  if (!column) {
    res.status(400).json({ error: 'Vật phẩm này không thể trang bị lên phòng hoặc thú cưng.' });
    return;
  }

  const currentlyEquipped = pet[column] === owned.slug;
  const nextVal = currentlyEquipped ? null : owned.slug;

  if (column === 'equipped_hat') db.prepare('UPDATE pets SET equipped_hat = ? WHERE id = ?').run(nextVal, pet.id);
  else if (column === 'equipped_accessory') db.prepare('UPDATE pets SET equipped_accessory = ? WHERE id = ?').run(nextVal, pet.id);
  else if (column === 'equipped_bed') db.prepare('UPDATE pets SET equipped_bed = ? WHERE id = ?').run(nextVal, pet.id);
  else if (column === 'equipped_decor') db.prepare('UPDATE pets SET equipped_decor = ? WHERE id = ?').run(nextVal, pet.id);

  res.json({
    feedback: currentlyEquipped ? `Đã tháo ${owned.name}.` : `Đã trang bị ${owned.name}!`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/daily-reward/claim', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const today = getTodayKey();
  const user = db
    .prepare('SELECT coins, login_streak, last_daily_claim_date FROM users WHERE id = ?')
    .get(userId) as { coins: number; login_streak: number; last_daily_claim_date: string | null } | undefined;

  if (!user) {
    res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    return;
  }
  if (user.last_daily_claim_date === today) {
    res.status(400).json({ error: 'Bạn đã nhận phần thưởng đăng nhập hôm nay rồi!' });
    return;
  }

  const idx = Math.max(0, (user.login_streak - 1) % 7);
  const coinsAwarded = DAILY_REWARD_SCHEDULE[idx];

  db.prepare('UPDATE users SET coins = coins + ?, last_daily_claim_date = ? WHERE id = ?').run(
    coinsAwarded,
    today,
    userId
  );

  const pet = db.prepare('SELECT id FROM pets WHERE user_id = ?').get(userId) as { id: number } | undefined;
  if (pet) {
    grantXpAndCareScore(userId, pet.id, 15, 10);
    logCareAction(userId, pet.id, 'daily_reward', `Nhận quà đăng nhập ngày thứ ${user.login_streak}`, coinsAwarded);
  }
  updateMissionProgress(userId, 'streak_days', user.login_streak, true);

  res.json({
    feedback: `Nhận thưởng ngày ${user.login_streak} thành công: +${coinsAwarded} Xu!`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/missions/:id/claim', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const missionId = Number(req.params.id);
  const today = getTodayKey();

  const mission = db.prepare('SELECT * FROM missions WHERE id = ? AND is_active = 1').get(missionId) as
    | {
        id: number;
        title: string;
        target_value: number;
        reward_coins: number;
        reward_xp: number;
        is_daily: number;
      }
    | undefined;

  if (!mission) {
    res.status(404).json({ error: 'Nhiệm vụ không tồn tại.' });
    return;
  }

  const periodKey = mission.is_daily ? today : 'lifetime';
  const progressRow = db
    .prepare('SELECT id, progress, claimed FROM user_mission_progress WHERE user_id = ? AND mission_id = ? AND period_key = ?')
    .get(userId, mission.id, periodKey) as { id: number; progress: number; claimed: number } | undefined;

  if (!progressRow || progressRow.progress < mission.target_value) {
    res.status(400).json({ error: 'Bạn chưa hoàn thành điều kiện của nhiệm vụ này.' });
    return;
  }
  if (progressRow.claimed) {
    res.status(400).json({ error: 'Phần thưởng nhiệm vụ này đã được nhận.' });
    return;
  }

  db.prepare('UPDATE user_mission_progress SET claimed = 1 WHERE id = ?').run(progressRow.id);
  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(mission.reward_coins, userId);

  const pet = db.prepare('SELECT id FROM pets WHERE user_id = ?').get(userId) as { id: number } | undefined;
  if (pet) {
    grantXpAndCareScore(userId, pet.id, mission.reward_xp, 15);
    logCareAction(userId, pet.id, 'mission_claim', `Hoàn thành nhiệm vụ: ${mission.title}`, mission.reward_coins);
  }

  res.json({
    feedback: `Hoàn thành "${mission.title}" (+${mission.reward_coins} Xu, +${mission.reward_xp} XP)!`,
    state: buildGameState(userId),
  });
});

gameRouter.post('/events/:id/join', (req: AuthedRequest, res) => {
  const userId = req.authUser!.id;
  const eventId = Number(req.params.id);
  const now = Date.now();

  const ev = db
    .prepare('SELECT * FROM events WHERE id = ? AND is_active = 1 AND ends_at >= ?')
    .get(eventId, now) as { id: number; title: string; reward_coins: number } | undefined;

  if (!ev) {
    res.status(404).json({ error: 'Sự kiện không tồn tại hoặc đã kết thúc.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM event_participants WHERE event_id = ? AND user_id = ?')
    .get(eventId, userId);
  if (existing) {
    res.status(400).json({ error: 'Bạn đã tham gia sự kiện này rồi!' });
    return;
  }

  db.prepare('INSERT INTO event_participants (event_id, user_id, joined_at) VALUES (?, ?, ?)').run(eventId, userId, now);
  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(ev.reward_coins, userId);

  const pet = db.prepare('SELECT id FROM pets WHERE user_id = ?').get(userId) as { id: number } | undefined;
  if (pet) {
    grantXpAndCareScore(userId, pet.id, 25, 20);
    logCareAction(userId, pet.id, 'event_join', `Tham gia sự kiện: ${ev.title}`, ev.reward_coins);
  }

  res.json({
    feedback: `Đã tham gia "${ev.title}" (+${ev.reward_coins} Xu)!`,
    state: buildGameState(userId),
  });
});
