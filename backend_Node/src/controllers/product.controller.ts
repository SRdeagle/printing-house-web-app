import { Request, Response } from 'express'
import fs from 'fs/promises'
import sharp from 'sharp'
import { AuthRequest } from '../middleware/auth.middleware'
import UserModel from '../models/korisnik'
import CategoryModel from '../models/kategorija'
import ProductModel from '../models/proizvod'

export class ProductController {
  private async hasDefinedCategories(products: Array<{ category: string; subcategory: string }>) {
    const categoryNames = [...new Set(products.map((product) => product.category))]
    const categories = await CategoryModel.find({ naziv: { $in: categoryNames } }).lean()

    return products.every((product) =>
      categories.some(
        (category) =>
          category.naziv === product.category &&
          category.potkategorije.some((subcategory) => subcategory.naziv === product.subcategory)
      )
    )
  }

  private async getActivePrinterIds() {
    const printers = await UserModel.find({ uloga: 'stampar', status: 'active', obrisan: false }).select('_id')
    return printers.map((printer) => printer._id)
  }

  private validateImportedProduct(product: any) {
    if (!product?.sifra?.trim() || !product?.naziv?.trim() || !product?.opis?.trim() || !product?.kategorija?.trim() || !product?.potkategorija?.trim() || !Number.isFinite(product?.jedinicnaCena) || product.jedinicnaCena < 0 || !Number.isInteger(product?.kolicinaNaLageru) || product.kolicinaNaLageru < 0 || !Array.isArray(product?.dostupneBoje) || product.dostupneBoje.length === 0 || !Array.isArray(product?.uslugeStampe) || product.uslugeStampe.length === 0) {
      return false
    }

    return product.uslugeStampe.every((service: any) =>
      service?.idUsluge?.trim() &&
      service?.tipStampe?.trim() &&
      Number.isFinite(service?.dodatnaCenaPoKomadu) && service.dodatnaCenaPoKomadu >= 0 &&
      Number.isFinite(service?.maxSirinaMm) && service.maxSirinaMm >= 1 &&
      Number.isFinite(service?.maxVisinaMm) && service.maxVisinaMm >= 1
    )
  }

  private normalizeImportedProduct(product: any) {
    return {
      sifra: product.sifra.trim(),
      naziv: product.naziv.trim(),
      opis: product.opis.trim(),
      kategorija: product.kategorija.trim(),
      potkategorija: product.potkategorija.trim(),
      jedinicnaCena: product.jedinicnaCena,
      kolicinaNaLageru: product.kolicinaNaLageru,
      dostupneBoje: product.dostupneBoje.map((color: string) => color.trim()).filter(Boolean),
      slikaUrl: '',
      dodatneSlike: [],
      uslugeStampe: product.uslugeStampe.map((service: any) => ({
        idUsluge: service.idUsluge.trim(),
        tipStampe: service.tipStampe.trim(),
        dodatnaCenaPoKomadu: service.dodatnaCenaPoKomadu,
        maxSirinaMm: service.maxSirinaMm,
        maxVisinaMm: service.maxVisinaMm
      }))
    }
  }

  async getProducts(req: Request, res: Response) {
    const category = req.query.category as string | undefined
    const subcategory = req.query.subcategory as string | undefined
    const search = req.query.search as string | undefined
    const sort = req.query.sort as string | undefined

    const filter: {
      aktivan: boolean
      kolicinaNaLageru: { $gt: number }
      kategorija?: string
      potkategorija?: string
      naziv?: { $regex: string; $options: string }
    } = { aktivan: true, kolicinaNaLageru: { $gt: 0 } }

    if (category) {
      filter.kategorija = category
    }

    if (subcategory) {
      filter.potkategorija = subcategory
    }

    if (search?.trim()) {
      const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      filter.naziv = { $regex: escapedSearch, $options: 'i' }
    }

    const sortOptions: Record<string, 1 | -1> = sort === 'priceAscending'
      ? { jedinicnaCena: 1, naziv: 1 }
      : sort === 'priceDescending'
        ? { jedinicnaCena: -1, naziv: 1 }
        : sort === 'nameDescending'
          ? { naziv: -1 }
        : { naziv: 1 }

    try {
      const activePrinterIds = await this.getActivePrinterIds()
      const products = await ProductModel.find({ ...filter, stamparija: { $in: activePrinterIds } })
        .select('-uslugeStampe')
        .sort(sortOptions)
      res.json(products)
    } catch (_error) {
      res.status(500).json({ message: 'Greška pri učitavanju proizvoda.' })
    }
  }

