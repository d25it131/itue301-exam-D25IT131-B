const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const doctorsData = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatology',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Kulkarni',
    specialization: 'Orthopedics',
    consultationFee: 900,
    isAvailable: false, // At least one doctor unavailable as required
  },
  {
    name: 'Dr. Neha Patel',
    specialization: 'General Medicine',
    consultationFee: 400,
    isAvailable: true,
  },
];

const seedDatabase = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is missing in backend/.env');
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log(`Connected to MongoDB (${mongoose.connection.name}) for seeding...`);

    const seededDoctors = [];
    for (const doc of doctorsData) {
      const saved = await Doctor.findOneAndUpdate(
        { name: doc.name },
        doc,
        { upsert: true, new: true, runValidators: true }
      );
      seededDoctors.push(saved);
    }

    // Seed a default doctor user account for testing doctor-only routes
    const existingDoctorUser = await User.findOne({ email: 'doctor@medislot.com' });
    if (!existingDoctorUser) {
      const hashedPassword = await bcrypt.hash('Doctor@123', 10);
      await User.create({
        name: 'Dr. Aarav Mehta',
        email: 'doctor@medislot.com',
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      });
      console.log('Seeded doctor login user: doctor@medislot.com (role: doctor)');
    } else {
      console.log('Doctor login user already exists: doctor@medislot.com');
    }

    console.log(`Seeded ${seededDoctors.length} doctor records:`);
    seededDoctors.forEach((d) => {
      console.log(
        ` - ${d.name} | ${d.specialization} | Fee: Rs.${d.consultationFee} | Available: ${d.isAvailable}`
      );
    });

    await mongoose.connection.close();
    console.log('Database seeding completed and connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDatabase();
