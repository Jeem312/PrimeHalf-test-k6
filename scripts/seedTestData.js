/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Test Data Seeder
 *
 *  Run BEFORE k6 tests:
 *    node scripts/seedTestData.js
 *
 *  What it does:
 *  - Creates 10 test users (testuser1@shadimate.com ... testuser10@)
 *  - Creates profiles for each user
 *  - Logs all user IDs so you can paste them into config/env.js
 * ═══════════════════════════════════════════════════════════════
 */

import mongoose from 'mongoose';
import bcrypt   from 'bcryptjs';
import dotenv   from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join }  from 'path';

dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '../.env') });

const DB_URL = process.env.DB_URL;
if (!DB_URL) { console.error('❌ DB_URL not set'); process.exit(1); }

// ─── Schemas (minimal inline) ────────────────────────────────────────────────
const UserSchema = new mongoose.Schema({
  name: String, email: String, phone: String, password: String,
  role: { type: String, default: 'user' },
  gender: String, isVerified: Boolean, isDeleted: Boolean,
  isBlocked: Boolean, isProfileCompleted: Boolean,
  subscription: { type: String, default: 'free' },
}, { timestamps: true });

const ProfileSchema = new mongoose.Schema({
  userId:  mongoose.Schema.Types.ObjectId,
  address: { divisionId: mongoose.Schema.Types.ObjectId, districtId: mongoose.Schema.Types.ObjectId },
  education: { graduation: { variety: String, institution: String, passingYear: String } },
  religion: { faith: String, practiceLevel: String },
  profession: String, economicalStatus: String, personality: String, habits: [String],
  aboutMe: String, birthDate: Date,
}, { timestamps: true });

const DivisionSchema  = new mongoose.Schema({ name: String });
const DistrictSchema  = new mongoose.Schema({ name: String, divisionId: String });

const User    = mongoose.model('User',    UserSchema);
const Profile = mongoose.model('Profile', ProfileSchema);
const Division = mongoose.model('Division', DivisionSchema);
const District = mongoose.model('District', DistrictSchema);

const GENDERS    = ['male', 'female'];
const PRACTICES  = ['Practicing', 'Regular', 'Occasional', 'Not Practicing'];
const ECONOMICAL = ['Low', 'Medium', 'High', 'Middle Class', 'Upper Middle Class'];
const PERSONALITIES = ['Caring Soul', 'Balanced Thinker', 'Ambitious Mind'];
const HABITS_LIST   = ['Reading Books', 'Traveling', 'Cooking', 'Sports', 'Technology'];
const PROFESSIONS   = ['Software Engineer', 'Doctor', 'Teacher', 'Banker', 'Entrepreneur'];

async function run() {
  await mongoose.connect(DB_URL);
  console.log('✅ Connected to MongoDB');

  // Find a division + district for profile address
  const division = await Division.findOne({});
  const district = await District.findOne({});

  if (!division || !district) {
    console.error('❌ No geo data found. Run the server once to seed geo data first.');
    process.exit(1);
  }

  console.log(`📍 Using Division: ${division.name}, District: ${district.name}`);

  const hashedPw = await bcrypt.hash('Test123456', 12);
  const createdUsers = [];

  for (let i = 1; i <= 10; i++) {
    const email  = `testuser${i}@shadimate.com`;
    const phone  = `0171000000${i < 10 ? '0' + i : i}`;
    const gender = i % 2 === 0 ? 'female' : 'male';

    // Upsert user
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({
        name:               `Test User ${i}`,
        email,
        phone,
        password:           hashedPw,
        gender,
        isVerified:         true,
        isDeleted:          false,
        isBlocked:          false,
        isProfileCompleted: true,
        subscription:       i <= 3 ? 'premium' : 'free',
      });
      console.log(`✅ Created user: ${email} (${gender}, ${user.subscription})`);
    } else {
      console.log(`⏭️  User exists: ${email}`);
    }

    createdUsers.push(user);

    // Upsert profile
    const existingProfile = await Profile.findOne({ userId: user._id });
    if (!existingProfile) {
      await Profile.create({
        userId:           user._id,
        address:          { divisionId: division._id, districtId: district._id },
        education:        { graduation: { variety: 'Varsity', institution: 'Test University', passingYear: '2020' } },
        religion:         { faith: 'Islam', practiceLevel: PRACTICES[i % PRACTICES.length] },
        profession:       PROFESSIONS[i % PROFESSIONS.length],
        economicalStatus: ECONOMICAL[i % ECONOMICAL.length],
        personality:      PERSONALITIES[i % PERSONALITIES.length],
        habits:           [HABITS_LIST[i % HABITS_LIST.length]],
        aboutMe:          `I am test user ${i} for performance testing.`,
        birthDate:        new Date(1995 + (i % 10), i % 12, i + 1),
      });
      console.log(`   📋 Profile created for ${email}`);
    }
  }

  // ─── Print summary ──────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════════');
  console.log('  Copy these IDs into tests/config/env.js');
  console.log('═══════════════════════════════════════════════');
  console.log('\nexport const TARGET_USER_IDS = [');
  createdUsers.slice(0, 3).forEach(u => {
    console.log(`  '${u._id}',`);
  });
  console.log('];\n');
  console.log(`Division ID : ${division._id}`);
  console.log(`District ID : ${district._id}`);
  console.log('═══════════════════════════════════════════════\n');

  await mongoose.disconnect();
  console.log('✅ Seeding complete!');
}

run().catch(err => {
  console.error('❌ Seed error:', err);
  process.exit(1);
});
