import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, type IUser, type UserRole } from '../../src/models/User.js';
import { env } from '../../src/config/env.js';

export async function createTestUser(
  overrides: { name?: string; email?: string; password?: string; role?: UserRole } = {}
): Promise<{ user: IUser; token: string }> {
  const role = overrides.role ?? 'user';
  const email = overrides.email ?? `${role}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const passwordHash = await bcrypt.hash(overrides.password ?? 'Password123!', 10);

  const user = await User.create({
    name: overrides.name ?? (role === 'admin' ? 'Admin User' : 'Regular User'),
    email,
    passwordHash,
    role,
  });

  const token = jwt.sign(
    { userId: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: '1h' }
  );

  return { user, token };
}
