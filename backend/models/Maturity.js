import mongoose from 'mongoose'

const MaturitySchema = new mongoose.Schema({
  name: { type: String, required: true },
  start: { type: Number, required: true },
  end: { type: Number, required: true },
  note: { type: String },
}, { timestamps: true })

const Maturity = mongoose.model('Maturity', MaturitySchema)
export default Maturity
