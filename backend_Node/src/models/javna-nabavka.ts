import mongoose from 'mongoose'

const TrazenaStavkaSchema = new mongoose.Schema(
  {
    naziv: { type: String, required: true },
    kategorija: { type: String, required: true },
    potkategorija: { type: String, required: true },
    boja: { type: String, default: 'Bela' },
    tipStampe: { type: String, required: true },
    kolicina: { type: Number, required: true, min: 1 },
    tekstZaStampu: { type: String, default: '' },
    slikaZaStampu: { type: String, default: '' }
  },
  { _id: true }
)

const StavkaPonudeSchema = new mongoose.Schema(
  {
    trazenaStavka: { type: mongoose.Schema.Types.ObjectId, required: true },
    proizvod: { type: mongoose.Schema.Types.ObjectId, ref: 'ProizvodModel', required: true },
    kolicina: { type: Number, required: true, min: 1 },
    iznos: { type: Number, required: true, min: 0 }
  },
  { _id: false }
)

const PonudaSchema = new mongoose.Schema(
  {
    stamparija: { type: mongoose.Schema.Types.ObjectId, ref: 'KorisnikModel', required: true },
    stavke: { type: [StavkaPonudeSchema], required: true },
    ukupanIznos: { type: Number, required: true, min: 0 },
    poslata: { type: Date, default: Date.now },
    validna: { type: Boolean, default: true }
  },
  { _id: true }
)

const JavnaNabavkaSchema = new mongoose.Schema(
  {
    identifikator: { type: String, required: true, unique: true },
    klijent: { type: mongoose.Schema.Types.ObjectId, ref: 'KorisnikModel', required: true },
    stavke: { type: [TrazenaStavkaSchema], required: true },
    otvorena: { type: Date, default: Date.now },
    zatvaraSe: { type: Date, required: true },
    status: { type: String, enum: ['otvorena', 'zavrsena', 'bez_ponude'], default: 'otvorena' },
    ponude: { type: [PonudaSchema], default: [] },
    pobednickaPonuda: { type: mongoose.Schema.Types.ObjectId },
    faktura: { type: mongoose.Schema.Types.ObjectId, ref: 'FakturaModel' }
  },
  { timestamps: true, collection: 'javne_nabavke' }
)

JavnaNabavkaSchema.index({ status: 1, zatvaraSe: 1 })
JavnaNabavkaSchema.index({ klijent: 1, createdAt: -1 })

export default mongoose.model('JavnaNabavkaModel', JavnaNabavkaSchema)