  async getPublicSummary(_req: Request, res: Response) {
    try {
      const [printerCount, topProducts] = await Promise.all([
        UserModel.countDocuments({ uloga: 'stampar', status: 'active', obrisan: false }),
        ProductModel.aggregate([
          { $match: { aktivan: true, kolicinaNaLageru: { $gt: 0 } } },
          {
            $lookup: {
              from: 'korisnici',
              localField: 'stamparija',
              foreignField: '_id',
              as: 'printer'
            }
          },
          { $unwind: '$printer' },
          { $match: { 'printer.uloga': 'stampar', 'printer.status': 'active', 'printer.obrisan': false } },
          {
            $lookup: {
              from: 'ocene',
              let: { productId: '$_id' },
              pipeline: [
                { $match: { $expr: { $and: [{ $eq: ['$proizvod', '$$productId'] }, { $eq: ['$glas', 'like'] }] } } },
                { $count: 'count' }
              ],
              as: 'ratings'
            }
          },
          { $addFields: { likeCount: { $ifNull: [{ $arrayElemAt: ['$ratings.count', 0] }, 0] } } },
          { $sort: { likeCount: -1, naziv: 1 } },
          { $limit: 5 },
          { $project: { naziv: 1, kategorija: 1, potkategorija: 1, slikaUrl: 1, likeCount: 1 } }
        ])
      ])

      res.json({ printerCount, topProducts })
    } catch (_error) {
      res.status(500).json({ message: 'Učitavanje javnih podataka nije uspelo.' })
    }
  }

  async getProduct(req: Request, res: Response) {
    try {
      const activePrinterIds = await this.getActivePrinterIds()
      const product = await ProductModel.findOne({ _id: req.params.id, aktivan: true, kolicinaNaLageru: { $gt: 0 }, stamparija: { $in: activePrinterIds } })
        .populate('stamparija', 'institucija.naziv institucija.adresa institucija.grad')

      if (!product) {
        res.status(404).json({ message: 'Proizvod nije pronađen.' })
        return
      }

      res.json(product)
    } catch (_error) {
      res.status(400).json({ message: 'Neispravan identifikator proizvoda.' })
    }
  }

  getPrinterProducts(req: AuthRequest, res: Response) {
    ProductModel.find({ stamparija: req.user?.id })
      .sort({ createdAt: -1 })
      .then((products) => res.json(products))
      .catch(() => res.status(500).json({ message: 'Greška pri učitavanju proizvoda štamparije.' }))
  }

