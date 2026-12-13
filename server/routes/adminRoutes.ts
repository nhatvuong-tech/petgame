import { Router } from 'express';
import { hashPassword, requireAdmin, requireAuth, type AuthedRequest } from '../auth.ts';
import { db } from '../db.ts';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/overview', (_req: AuthedRequest, res) => {
  const totalEmployees = (db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number }).cnt;
  const activeEmployees = (db.prepare('SELECT COUNT(*) as cnt FROM users WHERE is_active = 1').get() as { cnt: number }).cnt;
  const totalPets = (db.prepare('SELECT COUNT(*) as cnt FROM pets').get() as { cnt: number }).cnt;
  const healthyPets = (db.prepare("SELECT COUNT(*) as cnt FROM pets WHERE status = 'healthy'").get() as { cnt: number }).cnt;
  const criticalPets = (
    db.prepare("SELECT COUNT(*) as cnt FROM pets WHERE status IN ('sick', 'critical', 'dead')").get() as { cnt: number }
  ).cnt;
  const totalCoins = (db.prepare('SELECT COALESCE(SUM(coins), 0) as sum FROM users').get() as { sum: number }).sum;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const actionsToday = (
    db.prepare('SELECT COUNT(*) as cnt FROM care_logs WHERE created_at >= ?').get(startOfDay.getTime()) as { cnt: number }
  ).cnt;

  res.json({
    overview: {
      totalEmployees,
      activeEmployees,
      totalPets,
      healthyPets,
      criticalPets,
      totalCoins,
      actionsToday,
    },
  });
});

adminRouter.get('/employees', (_req: AuthedRequest, res) => {
  const employees = db
    .prepare(
      `SELECT u.id, u.email, u.character_name, u.department, u.role, u.coins, u.care_score, u.login_streak, u.is_active, u.created_at,
              p.id as pet_id, p.name as pet_name, p.species, p.level, p.hunger, p.happiness, p.energy, p.hygiene, p.health, p.affection, p.status
       FROM users u
       LEFT JOIN pets p ON p.user_id = u.id
       ORDER BY u.care_score DESC, u.created_at DESC`
    )
    .all();

  res.json({ employees });
});

adminRouter.patch('/employees/:id', (req: AuthedRequest, res) => {
  const userId = Number(req.params.id);
  const { isActive, bonusCoins, newRecoveryPin } = req.body as {
    isActive?: boolean;
    bonusCoins?: number;
    newRecoveryPin?: string;
  };

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!user) {
    res.status(404).json({ error: 'Không tìm thấy nhân viên.' });
    return;
  }

  if (typeof isActive === 'boolean') {
    db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, userId);
  }
  if (typeof bonusCoins === 'number' && Number.isFinite(bonusCoins)) {
    const safeDelta = Math.max(-5000, Math.min(5000, Math.floor(bonusCoins)));
    db.prepare('UPDATE users SET coins = MAX(0, coins + ?) WHERE id = ?').run(safeDelta, userId);
  }
  if (typeof newRecoveryPin === 'string' && newRecoveryPin.trim().length >= 4) {
    db.prepare('UPDATE users SET recovery_pin_hash = ? WHERE id = ?').run(
      hashPassword(newRecoveryPin.trim()),
      userId
    );
  }

  res.json({ message: 'Đã cập nhật hồ sơ nhân viên.' });
});

adminRouter.get('/items', (_req, res) => {
  const items = db.prepare('SELECT * FROM items ORDER BY category, price ASC').all();
  res.json({ items });
});

