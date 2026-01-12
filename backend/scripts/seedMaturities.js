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
  { name: 'Jupiter', start: 15, end: 20, note: 'Jupiter’s maturity age may result in opportunities for education, family growth (via marriage or childbirth) or increase in wealth.' },
  { name: 'Sun', start: 21, end: 22, note: 'Sun’s maturity age may result in career advancement, uncovering life path.' },
  { name: 'Moon', start: 23, end: 24, note: 'Moon’s maturity age may result in a residential move.' },
  { name: 'Venus', start: 25, end: 27, note: 'Venus’s maturity age may result in a romantic relationship or even marriage. Venus can increase wealth depending on chart placement.' },
  { name: 'Mars', start: 28, end: 31, note: 'Mars maturity age may result in opportunities for land acquisition or property purchase. Younger brothers can experience growth opportunities depending on chart placement.' },
  { name: 'Mercury', start: 32, end: 35, note: 'Mercury’s maturity age may result in furthering learning, education. It can increase friendship circles and networks.' },
  { name: 'Saturn', start: 36, end: 39, note: 'Saturn’s maturity age may result in opportunities for career development, including a new career path, leading to security and stability in life.' },
  { name: 'North Node (Rahu)', start: 42, end: 47, note: 'New perspectives — focus on exploration and unexpected opportunities.' },
  { name: 'South Node (Ketu)', start: 48, end: 54, note: 'Ketu’s maturity age may result in sudden events that bring forced change in life circumstances. Depending on placement in chart, that area of life will be impacted.' },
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
