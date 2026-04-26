import AppDataSource from '../../config/data-source';
import { seedSuperAdmin } from './super-admin.seed';

async function main(): Promise<void> {
  await AppDataSource.initialize();
  await seedSuperAdmin(AppDataSource);
  await AppDataSource.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
