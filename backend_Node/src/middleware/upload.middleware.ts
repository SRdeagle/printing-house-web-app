import fs from 'fs'
import path from 'path'
import multer from 'multer'

const profilesDirectory = path.join(process.cwd(), 'uploads', 'profiles')
const productsDirectory = path.join(process.cwd(), 'uploads', 'products')
const designsDirectory = path.join(process.cwd(), 'uploads', 'designs')
fs.mkdirSync(profilesDirectory, { recursive: true })
fs.mkdirSync(productsDirectory, { recursive: true })
fs.mkdirSync(designsDirectory, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, profilesDirectory),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase()
    callback(null, `profile-${Date.now()}-${Math.round(Math.random() * 1_000_000)}${extension}`)
  }
})

const imageFilter: multer.Options['fileFilter'] = (_req, file, callback) => {
  if (['image/jpeg', 'image/png', 'image/gif'].includes(file.mimetype)) {
    callback(null, true)
    return
  }

  callback(new Error('Dozvoljene su samo JPG, PNG i GIF slike.'))
}

export const profileImageUpload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 2 * 1024 * 1024 }
})

const productStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, productsDirectory),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase()
    callback(null, `product-${Date.now()}-${Math.round(Math.random() * 1_000_000)}${extension}`)
  }
})

export const productImagesUpload = multer({
  storage: productStorage,
  fileFilter: imageFilter,
  limits: { fileSize: 4 * 1024 * 1024, files: 4 }
})

const designStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, designsDirectory),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase()
    callback(null, `design-${Date.now()}-${Math.round(Math.random() * 1_000_000)}${extension}`)
  }
})

export const printDesignUpload = multer({
  storage: designStorage,
  fileFilter: imageFilter,
  limits: { fileSize: 4 * 1024 * 1024 }
})

export const warehouseImportUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (_req, file, callback) => {
    if (file.mimetype === 'application/json' || file.originalname.toLowerCase().endsWith('.json')) {
      callback(null, true)
      return
    }

    callback(new Error('Dozvoljen je samo JSON fajl.'))
  },
  limits: { fileSize: 1024 * 1024, files: 1 }
})
