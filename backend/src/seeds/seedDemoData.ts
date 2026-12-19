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

  await ensureDemoSeeded();
}

/**
 * Idempotent seed check for production / hosted startups.
 * Ensures demo accounts & sample trips exist without deleting existing user data.
 */
export async function ensureDemoSeeded(): Promise<void> {
  const demoEmails = [
    'maverick@packleader.app',
    'valkyrie@packleader.app',
    'ghost@packleader.app',
    'spark@packleader.app',
  ];

  const templates = [
    {
      name: 'Supratim "Captain" Banerjee',
      email: 'maverick@packleader.app',
      preferredTravelMode: TravelMode.MOTORCYCLE,
      emergencyContacts: [{ name: 'Emergency Contact', phone: 'xxxxxxxxxxx', relationship: 'Family' }],
    },
    {
      name: 'Aarav "Sweeper" Sen',
      email: 'valkyrie@packleader.app',
      preferredTravelMode: TravelMode.MOTORCYCLE,
      emergencyContacts: [{ name: 'Emergency Contact', phone: 'xxxxxxxxxxx', relationship: 'Brother' }],
    },
    {
      name: 'Kabir "Navigator" Roy',
      email: 'ghost@packleader.app',
      preferredTravelMode: TravelMode.ROAD_TRIP,
      emergencyContacts: [{ name: 'Emergency Contact', phone: 'xxxxxxxxxxx', relationship: 'Spouse' }],
    },
    {
      name: 'Ananya "Spark" Das',
      email: 'spark@packleader.app',
      preferredTravelMode: TravelMode.FAMILY,
      emergencyContacts: [{ name: 'Emergency Contact', phone: 'xxxxxxxxxxx', relationship: 'Father' }],
    },
  ];

  const existingUsers = await User.find({ email: { $in: demoEmails } });
  const existingByEmail = new Map(existingUsers.map((u) => [u.email, u]));

  if (existingUsers.length < demoEmails.length) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);

    for (const tpl of templates) {
      if (!existingByEmail.has(tpl.email)) {
        const created = await User.create({ ...tpl, passwordHash });
        existingByEmail.set(tpl.email, created);
      }
    }

    console.log('👤 Seeded missing demo accounts for Instant Demo Access');
  }

  // Mask any legacy seeded phone numbers on existing demo accounts
  await User.updateMany(
    { email: { $in: demoEmails }, 'emergencyContacts.phone': { $regex: /^\+91\s*9830/ } },
    { $set: { 'emergencyContacts.$[].phone': 'xxxxxxxxxxx' } }
  );

  const allDemoUsers = demoEmails.map((email) => existingByEmail.get(email)!);
  const existingDemoTrip = await Trip.findOne({ inviteCode: { $in: ['KOL101', 'HIM202'] } });
  if (!existingDemoTrip && allDemoUsers.length === 4) {
    await seedDemoTripsAndExtras(allDemoUsers);
  }
}

