import dotenv from 'dotenv'
import mongoose from 'mongoose'
import Maturity from '../models/Maturity.js'

dotenv.config()

const mongoUri = process.env.MONGO_URI || process.argv[2]
const ageArg = process.argv[3] || process.argv[2]
const age = ageArg ? parseInt(ageArg, 10) : NaN

if (!mongoUri) {
  console.error('MONGO_URI not set. Set env or pass as first arg.')
  process.exit(1)
}
if (!Number.isFinite(age)) {
  console.error('Usage: node scripts/testForAge.js <MONGO_URI?> <age>  OR set MONGO_URI in env and pass <age>')
  process.exit(1)
}

async function run() {
  try {
    await mongoose.connect(mongoUri)
    const matches = await Maturity.find({ start: { $lte: age }, end: { $gte: age } }).lean()
    console.log(JSON.stringify(matches, null, 2))
    await mongoose.disconnect()
    process.exit(0)
  } catch (err) {
    console.error('Test failed:', err)
    process.exit(1)
  }
}

run()
