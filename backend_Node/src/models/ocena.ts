import mongoose from 'mongoose'

const OcenaSchema = new mongoose.Schema(
  {
    klijent: { type: mongoose.Schema.Types.ObjectId, ref: 'KorisnikModel', required: true },
    proizvod: { type: mongoose.Schema.Types.ObjectId, ref: 'ProizvodModel', required: true },
    faktura: { type: mongoose.Schema.Types.ObjectId, ref: 'FakturaModel', required: true },
    stavkaFakture: { type: mongoose.Schema.Types.ObjectId, required: true },
    glas: { type: String, required: true, enum: ['like', 'dislike'] },
    komentar: { type: String, required: true, trim: true, maxlength: 1000 }
  },
  { timestamps: true, collection: 'ocene' }
)

OcenaSchema.index({ klijent: 1, stavkaFakture: 1 }, { unique: true })
OcenaSchema.index({ proizvod: 1, createdAt: -1 })

export default mongoose.model('OcenaModel', OcenaSchema)
