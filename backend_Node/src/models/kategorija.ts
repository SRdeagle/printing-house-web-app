import mongoose from 'mongoose'

const PotkategorijaSchema = new mongoose.Schema(
  { naziv: { type: String, required: true, trim: true } },
  { _id: false }
)

const KategorijaSchema = new mongoose.Schema(
  {
    naziv: { type: String, required: true, unique: true, trim: true },
    potkategorije: { type: [PotkategorijaSchema], default: [] }
  },
  { timestamps: true, collection: 'kategorije' }
)

export default mongoose.model('KategorijaModel', KategorijaSchema)
