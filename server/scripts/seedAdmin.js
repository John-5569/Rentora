import { env } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { User } from '../src/models/User.js';

const run = async () => {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in the environment');
  }
  await connectDatabase();
  const existing = await User.findOne({ email: env.ADMIN_EMAIL.toLowerCase() });
  if (existing) {
    console.log('Admin account already exists');
  } else {
    await User.create({
      name: 'Rentora Admin',
      email: env.ADMIN_EMAIL,
      passwordHash: await User.hashPassword(env.ADMIN_PASSWORD),
      roles: ['admin']
    });
    console.log(`Admin account created for ${env.ADMIN_EMAIL}`);
  }
  await disconnectDatabase();
};

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
