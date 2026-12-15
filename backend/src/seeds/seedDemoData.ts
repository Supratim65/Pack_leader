import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Trip } from '../models/Trip';
import { Expense } from '../models/Expense';
import { SosAlert } from '../models/SosAlert';
import { env } from '../config/environment';
import { TravelMode, TripStatus, UserRole, ExpenseCategory, SOSStatus } from '@packleader/shared';

export async function seedDemoData(): Promise<void> {
  console.log('🌱 Connecting to MongoDB for presentation demo seeding...');
  await mongoose.connect(env.mongodbUri);

  console.log('🧹 Clearing old demo data...');
  await Promise.all([
    User.deleteMany({}),
    Trip.deleteMany({}),
    Expense.deleteMany({}),
    SosAlert.deleteMany({}),
  ]);

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('password123', salt);

  console.log('👤 Creating Guide Demo Riders...');
  const users = await User.create([
    {
      name: 'Alex "Maverick" Vance',
      email: 'maverick@packleader.app',
      passwordHash,
      preferredTravelMode: TravelMode.MOTORCYCLE,
      emergencyContacts: [
        { name: 'Diana Vance', phone: '+1 (555) 901-2345', relationship: 'Spouse' },
      ],
    },
    {
      name: 'Elena "Valkyrie" Rostova',
      email: 'valkyrie@packleader.app',
      passwordHash,
      preferredTravelMode: TravelMode.ROAD_TRIP,
      emergencyContacts: [
        { name: 'Ivan Rostov', phone: '+1 (555) 432-1098', relationship: 'Brother' },
      ],
    },
    {
      name: 'Marcus "Ghost" Chen',
      email: 'ghost@packleader.app',
      passwordHash,
      preferredTravelMode: TravelMode.MOTORCYCLE,
      emergencyContacts: [
        { name: 'Mei Chen', phone: '+1 (555) 789-0123', relationship: 'Sister' },
      ],
    },
    {
      name: 'Sarah "Spark" Miller',
      email: 'spark@packleader.app',
      passwordHash,
      preferredTravelMode: TravelMode.MOTORCYCLE,
      emergencyContacts: [
        { name: 'David Miller', phone: '+1 (555) 321-6547', relationship: 'Father' },
      ],
    },
  ]);

  const [maverick, valkyrie, ghost, spark] = users;

  console.log('🗺️ Creating Showcase Expeditions...');
  // 1. ACTIVE EXPEDITION: Pacific Coast Highway Convoy
  const activeTrip = await Trip.create({
    name: 'Pacific Coast Highway & Big Sur Convoy',
    leader: maverick._id,
    travelMode: TravelMode.MOTORCYCLE,
    status: TripStatus.ACTIVE,
    inviteCode: 'PAC101',
    origin: {
      name: 'Twin Peaks Lookout, San Francisco',
      address: '501 Twin Peaks Blvd, San Francisco, CA 94114',
      coordinates: { latitude: 37.7544, longitude: -122.4477 },
    },
    destination: {
      name: 'Big Sur Coastal Camp',
      address: 'Highway 1, Big Sur, CA 93920',
      coordinates: { latitude: 36.2704, longitude: -121.8081 },
    },
    members: [
      { userId: maverick._id, name: maverick.name, role: UserRole.LEADER, joinedAt: new Date(Date.now() - 3600000 * 24), isActive: true },
      { userId: valkyrie._id, name: valkyrie.name, role: UserRole.SWEEPER, joinedAt: new Date(Date.now() - 3600000 * 20), isActive: true },
      { userId: ghost._id, name: ghost.name, role: UserRole.NAVIGATOR, joinedAt: new Date(Date.now() - 3600000 * 18), isActive: true },
      { userId: spark._id, name: spark.name, role: UserRole.MEMBER, joinedAt: new Date(Date.now() - 3600000 * 12), isActive: true },
    ],
    scheduledStart: new Date(Date.now() - 3600000 * 4),
    scheduledEnd: new Date(Date.now() + 3600000 * 48),
    actualStart: new Date(Date.now() - 3600000 * 4),
  });

  // 2. PLANNED EXPEDITION
  await Trip.create({
    name: 'High Sierra Alpine Pass Traverse',
    leader: maverick._id,
    travelMode: TravelMode.ROAD_TRIP,
    status: TripStatus.PLANNED,
    inviteCode: 'ALP202',
    origin: {
      name: 'Lake Tahoe South Shore',
      address: 'South Lake Tahoe, CA 96150',
      coordinates: { latitude: 38.9399, longitude: -119.9772 },
    },
    destination: {
      name: 'Yosemite Valley Rim',
      address: 'Yosemite National Park, CA 95389',
      coordinates: { latitude: 37.7456, longitude: -119.5936 },
    },
    members: [
      { userId: maverick._id, name: maverick.name, role: UserRole.LEADER, joinedAt: new Date(), isActive: true },
      { userId: valkyrie._id, name: valkyrie.name, role: UserRole.MEMBER, joinedAt: new Date(), isActive: true },
    ],
    scheduledStart: new Date(Date.now() + 3600000 * 24 * 7),
  });

  // 3. COMPLETED EXPEDITION
  await Trip.create({
    name: 'Redwood Backcountry Trail Run',
    leader: maverick._id,
    travelMode: TravelMode.HIKING,
    status: TripStatus.COMPLETED,
    inviteCode: 'RED303',
    origin: {
      name: 'Muir Woods Entrance',
      address: '1 Muir Woods Rd, Mill Valley, CA 94941',
      coordinates: { latitude: 37.8970, longitude: -122.5811 },
    },
    destination: {
      name: 'Stinson Beach Overlook',
      address: 'Stinson Beach, CA 94970',
      coordinates: { latitude: 37.9005, longitude: -122.6444 },
    },
    members: [
      { userId: maverick._id, name: maverick.name, role: UserRole.LEADER, joinedAt: new Date(Date.now() - 3600000 * 24 * 5), isActive: false },
      { userId: ghost._id, name: ghost.name, role: UserRole.MEMBER, joinedAt: new Date(Date.now() - 3600000 * 24 * 5), isActive: false },
    ],
    scheduledStart: new Date(Date.now() - 3600000 * 24 * 5),
    actualEnd: new Date(Date.now() - 3600000 * 24 * 3),
  });

  console.log('💳 Seeding Convoy Expenses & Debt Ledger...');
  const allParticipants = [
    { userId: maverick._id, name: maverick.name },
    { userId: valkyrie._id, name: valkyrie.name },
    { userId: ghost._id, name: ghost.name },
    { userId: spark._id, name: spark.name },
  ];

  await Expense.create([
    {
      tripId: activeTrip._id,
      paidBy: maverick._id,
      paidByName: maverick.name,
      participants: allParticipants,
      category: ExpenseCategory.FUEL,
      amount: 94.50,
      currency: 'USD',
      description: 'Convoy Premium Gas Refill - Shell Half Moon Bay',
      date: new Date(Date.now() - 3600000 * 3),
    },
    {
      tripId: activeTrip._id,
      paidBy: valkyrie._id,
      paidByName: valkyrie.name,
      participants: allParticipants,
      category: ExpenseCategory.FOOD,
      amount: 86.20,
      currency: 'USD',
      description: 'Coastal Roadhouse Team Lunch & Refreshments',
      date: new Date(Date.now() - 3600000 * 2),
    },
    {
      tripId: activeTrip._id,
      paidBy: ghost._id,
      paidByName: ghost.name,
      participants: allParticipants,
      category: ExpenseCategory.ACCOMMODATION,
      amount: 140.00,
      currency: 'USD',
      description: 'Big Sur State Park Campsite Permit (2 Nights)',
      date: new Date(Date.now() - 3600000 * 1),
    },
    {
      tripId: activeTrip._id,
      paidBy: maverick._id,
      paidByName: maverick.name,
      participants: allParticipants,
      category: ExpenseCategory.TOLL,
      amount: 36.00,
      currency: 'USD',
      description: 'Highway Express Fastrak Tolls & Passes',
      date: new Date(Date.now() - 3600000 * 2),
    },
    {
      tripId: activeTrip._id,
      paidBy: spark._id,
      paidByName: spark.name,
      participants: allParticipants,
      category: ExpenseCategory.OTHER,
      amount: 48.30,
      currency: 'USD',
      description: 'Emergency Tire Repair Kit & CO2 Cartridges',
      date: new Date(Date.now() - 3600000 * 1),
    },
  ]);

  console.log('🚨 Seeding Safety SOS Record...');
  await SosAlert.create({
    userId: spark._id,
    userName: spark.name,
    tripId: activeTrip._id,
    latitude: 36.9741,
    longitude: -122.0308,
    status: SOSStatus.RESOLVED,
    message: 'Temporary gravel slide on coastal curve — Rider OK, convoy regrouped',
    resolvedAt: new Date(Date.now() - 3600000 * 1),
  });

  console.log(`
╔════════════════════════════════════════════════════════════════╗
║         ✨ GUIDE PRESENTATION DEMO DATA INITIALIZED!           ║
╠════════════════════════════════════════════════════════════════╣
║  Rider 1 (Leader):    maverick@packleader.app / password123   ║
║  Rider 2 (Sweeper):   valkyrie@packleader.app / password123   ║
║  Rider 3 (Navigator): ghost@packleader.app / password123      ║
║  Rider 4 (Member):    spark@packleader.app / password123      ║
║                                                                ║
║  Active Expedition:   "Pacific Coast Highway & Big Sur Convoy" ║
║  Invite Code:         PAC101                                   ║
║  Pre-loaded Expenses: 5 ($405.00 total) with debt settlements ║
╚════════════════════════════════════════════════════════════════╝
  `);
}

// Run if called directly
if (require.main === module) {
  seedDemoData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Seeding failed:', err);
      process.exit(1);
    });
}