  async createProduct(req: AuthRequest, res: Response) {
    let productData: any = req.body

    if (typeof req.body.product === 'string') {
      try {
        productData = JSON.parse(req.body.product)
      } catch (_error) {
        res.status(400).json({ message: 'Podaci proizvoda nisu ispravni.' })
        return
      }
    }

    const { code, name, description, category, subcategory, price, stock, colors, printServices } = productData
    const uploadedFiles = req.files as { [fieldName: string]: Express.Multer.File[] } | undefined
    const mainImage = uploadedFiles?.mainImage?.[0]
    const additionalImages = uploadedFiles?.additionalImages ?? []
    const allImages = [...(mainImage ? [mainImage] : []), ...additionalImages]
    const removeFiles = async () => Promise.all(allImages.map((file) => fs.unlink(file.path).catch(() => undefined)))

    if (!code?.trim() || !name?.trim() || !description?.trim() || !category?.trim() || !subcategory?.trim() || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0 || !Array.isArray(colors) || colors.map((color: string) => color?.trim()).filter(Boolean).length === 0 || !Array.isArray(printServices) || printServices.length === 0 || printServices.some((service) => !service?.type?.trim() || !Number.isFinite(service.price) || service.price < 0 || !Number.isFinite(service.maxWidth) || service.maxWidth < 1 || !Number.isFinite(service.maxHeight) || service.maxHeight < 1) || !mainImage) {
      await removeFiles()
      res.status(400).json({ message: 'Podaci proizvoda nisu ispravni.' })
      return
    }

    try {
      if (!(await this.hasDefinedCategories([{ category: category.trim(), subcategory: subcategory.trim() }]))) {
        await removeFiles()
        res.status(400).json({ message: 'Izabrana kategorija ili potkategorija ne postoji.' })
        return
      }

      for (const image of allImages) {
        const metadata = await sharp(image.path).metadata()
        if (!metadata.width || !metadata.height) {
          await removeFiles()
          res.status(400).json({ message: 'Jedan od fajlova nije ispravna slika.' })
          return
        }
      }

      const product = await ProductModel.create({
        stamparija: req.user?.id,
        sifra: code.trim(),
        naziv: name.trim(),
        opis: description.trim(),
        kategorija: category.trim(),
        potkategorija: subcategory.trim(),
        jedinicnaCena: price,
        kolicinaNaLageru: stock,
        dostupneBoje: colors.map((color: string) => color.trim()).filter(Boolean),
        slikaUrl: `/uploads/products/${mainImage.filename}`,
        dodatneSlike: additionalImages.map((image) => `/uploads/products/${image.filename}`),
        uslugeStampe: printServices.map((service, index) => ({
          idUsluge: `service-${Date.now()}-${index + 1}`,
          tipStampe: service.type.trim(),
          dodatnaCenaPoKomadu: service.price,
          maxSirinaMm: service.maxWidth,
          maxVisinaMm: service.maxHeight
        })),
        aktivan: true
      })

      res.json(product)
    } catch (_error) {
      await removeFiles()
      res.status(400).json({ message: 'Proizvod sa tom šifrom već postoji.' })
    }
  }

  async deactivateProduct(req: AuthRequest, res: Response) {
    try {
      const product = await ProductModel.findOneAndUpdate(
        { _id: req.params.id as string, stamparija: req.user?.id },
        { $set: { aktivan: false } },
        { new: true }
      )

      if (!product) {
        res.status(404).json({ message: 'Proizvod nije pronađen.' })
        return
      }

      res.json(product)
    } catch (_error) {
      res.status(400).json({ message: 'Deaktiviranje proizvoda nije uspelo.' })
    }
  }

  async updateStock(req: AuthRequest, res: Response) {
    const { productId, stock } = req.body

    if (!productId || !Number.isInteger(stock) || stock < 0) {
      res.status(400).json({ message: 'Količina na lageru mora biti ceo nenegativan broj.' })
      return
    }

    try {
      const product = await ProductModel.findOneAndUpdate(
        { _id: productId, stamparija: req.user?.id, aktivan: true },
        { $set: { kolicinaNaLageru: stock } },
        { new: true }
      )

      if (!product) {
        res.status(404).json({ message: 'Aktivan proizvod nije pronađen.' })
        return
      }

      res.json(product)
    } catch (_error) {
      res.status(400).json({ message: 'Izmena lagera nije uspela.' })
    }
  }

