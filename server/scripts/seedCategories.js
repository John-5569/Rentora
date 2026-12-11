import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Category } from '../src/models/Category.js';
import { slugify } from '../src/utils/slugify.js';
import { categorySeedData } from './categorySeedData.js';

const run = async () => {
  await connectDatabase();
  let created = 0;
  for (const [index, entry] of categorySeedData.entries()) {
    const slug = slugify(entry.name);
    const existing = await Category.findOne({ slug });
    if (existing) continue;
    await Category.create({ ...entry, slug, sortOrder: index });
    created += 1;
  }
  console.log(`Categories created: ${created}, already present: ${categorySeedData.length - created}`);
  await disconnectDatabase();
};

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
