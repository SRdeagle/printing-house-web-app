import mongoose from 'mongoose'

export const STATUSI_FAKTURE = ['naruceno', 'placeno', 'u_stampi', 'isporuceno', 'primljeno', 'otkazano'] as const

const StavkaFaktureSchema = new mongoose.Schema(
  {
    stavkaKorpeId: { type: mongoose.Schema.Types.ObjectId },
    proizvod: { type: mongoose.Schema.Types.ObjectId, ref: 'ProizvodModel', required: true },
    nazivProizvoda: { type: String, required: true },
    boja: { type: String, required: true },
    uslugaStampe: {
      idUsluge: { type: String, required: true },
      tipStampe: { type: String, required: true },
      dodatnaCenaPoKomadu: { type: Number, required: true, min: 0 }
    },
    kolicina: { type: Number, required: true, min: 1 },
    jedinicnaCena: { type: Number, required: true, min: 0 },
    ukupanIznos: { type: Number, required: true, min: 0 },
    tekstZaStampu: { type: String, default: '' },
    slikaZaStampu: { type: String, default: '' }
  },
  { _id: true }
)

const IstorijaStatusaSchema = new mongoose.Schema(
  {
    status: { type: String, required: true, enum: STATUSI_FAKTURE },
    promenio: { type: mongoose.Schema.Types.ObjectId, ref: 'KorisnikModel', required: true },
    vreme: { type: Date, default: Date.now }
  },
  { _id: false }
)

const FakturaSchema = new mongoose.Schema(
  {
    brojFakture: { type: String, required: true, unique: true },
    klijent: { type: mongoose.Schema.Types.ObjectId, ref: 'KorisnikModel', required: true },
    stamparija: { type: mongoose.Schema.Types.ObjectId, ref: 'KorisnikModel', required: true },
    stavke: { type: [StavkaFaktureSchema], required: true },
    ukupanIznos: { type: Number, required: true, min: 0 },
    status: { type: String, required: true, enum: STATUSI_FAKTURE, default: 'naruceno' },
    istorijaStatusa: { type: [IstorijaStatusaSchema], default: [] },
    javnaNabavka: { type: mongoose.Schema.Types.ObjectId, ref: 'JavnaNabavkaModel' }
  },
  { timestamps: true, collection: 'fakture' }
)

FakturaSchema.index({ klijent: 1, createdAt: -1 })
FakturaSchema.index({ stamparija: 1, status: 1, createdAt: -1 })

export default mongoose.model('FakturaModel', FakturaSchema)
