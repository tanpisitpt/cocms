import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole, UserStatus } from '../../users/entities/user.entity';

export async function seedSuperAdmin(dataSource: DataSource): Promise<void> {
  const userRepo = dataSource.getRepository(User);

  const email = process.env['SUPER_ADMIN_EMAIL'] ?? 'admin@cocms.io';
  const password = process.env['SUPER_ADMIN_PASSWORD'] ?? 'AdminPassword1!';

  const existing = await userRepo.findOne({ where: { email } });
  if (existing) {
    console.log(`Super Admin already exists: ${email}`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await userRepo.save({
    fullName: 'Super Admin',
    email,
    passwordHash,
    role: UserRole.SUPER_ADMIN,
    status: UserStatus.ACTIVE,
  });

  console.log(`Super Admin seeded: ${email}`);
}
