import mongoose from 'mongoose'

const UslugaStampeSchema = new mongoose.Schema(
  {
    idUsluge: { type: String, required: true, trim: true },
    tipStampe: { type: String, required: true, trim: true },
    dodatnaCenaPoKomadu: { type: Number, required: true, min: 0 },
    maxSirinaMm: { type: Number, required: true, min: 1 },
    maxVisinaMm: { type: Number, required: true, min: 1 }
  },
  { _id: false }
)

const ProizvodSchema = new mongoose.Schema(
  {
    stamparija: { type: mongoose.Schema.Types.ObjectId, ref: 'KorisnikModel', required: true },
    sifra: { type: String, required: true, trim: true },
    naziv: { type: String, required: true, trim: true },
    opis: { type: String, required: true, trim: true },
    kategorija: { type: String, required: true, trim: true },
    potkategorija: { type: String, required: true, trim: true },
    jedinicnaCena: { type: Number, required: true, min: 0 },
    kolicinaNaLageru: { type: Number, required: true, min: 0, validate: Number.isInteger },
    dostupneBoje: { type: [String], default: [] },
    slikaUrl: { type: String, default: '' },
    dodatneSlike: { type: [String], default: [] },
    uslugeStampe: { type: [UslugaStampeSchema], default: [] },
    aktivan: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'proizvodi' }
)

ProizvodSchema.index({ stamparija: 1, sifra: 1 }, { unique: true })
ProizvodSchema.index({ naziv: 1 })
ProizvodSchema.index({ kategorija: 1, potkategorija: 1, aktivan: 1 })

export default mongoose.model('ProizvodModel', ProizvodSchema)
