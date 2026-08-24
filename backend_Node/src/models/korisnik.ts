import mongoose from 'mongoose'

export const ULOGE = ['klijent_fizicko', 'klijent_pravno', 'stampar', 'admin'] as const
export const STATUSI_KORISNIKA = ['pending', 'active', 'rejected', 'deleted'] as const

const InstitucijaSchema = new mongoose.Schema(
  {
    naziv: { type: String, trim: true },
    adresa: { type: String, trim: true },
    grad: { type: String, trim: true },
    maticniBroj: { type: String, trim: true },
    pib: { type: String, trim: true }
  },
  { _id: false }
)

const KorisnikSchema = new mongoose.Schema(
  {
    korisnickoIme: { type: String, required: true, unique: true, trim: true },
    lozinkaHash: { type: String, required: true },
    ime: { type: String, required: true, trim: true },
    prezime: { type: String, required: true, trim: true },
    telefon: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    uloga: { type: String, required: true, enum: ULOGE },
    status: { type: String, required: true, enum: STATUSI_KORISNIKA, default: 'pending' },
    institucija: { type: InstitucijaSchema },
    profilnaSlika: { type: String, default: '/uploads/profiles/default_profile_image.jpg' },
    resetTokenHash: { type: String },
    resetIstice: { type: Date },
    obrisan: { type: Boolean, default: false }
  },
  { timestamps: true, collection: 'korisnici' }
)

KorisnikSchema.index({ 'institucija.maticniBroj': 1 }, { unique: true, sparse: true })
KorisnikSchema.index({ 'institucija.pib': 1 }, { unique: true, sparse: true })

export default mongoose.model('KorisnikModel', KorisnikSchema)