  async uploadProductImages(req: AuthRequest, res: Response) {
    const uploadedFiles = req.files as { [fieldName: string]: Express.Multer.File[] } | undefined
    const mainImage = uploadedFiles?.mainImage?.[0]
    const additionalImages = uploadedFiles?.additionalImages ?? []
    const allImages = [...(mainImage ? [mainImage] : []), ...additionalImages]

    if (allImages.length === 0) {
      res.status(400).json({ message: 'Izaberite najmanje jednu sliku proizvoda.' })
      return
    }

    const removeFiles = async () => {
      await Promise.all(allImages.map((file) => fs.unlink(file.path).catch(() => undefined)))
    }

    try {
      const product = await ProductModel.findOne({ _id: req.params.id, stamparija: req.user?.id, aktivan: true })

      if (!product) {
        await removeFiles()
        res.status(404).json({ message: 'Aktivan proizvod nije pronađen.' })
        return
      }

      if (product.dodatneSlike.length + additionalImages.length > 3) {
        await removeFiles()
        res.status(400).json({ message: 'Proizvod može imati najviše tri dodatne slike.' })
        return
      }

      for (const image of allImages) {
        const metadata = await sharp(image.path).metadata()
        if (!metadata.width || !metadata.height) {
          await removeFiles()
          res.status(400).json({ message: 'Jedan od fajlova nije ispravna slika.' })
          return
        }
      }

      if (mainImage) {
        product.slikaUrl = `/uploads/products/${mainImage.filename}`
      }

      product.dodatneSlike.push(...additionalImages.map((image) => `/uploads/products/${image.filename}`))
      await product.save()
      res.json(product)
    } catch (_error) {
      await removeFiles()
      res.status(400).json({ message: 'Otpremanje slika proizvoda nije uspelo.' })
    }
  }

  async previewWarehouseImport(req: AuthRequest, res: Response) {
    if (!req.file) {
      res.status(400).json({ message: 'Izaberite JSON fajl za uvoz.' })
      return
    }

    try {
      const importData = JSON.parse(req.file.buffer.toString('utf-8'))
      const products = importData?.proizvodi

      if (!Array.isArray(products) || products.length === 0) {
        res.status(400).json({ message: 'JSON fajl nema listu proizvoda.' })
        return
      }

      const invalidIndex = products.findIndex((product) => !this.validateImportedProduct(product))
      if (invalidIndex !== -1) {
        res.status(400).json({ message: `Proizvod na poziciji ${invalidIndex + 1} nema ispravne podatke.` })
        return
      }

      const normalizedProducts = products.map((product) => this.normalizeImportedProduct(product))
      const codes = normalizedProducts.map((product) => product.sifra)
      if (new Set(codes).size !== codes.length) {
        res.status(400).json({ message: 'JSON fajl sadrži ponovljene šifre proizvoda.' })
        return
      }

      if (!(await this.hasDefinedCategories(normalizedProducts.map((product) => ({ category: product.kategorija, subcategory: product.potkategorija }))))) {
        res.status(400).json({ message: 'JSON fajl sadrži kategoriju ili potkategoriju koja ne postoji.' })
        return
      }

      res.json({ printerName: importData.nazivStamparije ?? '', products: normalizedProducts })
    } catch (_error) {
      res.status(400).json({ message: 'JSON fajl nije ispravan.' })
    }
  }

  async confirmWarehouseImport(req: AuthRequest, res: Response) {
    const products = req.body.products

    if (!Array.isArray(products) || products.length === 0 || products.some((product) => !this.validateImportedProduct(product))) {
      res.status(400).json({ message: 'Podaci za uvoz nisu ispravni.' })
      return
    }

    try {
      const normalizedProducts = products.map((product) => this.normalizeImportedProduct(product))
      const codes = normalizedProducts.map((product) => product.sifra)

      if (new Set(codes).size !== codes.length) {
        res.status(400).json({ message: 'Uvoz sadrži ponovljene šifre proizvoda.' })
        return
      }

      if (!(await this.hasDefinedCategories(normalizedProducts.map((product) => ({ category: product.kategorija, subcategory: product.potkategorija }))))) {
        res.status(400).json({ message: 'Uvoz sadrži kategoriju ili potkategoriju koja ne postoji.' })
        return
      }

      const existingProducts = await ProductModel.find({ stamparija: req.user?.id, sifra: { $in: codes } }).select('sifra')
      if (existingProducts.length > 0) {
        res.status(400).json({ message: `Šifra proizvoda već postoji: ${existingProducts[0].sifra}.` })
        return
      }

      const createdProducts = await ProductModel.insertMany(normalizedProducts.map((product) => ({ ...product, stamparija: req.user?.id, aktivan: true })))
      res.json({ message: `Uvezeno proizvoda: ${createdProducts.length}.`, products: createdProducts })
    } catch (_error) {
      res.status(400).json({ message: 'Uvoz lagera nije uspeo.' })
    }
  }
}
