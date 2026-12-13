import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'companion.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT,
      character_name TEXT NOT NULL,
      department TEXT NOT NULL DEFAULT 'Kỹ thuật',
      role TEXT NOT NULL DEFAULT 'employee',
      coins INTEGER NOT NULL DEFAULT 180,
      care_score INTEGER NOT NULL DEFAULT 0,
      login_streak INTEGER NOT NULL DEFAULT 1,
      last_daily_claim_date TEXT,
      last_login_date TEXT,
      recovery_pin_hash TEXT,
      reset_code_hash TEXT,
      reset_code_expires_at INTEGER,
      tutorial_seen INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      species TEXT NOT NULL,
      level INTEGER NOT NULL DEFAULT 1,
      xp INTEGER NOT NULL DEFAULT 0,
      hunger REAL NOT NULL DEFAULT 86,
      happiness REAL NOT NULL DEFAULT 88,
      energy REAL NOT NULL DEFAULT 92,
      hygiene REAL NOT NULL DEFAULT 90,
      health REAL NOT NULL DEFAULT 100,
      affection REAL NOT NULL DEFAULT 25,
      is_sleeping INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'healthy',
      current_room TEXT NOT NULL DEFAULT 'studio',
      equipped_hat TEXT,
      equipped_accessory TEXT,
      equipped_bed TEXT,
      equipped_decor TEXT,
      last_tick_at INTEGER NOT NULL,
      last_petted_at INTEGER NOT NULL DEFAULT 0,
      last_trick_at INTEGER NOT NULL DEFAULT 0,
      last_bubble_at INTEGER NOT NULL DEFAULT 0,
      daily_combo_date TEXT,
      created_at INTEGER NOT NULL
    );
  `);

  // Safe schema migrations for existing SQLite databases
  const migrations = [
    'ALTER TABLE users ADD COLUMN tutorial_seen INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE pets ADD COLUMN current_room TEXT NOT NULL DEFAULT \'studio\'',
    'ALTER TABLE pets ADD COLUMN last_trick_at INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE pets ADD COLUMN last_bubble_at INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE pets ADD COLUMN daily_combo_date TEXT',
  ];
  for (const sql of migrations) {
    try {
      db.exec(sql);
    } catch {
      // column already exists
    }
  }

  db.exec(`

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL,
      description TEXT NOT NULL,
      effect_hunger INTEGER NOT NULL DEFAULT 0,
      effect_happiness INTEGER NOT NULL DEFAULT 0,
      effect_energy INTEGER NOT NULL DEFAULT 0,
      effect_hygiene INTEGER NOT NULL DEFAULT 0,
      effect_health INTEGER NOT NULL DEFAULT 0,
      effect_affection INTEGER NOT NULL DEFAULT 0,
      icon_key TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL DEFAULT 0,
      UNIQUE(user_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS care_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      coins_delta INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS missions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      metric_type TEXT NOT NULL,
      target_value INTEGER NOT NULL,
      reward_coins INTEGER NOT NULL,
      reward_xp INTEGER NOT NULL DEFAULT 20,
      is_daily INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS user_mission_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mission_id INTEGER NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
      period_key TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      claimed INTEGER NOT NULL DEFAULT 0,
      UNIQUE(user_id, mission_id, period_key)
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      title TEXT NOT NULL,
      unlocked_at INTEGER NOT NULL,
      UNIQUE(user_id, code)
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      reward_coins INTEGER NOT NULL,
      starts_at INTEGER NOT NULL,
      ends_at INTEGER NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS event_participants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at INTEGER NOT NULL,
      UNIQUE(event_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS gifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      to_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      message TEXT NOT NULL,
      coins_gift INTEGER NOT NULL DEFAULT 15,
      created_at INTEGER NOT NULL
    );
  `);

  seedInitialCatalog();
}

function seedInitialCatalog(): void {
  const itemCountRow = db.prepare('SELECT COUNT(*) as cnt FROM items').get() as { cnt: number };
  if (itemCountRow.cnt === 0) {
    const insertItem = db.prepare(`
      INSERT INTO items (slug, name, category, price, description, effect_hunger, effect_happiness, effect_energy, effect_hygiene, effect_health, effect_affection, icon_key)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedItems: Array<[string, string, string, number, string, number, number, number, number, number, number, string]> = [
      ['food_fish_biscuit', 'Bánh Quy Cá Giòn', 'food', 15, 'Món ăn nhẹ thơm ngon giúp hồi +22 Độ no và +3 Thân thiết.', 22, 4, 0, 0, 0, 3, 'biscuit'],
      ['food_kibble', 'Hạt Dinh Dưỡng Chuẩn', 'food', 24, 'Bữa ăn cân bằng dinh dưỡng hồi +32 Độ no.', 32, 5, 2, 0, 2, 4, 'bowl'],
      ['pfood_salmon', 'Cá Hồi Nướng Bơ', 'premium_food', 48, 'Bữa ăn cao cấp hồi +46 Độ no, +14 Vui vẻ và +8 Sức khỏe.', 46, 14, 4, 0, 8, 7, 'salmon'],
      ['pfood_bento', 'Bento Hoàng Gia', 'premium_food', 72, 'Thực đơn đặc biệt hồi +62 Độ no, +20 Vui vẻ và +14 Sức khỏe.', 62, 20, 6, 0, 14, 10, 'bento'],
      ['toy_yarn', 'Cuộn Len Cầu Vồng', 'toy', 30, 'Đồ chơi vui nhộn giúp +22 Vui vẻ và +7 Thân thiết (tốn ít năng lượng).', 0, 22, -6, 0, 0, 7, 'yarn'],
      ['toy_frisbee', 'Đĩa Bay Công Sở', 'toy', 42, 'Đồ chơi vận động giúp +30 Vui vẻ và +9 Thân thiết.', 0, 30, -10, -3, 0, 9, 'frisbee'],
      ['med_vitamin', 'Vitamin Tăng Đề Kháng', 'medicine', 45, 'Phục hồi +35 Sức khỏe khi thú cưng mệt hoặc ốm nhẹ.', 0, 2, 5, 0, 35, 3, 'vitamin'],
      ['med_elixir', 'Si-rô Hồi Phục Nhanh', 'medicine', 85, 'Điều trị cấp tốc giúp +68 Sức khỏe và +10 Năng lượng.', 0, 6, 10, 0, 68, 5, 'potion'],
      ['decor_monstera', 'Chậu Cây Monstera', 'decor', 65, 'Trang trí góc phòng xanh mát, giúp thú cưng thêm thư giãn.', 0, 0, 0, 0, 0, 0, 'plant'],
      ['decor_starlight', 'Đèn Dây Ánh Sao', 'decor', 80, 'Treo dây đèn ấm áp tô điểm căn phòng của bé.', 0, 0, 0, 0, 0, 0, 'lamp'],
      ['decor_portrait', 'Tranh Treo Tường Nghệ Thuật', 'decor', 70, 'Bức tranh tối giản mang hơi thở studio hiện đại.', 0, 0, 0, 0, 0, 0, 'frame'],
      ['hat_beret', 'Mũ Beret Thanh Lịch', 'clothing', 55, 'Phụ kiện đội đầu thời trang cho thú cưng công sở.', 0, 0, 0, 0, 0, 0, 'beret'],
      ['hat_crown', 'Vương Miện Ngôi Sao', 'clothing', 120, 'Biểu tượng vinh danh dành cho thú cưng được chăm sóc xuất sắc.', 0, 0, 0, 0, 0, 0, 'crown'],
      ['acc_glasses', 'Kính Râm Thời Thượng', 'clothing', 60, 'Tạo phong cách sành điệu khi dạo quanh phòng.', 0, 0, 0, 0, 0, 0, 'glasses'],
      ['acc_scarf', 'Khăn Quàng Ấm Áp', 'clothing', 50, 'Chiếc khăn len mềm mại giữ ấm và tăng vẻ đáng yêu.', 0, 0, 0, 0, 0, 0, 'scarf'],
      ['bed_cloud', 'Nệm Mây Êm Ái', 'bed', 95, 'Giường ngủ êm mềm đặt trong phòng giúp giấc ngủ trọn vẹn hơn.', 0, 0, 0, 0, 0, 0, 'bed_cloud'],
      ['bed_wood', 'Giường Gỗ Phong Cách Nhật', 'bed', 135, 'Giường gỗ tự nhiên sang trọng đặt gọn trong góc phòng.', 0, 0, 0, 0, 0, 0, 'bed_wood'],
      ['revive_phoenix', 'Lông Phượng Hoàng', 'revival', 240, 'Vật phẩm quý hiếm giúp hồi sinh thú cưng nếu không may kiệt sức.', 65, 60, 70, 70, 70, 0, 'phoenix'],
    ];

    for (const item of seedItems) {
      insertItem.run(...item);
    }
  }

  const missionCountRow = db.prepare('SELECT COUNT(*) as cnt FROM missions').get() as { cnt: number };
  if (missionCountRow.cnt === 0) {
    const insertMission = db.prepare(`
      INSERT INTO missions (code, title, description, metric_type, target_value, reward_coins, reward_xp, is_daily)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedMissions: Array<[string, string, string, string, number, number, number, number]> = [
      ['daily_feed_2', 'Bữa Ăn Đủ Đầy', 'Cho thú cưng ăn 2 lần trong ngày hôm nay.', 'feed_count', 2, 40, 25, 1],
      ['daily_play_1', 'Giờ Giải Lao Vui Vẻ', 'Chơi mini-game hoặc dùng đồ chơi cùng thú cưng 1 lần.', 'play_count', 1, 35, 25, 1],
      ['daily_clean_1', 'Sạch Sẽ Thơm Tho', 'Tắm rửa vệ sinh cho thú cưng 1 lần hôm nay.', 'clean_count', 1, 30, 20, 1],
      ['daily_health_80', 'Sức Khỏe Vững Vàng', 'Duy trì chỉ số Sức khỏe của thú cưng từ 80 trở lên.', 'health_above', 80, 45, 30, 1],
      ['daily_gift_1', 'Đồng Nghiệp Thân Thiện', 'Gửi 1 món quà động viên cho thú cưng của đồng nghiệp.', 'gift_count', 1, 35, 20, 1],
      ['streak_3_days', 'Người Chủ Kiên Trì', 'Đạt chuỗi đăng nhập nhận thưởng 3 ngày liên tiếp.', 'streak_days', 3, 120, 60, 0],
    ];

    for (const m of seedMissions) {
      insertMission.run(...m);
    }
  }

  const eventCountRow = db.prepare('SELECT COUNT(*) as cnt FROM events').get() as { cnt: number };
  if (eventCountRow.cnt === 0) {
    const now = Date.now();
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const insertEvent = db.prepare(`
      INSERT INTO events (title, description, reward_coins, starts_at, ends_at, is_active)
      VALUES (?, ?, ?, ?, ?, 1)
    `);
    insertEvent.run(
      'Tuần Lễ Chăm Sóc Thú Cưng Công Sở',
      'Tham gia sự kiện toàn công ty để nhận thưởng khích lệ và cùng đồng nghiệp giữ sức khỏe thú cưng trên 85%.',
      80,
      now - 86400000,
      now + weekMs
    );
    insertEvent.run(
      'Ngày Hội Kết Nối Phòng Ban',
      'Ghé thăm phòng thú cưng của đồng nghiệp ở các phòng ban khác và gửi lời chúc tích cực.',
      60,
      now,
      now + weekMs * 2
    );
  }

  // Seed non-login showcase colleagues so leaderboard and room visits work immediately
  const userCountRow = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (userCountRow.cnt === 0) {
    const now = Date.now();
    const insertColleague = db.prepare(`
      INSERT INTO users (email, password_hash, character_name, department, role, coins, care_score, login_streak, created_at)
      VALUES (?, NULL, ?, ?, 'employee', ?, ?, ?, ?)
    `);
    const insertPet = db.prepare(`
      INSERT INTO pets (user_id, name, species, level, xp, hunger, happiness, energy, hygiene, health, affection, equipped_hat, equipped_accessory, equipped_bed, equipped_decor, last_tick_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const colleagues = [
      {
        email: 'linh.tran@company.local',
        name: 'Trần Hải Linh',
        dept: 'Thiết kế',
        coins: 420,
        score: 380,
        streak: 5,
        petName: 'Mochi Bơ',
        species: 'mochi_cat',
        level: 4,
        xp: 60,
        hat: 'hat_beret',
        acc: 'acc_scarf',
        bed: 'bed_cloud',
        decor: 'decor_monstera',
      },
      {
        email: 'minh.nguyen@company.local',
        name: 'Nguyễn Quang Minh',
        dept: 'Kỹ thuật',
        coins: 360,
        score: 310,
        streak: 4,
        petName: 'Corgi Latte',
        species: 'corgi_pup',
        level: 3,
        xp: 45,
        hat: 'hat_crown',
        acc: 'acc_glasses',
        bed: 'bed_wood',
        decor: 'decor_starlight',
      },
      {
        email: 'thao.le@company.local',
        name: 'Lê Phương Thảo',
        dept: 'Nhân sự',
        coins: 295,
        score: 265,
        streak: 3,
        petName: 'Bông Bông',
        species: 'cloud_bunny',
        level: 3,
        xp: 20,
        hat: null,
        acc: 'acc_scarf',
        bed: 'bed_cloud',
        decor: 'decor_portrait',
      },
      {
        email: 'khoa.pham@company.local',
        name: 'Phạm Anh Khoa',
        dept: 'Sản phẩm',
        coins: 250,
        score: 215,
        streak: 2,
        petName: 'Hồ Ly Cam',
        species: 'pebble_fox',
        level: 2,
        xp: 70,
        hat: 'hat_beret',
        acc: null,
        bed: null,
        decor: 'decor_monstera',
      },
    ];

    for (const c of colleagues) {
      const res = insertColleague.run(c.email, c.name, c.dept, c.coins, c.score, c.streak, now - 86400000 * 3);
      const uid = Number(res.lastInsertRowid);
      insertPet.run(
        uid,
        c.petName,
        c.species,
        c.level,
        c.xp,
        88,
        91,
        84,
        92,
        96,
        68,
        c.hat,
        c.acc,
        c.bed,
        c.decor,
        now,
        now - 86400000 * 3
      );
    }
  }
}
