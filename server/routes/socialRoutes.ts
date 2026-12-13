import { Router } from 'express';
import { requireAuth, type AuthedRequest } from '../auth.ts';
import { db } from '../db.ts';
import { getGrowthStage, getTodayKey, logCareAction, syncPetStats, updateMissionProgress, type RoomId } from '../gameEngine.ts';

export const socialRouter = Router();
socialRouter.use(requireAuth);

socialRouter.get('/colleagues', (req: AuthedRequest, res) => {
  const currentUserId = req.authUser!.id;
  const rows = db
    .prepare(
      `SELECT u.id as user_id, u.character_name, u.department, u.care_score, u.login_streak,
              p.id as pet_id, p.name as pet_name, p.species, p.level, p.health, p.happiness, p.affection, p.status,
              p.current_room, p.equipped_hat, p.equipped_accessory, p.equipped_bed, p.equipped_decor, p.is_sleeping
       FROM users u
       JOIN pets p ON p.user_id = u.id
       WHERE u.is_active = 1
       ORDER BY u.care_score DESC, p.level DESC`
    )
    .all() as Array<{
    user_id: number;
    character_name: string;
    department: string;
    care_score: number;
    login_streak: number;
    pet_id: number;
    pet_name: string;
    species: string;
    level: number;
    health: number;
    happiness: number;
    affection: number;
    status: string;
    current_room: string | null;
    equipped_hat: string | null;
    equipped_accessory: string | null;
    equipped_bed: string | null;
    equipped_decor: string | null;
    is_sleeping: number;
  }>;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const giftedRows = db
    .prepare('SELECT to_user_id FROM gifts WHERE from_user_id = ? AND created_at >= ?')
    .all(currentUserId, startOfDay.getTime()) as Array<{ to_user_id: number }>;
  const giftedSet = new Set(giftedRows.map((g) => g.to_user_id));

  const colleagues = rows.map((row) => ({
    ...row,
    current_room: (row.current_room || 'studio') as RoomId,
    growthStage: getGrowthStage(row.level),
    isMe: row.user_id === currentUserId,
    giftedToday: giftedSet.has(row.user_id),
  }));

  res.json({ colleagues });
});

socialRouter.get('/colleagues/:id/room', (req: AuthedRequest, res) => {
  const targetUserId = Number(req.params.id);
  const user = db
    .prepare('SELECT id, character_name, department, care_score, login_streak FROM users WHERE id = ? AND is_active = 1')
    .get(targetUserId) as
    | { id: number; character_name: string; department: string; care_score: number; login_streak: number }
    | undefined;

  if (!user) {
    res.status(404).json({ error: 'Không tìm thấy đồng nghiệp này.' });
    return;
  }

  const petRow = db.prepare('SELECT id FROM pets WHERE user_id = ?').get(targetUserId) as { id: number } | undefined;
  if (!petRow) {
    res.status(404).json({ error: 'Đồng nghiệp chưa có thú cưng.' });
    return;
  }
  const pet = syncPetStats(petRow.id);
  if (!pet) {
    res.status(404).json({ error: 'Đồng nghiệp chưa có thú cưng.' });
    return;
  }

  const recentGifts = db
    .prepare(
      `SELECT g.id, g.message, g.coins_gift, g.created_at, u.character_name as from_name
       FROM gifts g
       JOIN users u ON u.id = g.from_user_id
       WHERE g.to_user_id = ?
       ORDER BY g.created_at DESC
       LIMIT 6`
    )
    .all(targetUserId);

  res.json({
    colleague: user,
    pet: {
      ...pet,
      current_room: (pet.current_room || 'studio') as RoomId,
      growthStage: getGrowthStage(pet.level),
    },
    recentGifts,
  });
});

socialRouter.post('/colleagues/:id/gift', (req: AuthedRequest, res) => {
  const senderId = req.authUser!.id;
  if (senderId === 0) {
    res.status(400).json({ error: 'Quản trị viên dùng bảng điều khiển riêng.' });
    return;
  }
  const targetUserId = Number(req.params.id);
  if (senderId === targetUserId) {
    res.status(400).json({ error: 'Bạn không thể tự gửi quà cho chính mình.' });
    return;
  }

  const { message } = req.body as { message?: string };
  const cleanMessage = (message || 'Chúc thú cưng của bạn một ngày thật vui vẻ!').trim().slice(0, 120);

  const targetUser = db
    .prepare('SELECT id, character_name FROM users WHERE id = ? AND is_active = 1')
    .get(targetUserId) as { id: number; character_name: string } | undefined;
  if (!targetUser) {
    res.status(404).json({ error: 'Không tìm thấy đồng nghiệp nhận quà.' });
    return;
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const alreadyGifted = db
    .prepare('SELECT id FROM gifts WHERE from_user_id = ? AND to_user_id = ? AND created_at >= ?')
    .get(senderId, targetUserId, startOfDay.getTime());

  if (alreadyGifted) {
    res.status(400).json({ error: 'Hôm nay bạn đã gửi quà cho đồng nghiệp này rồi!' });
    return;
  }

  const now = Date.now();
  const giftCoins = 15;
  db.prepare('INSERT INTO gifts (from_user_id, to_user_id, message, coins_gift, created_at) VALUES (?, ?, ?, ?, ?)').run(
    senderId,
    targetUserId,
    cleanMessage,
    giftCoins,
    now
  );

  // Positive encouragement only: never negatively affects recipient pet
  db.prepare('UPDATE users SET coins = coins + ? WHERE id = ?').run(giftCoins, targetUserId);
  db.prepare('UPDATE pets SET happiness = MIN(100, happiness + 6), affection = MIN(100, affection + 4) WHERE user_id = ?').run(
    targetUserId
  );

  // Sender receives care score & mission progress
  db.prepare('UPDATE users SET care_score = care_score + 10, coins = coins + 8 WHERE id = ?').run(senderId);
  updateMissionProgress(senderId, 'gift_count', 1);

  const senderPet = db.prepare('SELECT id FROM pets WHERE user_id = ?').get(senderId) as { id: number } | undefined;
  if (senderPet) {
    logCareAction(senderId, senderPet.id, 'gift_sent', `Gửi quà khích lệ tới ${targetUser.character_name}`, 8);
  }

  res.json({
    feedback: `Đã gửi quà & lời chúc tới ${targetUser.character_name} (+10 Điểm chăm sóc, +8 Xu)!`,
    todayKey: getTodayKey(),
  });
});

socialRouter.get('/leaderboard', (_req: AuthedRequest, res) => {
  const leaderboard = db
    .prepare(
      `SELECT u.id as user_id, u.character_name, u.department, u.care_score, u.login_streak, u.coins,
              p.name as pet_name, p.species, p.level, p.health, p.affection, p.status
       FROM users u
       JOIN pets p ON p.user_id = u.id
       WHERE u.is_active = 1
       ORDER BY u.care_score DESC, p.level DESC, p.affection DESC
       LIMIT 30`
    )
    .all();

  res.json({ leaderboard });
});
