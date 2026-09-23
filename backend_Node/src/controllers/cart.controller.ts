import { Response } from 'express'
import fs from 'fs/promises'
import sharp from 'sharp'
import { AuthRequest } from '../middleware/auth.middleware'
import CartModel from '../models/korpa'
import ProductModel from '../models/proizvod'

export class CartController {
  async getCart(req: AuthRequest, res: Response) {
    try {
      const cart = await CartModel.findOne({ klijent: req.user?.id }).populate('stavke.stamparija', 'institucija.naziv')
      res.json(cart ?? { klijent: req.user?.id, stavke: [] })
    } catch (_error) {
      res.status(500).json({ message: 'Greška pri učitavanju korpe.' })
    }
  }

  async addItem(req: AuthRequest, res: Response) {
    const { productId, quantity, color, printServiceId, textForPrint = '', designImagePath = '' } = req.body

    if (!Number.isInteger(quantity) || quantity < 1 || !productId || !color || !printServiceId || typeof designImagePath !== 'string' || (designImagePath && !designImagePath.startsWith('/uploads/designs/'))) {
      res.status(400).json({ message: 'Podaci za stavku korpe nisu ispravni.' })
      return
    }

    try {
      const product = await ProductModel.findOne({ _id: productId, aktivan: true }).populate('stamparija', 'uloga status obrisan')

      const printer = product?.stamparija as any
      if (!product || !printer || printer.uloga !== 'stampar' || printer.status !== 'active' || printer.obrisan) {
        res.status(404).json({ message: 'Proizvod nije pronađen.' })
        return
      }

      const availableColors = product.dostupneBoje.length > 0 ? product.dostupneBoje : ['Bela']
      if (!availableColors.includes(color)) {
        res.status(400).json({ message: 'Izabrana boja nije dostupna.' })
        return
      }

      const printService = product.uslugeStampe.find((service) => service.idUsluge === printServiceId)

      if (!printService) {
        res.status(400).json({ message: 'Izabrana usluga štampe nije dostupna.' })
        return
      }

      let cart = await CartModel.findOne({ klijent: req.user?.id })

      if (!cart) {
        cart = new CartModel({ klijent: req.user?.id, stavke: [] })
      }

      const existingItem = cart.stavke.find(
        (item) =>
          item.proizvod.toString() === product._id.toString() &&
          item.boja === color &&
          item.uslugaStampe?.idUsluge === printServiceId &&
          item.tekstZaStampu === textForPrint &&
          item.slikaZaStampu === designImagePath
      )
      const quantityInCart = cart.stavke
        .filter((item) => item.proizvod.toString() === product._id.toString())
        .reduce((total, item) => total + item.kolicina, 0)

      if (quantityInCart + quantity > product.kolicinaNaLageru) {
        res.status(400).json({ message: 'Nema dovoljno proizvoda trenutno na stanju.' })
        return
      }

      if (existingItem) {
        existingItem.kolicina += quantity
      } else {
        cart.stavke.push({
          proizvod: product._id,
          stamparija: product.stamparija,
          nazivProizvoda: product.naziv,
          boja: color,
          uslugaStampe: {
            idUsluge: printService.idUsluge,
            tipStampe: printService.tipStampe,
            dodatnaCenaPoKomadu: printService.dodatnaCenaPoKomadu
          },
          kolicina: quantity,
          jedinicnaCena: product.jedinicnaCena,
          tekstZaStampu: textForPrint,
          slikaZaStampu: designImagePath
        })
      }

      await cart.save()
      await cart.populate('stavke.stamparija', 'institucija.naziv')
      res.json(cart)
    } catch (_error) {
      res.status(400).json({ message: 'Dodavanje proizvoda u korpu nije uspelo.' })
    }
  }

  async updateItemQuantity(req: AuthRequest, res: Response) {
    const { itemId, quantity } = req.body

    if (!itemId || !Number.isInteger(quantity) || quantity < 1) {
      res.status(400).json({ message: 'Količina stavke nije ispravna.' })
      return
    }

    try {
      const cart = await CartModel.findOne({ klijent: req.user?.id })
      const item = cart?.stavke.id(itemId)

      if (!cart || !item) {
        res.status(404).json({ message: 'Stavka korpe nije pronađena.' })
        return
      }

      const product = await ProductModel.findOne({ _id: item.proizvod, aktivan: true }).populate('stamparija', 'uloga status obrisan')
      const printer = product?.stamparija as any
      const quantityForOtherVariants = cart.stavke
        .filter((cartItem) => cartItem._id.toString() !== item._id.toString() && cartItem.proizvod.toString() === item.proizvod.toString())
        .reduce((total, cartItem) => total + cartItem.kolicina, 0)

      if (!product || !printer || printer.uloga !== 'stampar' || printer.status !== 'active' || printer.obrisan || quantityForOtherVariants + quantity > product.kolicinaNaLageru) {
        res.status(400).json({ message: 'Nema dovoljno proizvoda trenutno na stanju.' })
        return
      }

      item.kolicina = quantity
      await cart.save()
      await cart.populate('stavke.stamparija', 'institucija.naziv')
      res.json(cart)
    } catch (_error) {
      res.status(400).json({ message: 'Izmena količine nije uspela.' })
    }
  }

  async removeItem(req: AuthRequest, res: Response) {
    try {
      const cart = await CartModel.findOne({ klijent: req.user?.id })
      const itemId = req.params.itemId as string
      const item = cart?.stavke.id(itemId)

      if (!cart || !item) {
        res.status(404).json({ message: 'Stavka korpe nije pronađena.' })
        return
      }

      cart.stavke.pull(item._id)
      await cart.save()
      res.json(cart)
    } catch (_error) {
      res.status(400).json({ message: 'Brisanje stavke nije uspelo.' })
    }
  }

  async uploadPrintDesign(req: AuthRequest, res: Response) {
    if (!req.file) {
      res.status(400).json({ message: 'Izaberite fajl za štampu.' })
      return
    }

    try {
      const metadata = await sharp(req.file.path).metadata()

      if (!metadata.width || !metadata.height) {
        await fs.unlink(req.file.path)
        res.status(400).json({ message: 'Fajl za štampu nije ispravna slika.' })
        return
      }

      res.json({ imagePath: `/uploads/designs/${req.file.filename}` })
    } catch (_error) {
      await fs.unlink(req.file.path).catch(() => undefined)
      res.status(400).json({ message: 'Otpremanje fajla za štampu nije uspelo.' })
    }
  }
}
