import mongoose from 'mongoose'

const StavkaKorpeSchema = new mongoose.Schema(
  {
    proizvod: { type: mongoose.Schema.Types.ObjectId, ref: 'ProizvodModel', required: true },
    stamparija: { type: mongoose.Schema.Types.ObjectId, ref: 'KorisnikModel', required: true },
    nazivProizvoda: { type: String, required: true },
    boja: { type: String, default: 'Bela' },
    uslugaStampe: {
      idUsluge: { type: String, required: true },
      tipStampe: { type: String, required: true },
      dodatnaCenaPoKomadu: { type: Number, required: true, min: 0 }
    },
    kolicina: { type: Number, required: true, min: 1, validate: Number.isInteger },
    jedinicnaCena: { type: Number, required: true, min: 0 },
    tekstZaStampu: { type: String, default: '' },
    slikaZaStampu: { type: String, default: '' }
  },
  { _id: true }
)

const KorpaSchema = new mongoose.Schema(
  {
    klijent: { type: mongoose.Schema.Types.ObjectId, ref: 'KorisnikModel', required: true, unique: true },
    stavke: { type: [StavkaKorpeSchema], default: [] }
  },
  { timestamps: true, collection: 'korpe' }
)

export default mongoose.model('KorpaModel', KorpaSchema)