async function seedDemoTripsAndExtras(users: Awaited<ReturnType<typeof User.create>>) {
  const [captain, sweeper, navigator, spark] = users;

  console.log('🗺️ Creating Preset Indian Bike Expeditions...');
  // 1. ACTIVE EXPEDITION: Kolkata -> Benaras (Varanasi)
  const activeTrip = await Trip.create({
    name: 'Kolkata ➔ Benaras Grand Trunk Bike Ride',
    leader: captain._id,
    travelMode: TravelMode.MOTORCYCLE,
    vehicleType: 'bike',
    plannedMemberCount: 4,
    offlineMapCached: true,
    status: TripStatus.ACTIVE,
    inviteCode: 'KOL101',
    origin: {
      name: 'Kolkata',
      address: 'Vidyasagar Setu / Dankuni NH19 Gateway, Kolkata',
      coordinates: { latitude: 22.5726, longitude: 88.3639 },
    },
    destination: {
      name: 'Benaras (Varanasi)',
      address: 'Assi Ghat & Dashashwamedh, Varanasi, UP',
      coordinates: { latitude: 25.3176, longitude: 82.9739 },
    },
    routeSummary: {
      routeId: 'kol-ben-express',
      name: 'NH19 Grand Trunk Express (Fastest Bike Route)',
      highways: 'NH19 (Asian Highway 1)',
      viaCities: [
        'Kolkata (Dankuni)',
        'Bardhaman',
        'Durgapur',
        'Asansol',
        'Dhanbad',
        'Barhi',
        'Sasaram',
        'Mohania',
        'Mughalsarai',
        'Benaras (Varanasi)',
      ],
      distanceKm: 685,
      durationMinutes: 700,
      tag: 'Fastest & Safest',
      coordinates: [
        { latitude: 22.5726, longitude: 88.3639 },
        { latitude: 22.6716, longitude: 88.3037 },
        { latitude: 23.2324, longitude: 87.8615 },
        { latitude: 23.5204, longitude: 87.3119 },
        { latitude: 23.6889, longitude: 86.9661 },
        { latitude: 23.7957, longitude: 86.4304 },
        { latitude: 24.2961, longitude: 85.4150 },
        { latitude: 24.9502, longitude: 84.0167 },
        { latitude: 25.1741, longitude: 83.6238 },
        { latitude: 25.2820, longitude: 83.1160 },
        { latitude: 25.3176, longitude: 82.9739 },
      ],
    },
    halts: [
      {
        id: 'h-ben-1',
        name: 'Shaktigarh Highway Tea & Langcha Stop',
        type: 'tea',
        latitude: 23.2045,
        longitude: 87.9332,
        estimatedStopMins: 20,
        notes: 'Morning tea & convoy check',
      },
      {
        id: 'h-ben-2',
        name: 'Topchanchi Lake & Parasnath Viewpoint',
        type: 'scenic',
        latitude: 23.9041,
        longitude: 86.1955,
        estimatedStopMins: 25,
        notes: 'Scenic lake stop + fuel refill nearby',
      },
      {
        id: 'h-ben-3',
        name: 'Sasaram Grand Trunk Dhaba Lunch',
        type: 'lunch',
        latitude: 24.9502,
        longitude: 84.0167,
        estimatedStopMins: 45,
        notes: 'Midway lunch break with bike bay',
      },
      {
        id: 'h-ben-4',
        name: 'Assi Ghat Heritage Night Halt, Benaras',
        type: 'night_halt',
        latitude: 25.2896,
        longitude: 83.0067,
        estimatedStopMins: 480,
        notes: 'Night stay & Ganga Aarti meetup point',
      },
    ],
    members: [
      { userId: captain._id, name: captain.name, role: UserRole.LEADER, joinedAt: new Date(Date.now() - 3600000 * 12), isActive: true },
      { userId: sweeper._id, name: sweeper.name, role: UserRole.SWEEPER, joinedAt: new Date(Date.now() - 3600000 * 10), isActive: true },
      { userId: navigator._id, name: navigator.name, role: UserRole.NAVIGATOR, joinedAt: new Date(Date.now() - 3600000 * 9), isActive: true },
      { userId: spark._id, name: spark.name, role: UserRole.MEMBER, joinedAt: new Date(Date.now() - 3600000 * 8), isActive: true },
    ],
    scheduledStart: new Date(Date.now() - 3600000 * 4),
    scheduledEnd: new Date(Date.now() + 3600000 * 36),
    actualStart: new Date(Date.now() - 3600000 * 4),
  });

  // 2. PLANNED EXPEDITION: Kolkata -> Himachal Pradesh (Manali)
  await Trip.create({
    name: 'Kolkata ➔ Himachal Pradesh Himalayan Ride',
    leader: captain._id,
    travelMode: TravelMode.MOTORCYCLE,
    vehicleType: 'bike',
    plannedMemberCount: 4,
    offlineMapCached: true,
    status: TripStatus.PLANNED,
    inviteCode: 'HIM202',
    origin: {
      name: 'Kolkata',
      address: 'Kolkata NH19 Start Point',
      coordinates: { latitude: 22.5726, longitude: 88.3639 },
    },
    destination: {
      name: 'Himachal Pradesh (Manali)',
      address: 'Mall Road, Manali, Himachal Pradesh',
      coordinates: { latitude: 32.2432, longitude: 77.1892 },
    },
    routeSummary: {
      routeId: 'kol-hp-express',
      name: 'NH19 Grand Trunk & Himalayan Express',
      highways: 'NH19 ➔ NH44 ➔ NH205 ➔ NH3',
      viaCities: [
        'Kolkata',
        'Asansol',
        'Dhanbad',
        'Varanasi',
        'Prayagraj',
        'Agra',
        'New Delhi',
        'Chandigarh',
        'Mandi',
        'Manali (Himachal)',
      ],
      distanceKm: 1915,
      durationMinutes: 1950,
      tag: 'Fastest & Best Highway',
      coordinates: [
        { latitude: 22.5726, longitude: 88.3639 },
        { latitude: 23.6889, longitude: 86.9661 },
        { latitude: 23.7957, longitude: 86.4304 },
        { latitude: 25.3176, longitude: 82.9739 },
        { latitude: 25.4358, longitude: 81.8463 },
        { latitude: 27.1767, longitude: 78.0081 },
        { latitude: 28.6139, longitude: 77.2090 },
        { latitude: 30.7333, longitude: 76.7794 },
        { latitude: 31.7087, longitude: 76.9320 },
        { latitude: 32.2432, longitude: 77.1892 },
      ],
    },
    halts: [
      {
        id: 'h-hp-1',
        name: 'Asansol Rider Fuel & Check',
        type: 'fuel',
        latitude: 23.6889,
        longitude: 86.9661,
        estimatedStopMins: 20,
        notes: 'Refuel before Jharkhand stretch',
      },
      {
        id: 'h-hp-3',
        name: 'Varanasi Ganga Riverside Night Halt',
        type: 'night_halt',
        latitude: 25.3176,
        longitude: 82.9739,
        estimatedStopMins: 480,
        notes: 'Day 1 Night Halt',
      },
      {
        id: 'h-hp-6',
        name: 'Pandoh Dam & Beas Valley Overlook',
        type: 'scenic',
        latitude: 31.6710,
        longitude: 77.0580,
        estimatedStopMins: 25,
        notes: 'Scenic viewpoint before Kullu',
      },
    ],
    members: [
      { userId: captain._id, name: captain.name, role: UserRole.LEADER, joinedAt: new Date(), isActive: true },
      { userId: sweeper._id, name: sweeper.name, role: UserRole.SWEEPER, joinedAt: new Date(), isActive: true },
    ],
    scheduledStart: new Date(Date.now() + 3600000 * 24 * 5),
  });

  console.log('💳 Seeding Convoy Expenses & Participant Breakdown...');
  const allParticipants = [
    { userId: captain._id, name: captain.name },
    { userId: sweeper._id, name: sweeper.name },
    { userId: navigator._id, name: navigator.name },
    { userId: spark._id, name: spark.name },
  ];

  await Expense.create([
    {
      tripId: activeTrip._id,
      paidBy: captain._id,
      paidByName: captain.name,
      participants: allParticipants,
      category: ExpenseCategory.FUEL,
      amount: 3200,
      currency: 'INR',
      description: 'Convoy Petrol Refill (4 Bikes) — Asansol NH19 Pump',
      date: new Date(Date.now() - 3600000 * 3),
    },
    {
      tripId: activeTrip._id,
      paidBy: sweeper._id,
      paidByName: sweeper.name,
      participants: allParticipants,
      category: ExpenseCategory.FOOD,
      amount: 1840,
      currency: 'INR',
      description: 'Shaktigarh Breakfast & Sasaram Dhaba Lunch',
      date: new Date(Date.now() - 3600000 * 2),
    },
    {
      tripId: activeTrip._id,
      paidBy: navigator._id,
      paidByName: navigator.name,
      participants: allParticipants,
      category: ExpenseCategory.ACCOMMODATION,
      amount: 4800,
      currency: 'INR',
      description: 'Assi Ghat Heritage Rider Hostel (Night Halt)',
      date: new Date(Date.now() - 3600000 * 1),
    },
    {
      tripId: activeTrip._id,
      paidBy: captain._id,
      paidByName: captain.name,
      participants: allParticipants,
      category: ExpenseCategory.TOLL,
      amount: 760,
      currency: 'INR',
      description: 'NH19 Highway Express Tolls & Ghat Parking',
      date: new Date(Date.now() - 3600000 * 2),
    },
    {
      tripId: activeTrip._id,
      paidBy: spark._id,
      paidByName: spark.name,
      participants: allParticipants,
      category: ExpenseCategory.OTHER,
      amount: 1200,
      currency: 'INR',
      description: 'Chain Lube, Puncture Kit & First-Aid Supplies',
      date: new Date(Date.now() - 3600000 * 1),
    },
  ]);

  console.log('🚨 Seeding Safety SOS History...');
  await SosAlert.create({
    userId: spark._id,
    userName: spark.name,
    tripId: activeTrip._id,
    latitude: 23.9041,
    longitude: 86.1955,
    status: SOSStatus.RESOLVED,
    message: 'Minor rear puncture near Topchanchi — Repaired & Convoy Resumed',
    resolvedAt: new Date(Date.now() - 3600000 * 1),
  });

  console.log('✨ Demo seed complete (Kolkata -> Benaras & Kolkata -> Himachal Pradesh)!');
}

if (require.main === module) {
  seedDemoData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Seeding failed:', err);
      process.exit(1);
    });
}
