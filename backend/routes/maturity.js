import express from 'express'
import Maturity from '../models/Maturity.js'

const router = express.Router()

// List all maturities
router.get('/', async (req, res, next) => {
  try {
    const items = await Maturity.find().sort({ start: 1 })
    res.json(items)
  } catch (err) {
    next(err)
  }
})

// Get maturities matching an age
router.get('/for-age', async (req, res, next) => {
  try {
    const age = parseInt(req.query.age, 10)
    if (Number.isNaN(age)) return res.status(400).json({ message: 'age query required as number' })
    const items = await Maturity.find({ start: { $lte: age }, end: { $gte: age } }).sort({ start: 1 })
    res.json(items)
  } catch (err) {
    next(err)
  }
})

// Admin: create a maturity item
router.post('/', async (req, res, next) => {
  try {
    const { name, start, end, note } = req.body
    if (!name || !start || !end) return res.status(400).json({ message: 'name,start,end required' })
    const item = new Maturity({ name, start, end, note })
    await item.save()
    res.status(201).json(item)
  } catch (err) {
    next(err)
  }
})

export default router
