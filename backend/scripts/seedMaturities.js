import dotenv from 'dotenv'
import mongoose from 'mongoose'
import Maturity from '../models/Maturity.js'

dotenv.config()

const mongoUri = process.env.MONGO_URI || process.argv[2]
if (!mongoUri) {
  console.error('MONGO_URI not provided. Set env or pass as first arg.')
  process.exit(1)
}

const seedData = [
  { name: 'Jupiter', start: 0, end: 12, note: 'Early growth — focus on learning, mentors, and curiosity.' },
  { name: 'Moon', start: 13, end: 19, note: 'Emotional development — focus on relationships and self-awareness.' },
  { name: 'Saturn', start: 20, end: 29, note: 'Forming structure — focus on skills, discipline, and career foundations.' },
  { name: 'Sun', start: 30, end: 39, note: 'Identity & leadership — focus on confidence, visibility, and responsibility.' },
  { name: 'Venus', start: 40, end: 49, note: 'Values & partnerships — focus on stable relationships and enjoyment.' },
  { name: 'Mars', start: 50, end: 59, note: 'Drive & action — focus on productivity, health, and clear goals.' },
  { name: 'Mercury', start: 60, end: 69, note: 'Communication & wisdom — focus on teaching, writing, and reflection.' },
  { name: 'Rahu', start: 70, end: 79, note: 'New perspectives — focus on exploration and unexpected opportunities.' },
  { name: 'Ketu', start: 80, end: 120, note: 'Reflection & simplification — focus on legacy, letting go, and insight.' },
]

async function seed() {
  try {
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true })
    console.log('Connected to MongoDB')
    await Maturity.deleteMany({})
    const created = await Maturity.insertMany(seedData)
    console.log(`Seeded ${created.length} maturity records`)
    await mongoose.disconnect()
    process.exit(0)
  } catch (err) {
    console.error('Seeding failed:', err)
    process.exit(1)
  }
}

seed()