adminRouter.post('/items', (req, res) => {
  const body = req.body as {
    name?: string;
    category?: string;
    price?: number;
    description?: string;
    effectHunger?: number;
    effectHappiness?: number;
    effectHealth?: number;
  };

  const name = (body.name || '').trim();
  const category = (body.category || 'food').trim();
  const price = Math.max(1, Math.floor(Number(body.price) || 25));
  const description = (body.description || 'Vật phẩm mới từ quản trị viên.').trim();
  if (name.length < 2) {
    res.status(400).json({ error: 'Tên vật phẩm cần tối thiểu 2 ký tự.' });
    return;
  }

  const slug = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const iconMap: Record<string, string> = {
    food: 'biscuit',
    premium_food: 'salmon',
    toy: 'yarn',
    medicine: 'vitamin',
    decor: 'plant',
    clothing: 'beret',
    bed: 'bed_cloud',
    revival: 'phoenix',
  };

  db.prepare(
    `INSERT INTO items (slug, name, category, price, description, effect_hunger, effect_happiness, effect_health, icon_key, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
  ).run(
    slug,
    name,
    category,
    price,
    description,
    Math.max(0, Math.floor(Number(body.effectHunger) || 0)),
    Math.max(0, Math.floor(Number(body.effectHappiness) || 0)),
    Math.max(0, Math.floor(Number(body.effectHealth) || 0)),
    iconMap[category] || 'biscuit'
  );

  res.status(201).json({ message: 'Đã thêm vật phẩm mới vào cửa hàng.' });
});

adminRouter.patch('/items/:id', (req, res) => {
  const itemId = Number(req.params.id);
  const { price, isActive } = req.body as { price?: number; isActive?: boolean };
  if (typeof price === 'number' && price > 0) {
    db.prepare('UPDATE items SET price = ? WHERE id = ?').run(Math.floor(price), itemId);
  }
  if (typeof isActive === 'boolean') {
    db.prepare('UPDATE items SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, itemId);
  }
  res.json({ message: 'Đã cập nhật vật phẩm.' });
});

adminRouter.get('/missions', (_req, res) => {
  const missions = db.prepare('SELECT * FROM missions ORDER BY is_daily DESC, id DESC').all();
  res.json({ missions });
});

adminRouter.post('/missions', (req, res) => {
  const body = req.body as {
    title?: string;
    description?: string;
    metricType?: string;
    targetValue?: number;
    rewardCoins?: number;
    isDaily?: boolean;
  };
  const title = (body.title || '').trim();
  const description = (body.description || '').trim();
  if (title.length < 3 || description.length < 5) {
    res.status(400).json({ error: 'Vui lòng nhập tiêu đề và mô tả nhiệm vụ.' });
    return;
  }

  const code = `custom_m_${Date.now()}`;
  db.prepare(
    `INSERT INTO missions (code, title, description, metric_type, target_value, reward_coins, reward_xp, is_daily, is_active)
     VALUES (?, ?, ?, ?, ?, ?, 25, ?, 1)`
  ).run(
    code,
    title,
    description,
    body.metricType || 'feed_count',
    Math.max(1, Math.floor(Number(body.targetValue) || 1)),
    Math.max(5, Math.floor(Number(body.rewardCoins) || 30)),
    body.isDaily !== false ? 1 : 0
  );

  res.status(201).json({ message: 'Đã tạo nhiệm vụ mới.' });
});

adminRouter.patch('/missions/:id', (req, res) => {
  const id = Number(req.params.id);
  const { isActive, rewardCoins } = req.body as { isActive?: boolean; rewardCoins?: number };
  if (typeof isActive === 'boolean') {
    db.prepare('UPDATE missions SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, id);
  }
  if (typeof rewardCoins === 'number' && rewardCoins > 0) {
    db.prepare('UPDATE missions SET reward_coins = ? WHERE id = ?').run(Math.floor(rewardCoins), id);
  }
  res.json({ message: 'Đã cập nhật nhiệm vụ.' });
});

adminRouter.get('/events', (_req, res) => {
  const events = db
    .prepare(
      `SELECT e.*, (SELECT COUNT(*) FROM event_participants ep WHERE ep.event_id = e.id) as participant_count
       FROM events e
       ORDER BY e.id DESC`
    )
    .all();
  res.json({ events });
});

adminRouter.post('/events', (req, res) => {
  const body = req.body as { title?: string; description?: string; rewardCoins?: number; durationDays?: number };
  const title = (body.title || '').trim();
  const description = (body.description || '').trim();
  if (title.length < 3 || description.length < 5) {
    res.status(400).json({ error: 'Vui lòng nhập tên và mô tả sự kiện.' });
    return;
  }

  const now = Date.now();
  const days = Math.max(1, Math.min(30, Math.floor(Number(body.durationDays) || 7)));
  db.prepare(
    'INSERT INTO events (title, description, reward_coins, starts_at, ends_at, is_active) VALUES (?, ?, ?, ?, ?, 1)'
  ).run(title, description, Math.max(10, Math.floor(Number(body.rewardCoins) || 60)), now, now + days * 86400000);

  res.status(201).json({ message: 'Đã phát động sự kiện công ty mới!' });
});

adminRouter.patch('/events/:id', (req, res) => {
  const id = Number(req.params.id);
  const { isActive } = req.body as { isActive?: boolean };
  if (typeof isActive === 'boolean') {
    db.prepare('UPDATE events SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, id);
  }
  res.json({ message: 'Đã cập nhật trạng thái sự kiện.' });
});
