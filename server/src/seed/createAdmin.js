import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';

const [, , emailArg, passwordArg, usernameArg] = process.argv;

const email = (emailArg || 'admin@openshelf.app').trim().toLowerCase();
const password = passwordArg || 'Admin1234!';
const username = (usernameArg || email.split('@')[0].replace(/[^a-z0-9_-]/g, '') || 'admin').slice(
  0,
  30
);

async function main() {
  await connectDB();

  const passwordHash = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ $or: [{ email }, { username }] });

  if (existing) {
    existing.email = email;
    existing.passwordHash = passwordHash;
    existing.role = 'admin';
    existing.emailVerified = true;
    await existing.save();
    console.log(`Updated existing user "${existing.username}" (${existing.email}) as admin.`);
  } else {
    const created = await User.create({
      name: 'Admin',
      username,
      email,
      passwordHash,
      role: 'admin',
      emailVerified: true,
    });
    console.log(`Created admin user "${created.username}" (${created.email}).`);
  }

  await disconnectDB();
}

main().catch(async (err) => {
  console.error('Failed to create admin user:', err.message);
  await disconnectDB();
  process.exit(1);
});
