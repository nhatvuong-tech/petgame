import { Router } from 'express';
import {
  getAdminAuthStatus,
  hashPassword,
  requireAuth,
  signAuthToken,
  verifyAdminPasscode,
  verifyPassword,
  type AuthedRequest,
} from '../auth.ts';
import { db } from '../db.ts';
import { getTodayKey, giveStarterPack, syncPetStats, type PetSpecies } from '../gameEngine.ts';

export const authRouter = Router();

const VALID_SPECIES: PetSpecies[] = ['mochi_cat', 'corgi_pup', 'cloud_bunny', 'pebble_fox'];

authRouter.post('/register', (req, res) => {
  try {
    const body = req.body as {
      email?: string;
      password?: string;
      recoveryPin?: string;
      characterName?: string;
      department?: string;
      petName?: string;
      species?: string;
    };

    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const recoveryPin = (body.recoveryPin || '').trim();
    const characterName = (body.characterName || '').trim();
    const department = (body.department || 'Kỹ thuật').trim();
    const petName = (body.petName || '').trim();
    const species = (body.species || 'mochi_cat') as PetSpecies;

    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Email công ty không hợp lệ.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Mật khẩu cần tối thiểu 6 ký tự.' });
      return;
    }
    if (recoveryPin.length < 4 || recoveryPin.length > 12) {
      res.status(400).json({ error: 'Mã khôi phục cá nhân cần từ 4 đến 12 ký tự.' });
      return;
    }
    if (characterName.length < 2 || characterName.length > 40) {
      res.status(400).json({ error: 'Tên nhân vật cần từ 2 đến 40 ký tự.' });
      return;
    }
    if (petName.length < 2 || petName.length > 30) {
      res.status(400).json({ error: 'Tên thú cưng cần từ 2 đến 30 ký tự.' });
      return;
    }
    if (!VALID_SPECIES.includes(species)) {
      res.status(400).json({ error: 'Loài thú cưng không hợp lệ.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;
    if (existing) {
      res.status(409).json({ error: 'Email này đã được đăng ký.' });
      return;
    }

    const now = Date.now();
    const today = getTodayKey();
    const passwordHash = hashPassword(password);
    const recoveryPinHash = hashPassword(recoveryPin);

    const insertUser = db.prepare(`
      INSERT INTO users (email, password_hash, recovery_pin_hash, character_name, department, role, coins, care_score, login_streak, last_login_date, created_at)
      VALUES (?, ?, ?, ?, ?, 'employee', 180, 10, 1, ?, ?)
    `);
    const result = insertUser.run(email, passwordHash, recoveryPinHash, characterName, department, today, now);
    const userId = Number(result.lastInsertRowid);

    db.prepare(`
      INSERT INTO pets (user_id, name, species, level, xp, hunger, happiness, energy, hygiene, health, affection, last_tick_at, created_at)
      VALUES (?, ?, ?, 1, 0, 86, 88, 92, 90, 100, 25, ?, ?)
    `).run(userId, petName, species, now, now);

    giveStarterPack(userId);

    const token = signAuthToken({ userId, email, role: 'employee' });
    res.status(201).json({
      token,
      user: {
        id: userId,
        email,
        characterName,
        department,
        role: 'employee',
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Không thể tạo tài khoản lúc này.' });
  }
});

authRouter.post('/login', (req, res) => {
  try {
    const body = req.body as { email?: string; password?: string };
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    const user = db
      .prepare('SELECT id, email, password_hash, character_name, department, role, is_active, login_streak, last_login_date FROM users WHERE email = ?')
      .get(email) as
      | {
          id: number;
          email: string;
          password_hash: string | null;
          character_name: string;
          department: string;
          role: string;
          is_active: number;
          login_streak: number;
          last_login_date: string | null;
        }
      | undefined;

    if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
      return;
    }

    if (!user.is_active) {
      res.status(403).json({ error: 'Tài khoản của bạn đang bị tạm khóa. Vui lòng liên hệ quản trị viên.' });
      return;
    }

    const today = getTodayKey();
    if (user.last_login_date !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
      const nextStreak = user.last_login_date === yKey ? user.login_streak + 1 : 1;
      db.prepare('UPDATE users SET login_streak = ?, last_login_date = ? WHERE id = ?').run(nextStreak, today, user.id);
    }

    const pet = db.prepare('SELECT id FROM pets WHERE user_id = ?').get(user.id) as { id: number } | undefined;
    if (pet) {
      syncPetStats(pet.id);
    }

    const role = user.role === 'admin' ? 'admin' : 'employee';
    const token = signAuthToken({ userId: user.id, email: user.email, role });
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        characterName: user.character_name,
        department: user.department,
        role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Đăng nhập thất bại.' });
  }
});

authRouter.post('/reset-password', (req, res) => {
  try {
    const body = req.body as { email?: string; recoveryPin?: string; newPassword?: string };
    const email = (body.email || '').trim().toLowerCase();
    const recoveryPin = (body.recoveryPin || '').trim();
    const newPassword = body.newPassword || '';

    if (!email || !recoveryPin || newPassword.length < 6) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ Email, Mã khôi phục và Mật khẩu mới (tối thiểu 6 ký tự).' });
      return;
    }

    const user = db
      .prepare('SELECT id, recovery_pin_hash FROM users WHERE email = ?')
      .get(email) as { id: number; recovery_pin_hash: string | null } | undefined;

    if (!user || !user.recovery_pin_hash || !verifyPassword(recoveryPin, user.recovery_pin_hash)) {
      res.status(400).json({ error: 'Email hoặc mã khôi phục cá nhân không khớp.' });
      return;
    }

    const nextHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, user.id);
    res.json({ message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Không thể đặt lại mật khẩu lúc này.' });
  }
});

authRouter.get('/admin-status', (_req, res) => {
  res.json(getAdminAuthStatus());
});

authRouter.post('/admin-claim', (req, res) => {
  try {
    const status = getAdminAuthStatus();
    if (status.envConfigured || status.claimed) {
      res.status(409).json({ error: 'Mã quản trị đã được thiết lập trước đó.' });
      return;
    }

    const body = req.body as { passcode?: string };
    const passcode = (body.passcode || '').trim();
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Mật mã quản trị cần tối thiểu 6 ký tự.' });
      return;
    }

    const hash = hashPassword(passcode);
    const insertResult = db
      .prepare("INSERT OR IGNORE INTO app_settings (key, value) VALUES ('admin_passcode_hash', ?)")
      .run(hash);

    if (insertResult.changes === 0) {
      res.status(409).json({ error: 'Mã quản trị đã được thiết lập trước đó.' });
      return;
    }

    const token = signAuthToken({ userId: 0, email: 'admin@company.local', role: 'admin' });
    res.status(201).json({
      token,
      user: {
        id: 0,
        email: 'admin@company.local',
        characterName: 'Quản trị viên Công ty',
        department: 'Điều hành',
        role: 'admin',
      },
    });
  } catch (err) {
    console.error('Admin claim error:', err);
    res.status(500).json({ error: 'Không thể khởi tạo quyền quản trị.' });
  }
});

authRouter.post('/admin-login', (req, res) => {
  const body = req.body as { passcode?: string };
  const passcode = (body.passcode || '').trim();
  if (!passcode || !verifyAdminPasscode(passcode)) {
    res.status(401).json({ error: 'Mật mã quản trị không chính xác.' });
    return;
  }
  const token = signAuthToken({ userId: 0, email: 'admin@company.local', role: 'admin' });
  res.json({
    token,
    user: {
      id: 0,
      email: 'admin@company.local',
      characterName: 'Quản trị viên Công ty',
      department: 'Điều hành',
      role: 'admin',
    },
  });
});

authRouter.get('/me', requireAuth, (req: AuthedRequest, res) => {
  if (!req.authUser) {
    res.status(401).json({ error: 'Chưa xác thực.' });
    return;
  }
  if (req.authUser.id === 0 && req.authUser.role === 'admin') {
    res.json({
      user: {
        id: 0,
        email: req.authUser.email,
        characterName: 'Quản trị viên Công ty',
        department: 'Điều hành',
        role: 'admin',
      },
    });
    return;
  }
  const user = db
    .prepare('SELECT id, email, character_name, department, role, coins, care_score, login_streak FROM users WHERE id = ?')
    .get(req.authUser.id) as
    | {
        id: number;
        email: string;
        character_name: string;
        department: string;
        role: string;
        coins: number;
        care_score: number;
        login_streak: number;
      }
    | undefined;

  if (!user) {
    res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
    return;
  }

  res.json({
    user: {
      id: user.id,
      email: user.email,
      characterName: user.character_name,
      department: user.department,
      role: user.role,
      coins: user.coins,
      careScore: user.care_score,
      loginStreak: user.login_streak,
    },
  });
});
