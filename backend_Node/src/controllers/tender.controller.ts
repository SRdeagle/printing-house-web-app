import { Response } from 'express'
import path from 'path'
import PDFDocument from 'pdfkit'
import { AuthRequest } from '../middleware/auth.middleware'
import CartModel from '../models/korpa'
import TenderModel from '../models/javna-nabavka'
import ProductModel from '../models/proizvod'
import InvoiceModel from '../models/faktura'
import KorisnikModel from '../models/korisnik'
import { sendEmail } from '../services/mail.service'
import { InvoiceController } from './invoice.controller'

const normalizeText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')

const matchesText = (firstValue: string, secondValue: string) => {
  const first = normalizeText(firstValue)
  const second = normalizeText(secondValue)
  return first === second || first.includes(second) || second.includes(first)
}

export class TenderController {
  private async notifyPrintersAboutTender(tender: any) {
    try {
      const printers = await KorisnikModel.find({ uloga: 'stampar', status: 'active', obrisan: false }).select('email')
      const requestedItem = tender.stavke[0]
      const deadline = tender.zatvaraSe.toLocaleString('sr-RS')

      await Promise.all(
        printers.map((printer) =>
          sendEmail({
            to: printer.email,
            subject: `Printing House - otvorena javna nabavka ${tender.identifikator}`,
            text: `Otvorena je javna nabavka za: ${requestedItem.naziv}.\nKoličina: ${requestedItem.kolicina}.\nTip štampe: ${requestedItem.tipStampe}.\nRok za ponudu: ${deadline}.\nPrijavite se u sistem da pošaljete ponudu.`
          })
        )
      )
    } catch (error) {
      console.log('Slanje obaveštenja štamparijama nije uspelo:', error)
    }
  }

  private async finalizeExpiredTender(tender: any) {
    if (tender.status !== 'otvorena' || tender.zatvaraSe > new Date()) {
      return tender
    }

    const requestedItem = tender.stavke[0]
    const validOffers: Array<{ offer: any; product: any; printService: any }> = []

    for (const offer of tender.ponude) {
      const offerItem = offer.stavke[0]
      const product = offerItem ? await ProductModel.findOne({ _id: offerItem.proizvod, aktivan: true }) : null
      const printService = product?.uslugeStampe.find((service) => matchesText(service.tipStampe, requestedItem.tipStampe))

      if (!offerItem || !product || !printService || product.kolicinaNaLageru < offerItem.kolicina) {
        offer.validna = false
        continue
      }

      validOffers.push({ offer, product, printService })
    }

    if (validOffers.length === 0) {
      tender.status = 'bez_ponude'
      await tender.save()
      return tender
    }

    validOffers.sort((first, second) => first.offer.ukupanIznos - second.offer.ukupanIznos)
    const winner = validOffers[0]
    const invoice = await InvoiceModel.create({
      brojFakture: `JN-${Date.now()}`,
      klijent: tender.klijent,
      stamparija: winner.offer.stamparija,
      stavke: [{
        proizvod: winner.product._id,
        nazivProizvoda: winner.product.naziv,
        boja: requestedItem.boja,
        uslugaStampe: {
          idUsluge: winner.printService.idUsluge,
          tipStampe: winner.printService.tipStampe,
          dodatnaCenaPoKomadu: winner.printService.dodatnaCenaPoKomadu
        },
        kolicina: winner.offer.stavke[0].kolicina,
        jedinicnaCena: winner.product.jedinicnaCena,
        ukupanIznos: winner.offer.ukupanIznos,
        tekstZaStampu: requestedItem.tekstZaStampu,
        slikaZaStampu: requestedItem.slikaZaStampu
      }],
      ukupanIznos: winner.offer.ukupanIznos,
      status: 'u_stampi',
      istorijaStatusa: [{ status: 'u_stampi', promenio: tender.klijent }],
      javnaNabavka: tender._id
    })

    await ProductModel.updateOne({ _id: winner.product._id }, { $inc: { kolicinaNaLageru: -winner.offer.stavke[0].kolicina } })
    tender.status = 'zavrsena'
    tender.pobednickaPonuda = winner.offer._id
    tender.faktura = invoice._id
    await tender.save()

    try {
      const [client, winningPrinter] = await Promise.all([
        KorisnikModel.findById(tender.klijent).select('email'),
        KorisnikModel.findById(winner.offer.stamparija).select('email')
      ])

      if (client) {
        const pdf = await new InvoiceController().createInvoicePdfBuffer(invoice)
        await sendEmail({
          to: client.email,
          subject: `Printing House - faktura ${invoice.brojFakture}`,
          text: `Javna nabavka ${tender.identifikator} je završena. U prilogu se nalazi formirana faktura.`,
          attachments: [{ filename: `faktura-${invoice.brojFakture}.pdf`, content: pdf, contentType: 'application/pdf' }]
        })
      }

      if (winningPrinter) {
        await sendEmail({
          to: winningPrinter.email,
          subject: `Printing House - osvojena javna nabavka ${tender.identifikator}`,
          text: `Vaša ponuda je izabrana za javnu nabavku ${tender.identifikator}. Faktura ${invoice.brojFakture} je dostupna u panelu štamparije.`
        })
      }
    } catch (error) {
      console.log('Slanje obaveštenja o završenoj javnoj nabavci nije uspelo:', error)
    }

    return tender
  }

  async createTender(req: AuthRequest, res: Response) {
    const { item } = req.body

    if (!item?.name?.trim() || !item?.category?.trim() || !item?.subcategory?.trim() || !item?.printType?.trim() || !Number.isInteger(item?.quantity) || item.quantity < 1) {
      res.status(400).json({ message: 'Podaci javne nabavke nisu ispravni.' })
      return
    }

    try {
      const tender = await TenderModel.create({
        identifikator: `JN-${Date.now()}`,
        klijent: req.user?.id,
        stavke: [
          {
            naziv: item.name.trim(),
            kategorija: item.category.trim(),
            potkategorija: item.subcategory.trim(),
            boja: item.color?.trim() || 'Bela',
            tipStampe: item.printType.trim(),
            kolicina: item.quantity,
            tekstZaStampu: item.textForPrint?.trim() || ''
          }
        ],
        zatvaraSe: new Date(Date.now() + 10 * 60 * 1000),
        status: 'otvorena'
      })

      await this.notifyPrintersAboutTender(tender)
      res.json(tender)
    } catch (_error) {
      res.status(400).json({ message: 'Kreiranje javne nabavke nije uspelo.' })
    }
  }

  async createTendersFromCart(req: AuthRequest, res: Response) {
    try {
      const cart = await CartModel.findOne({ klijent: req.user?.id })

      if (!cart || cart.stavke.length === 0) {
        res.status(400).json({ message: 'Korpa je prazna.' })
        return
      }

      const tenders: any[] = []
      for (const item of cart.stavke) {
        const product = await ProductModel.findOne({ _id: item.proizvod, aktivan: true })
        if (!product || !item.uslugaStampe || item.kolicina > product.kolicinaNaLageru) {
          res.status(400).json({ message: `Proizvod ${item.nazivProizvoda} više nije dostupan u traženoj količini.` })
          return
        }

        const tenderIndex: number = tenders.length + 1
        const tender: any = await TenderModel.create({
          identifikator: `JN-${Date.now()}-${tenderIndex}`,
          klijent: req.user?.id,
          stavke: [{
            naziv: item.nazivProizvoda,
            kategorija: product.kategorija,
            potkategorija: product.potkategorija,
            boja: item.boja,
            tipStampe: item.uslugaStampe.tipStampe,
            kolicina: item.kolicina,
            tekstZaStampu: item.tekstZaStampu,
            slikaZaStampu: item.slikaZaStampu
          }],
          zatvaraSe: new Date(Date.now() + 10 * 60 * 1000),
          status: 'otvorena'
        })
        tenders.push(tender)
      }

      cart.stavke.splice(0, cart.stavke.length)
      await cart.save()
      await Promise.all(tenders.map((tender) => this.notifyPrintersAboutTender(tender)))
      res.json({ message: `Kreirano javnih nabavki: ${tenders.length}.`, tenders })
    } catch (_error) {
      res.status(400).json({ message: 'Kreiranje javnih nabavki iz korpe nije uspelo.' })
    }
  }

  async getClientTenders(req: AuthRequest, res: Response) {
    try {
      const tenders = await TenderModel.find({ klijent: req.user?.id, status: 'otvorena', zatvaraSe: { $lte: new Date() } })
      for (const tender of tenders) {
        await this.finalizeExpiredTender(tender)
      }

      const updatedTenders = await TenderModel.find({ klijent: req.user?.id }).sort({ createdAt: -1 })
      res.json(updatedTenders)
    } catch (_error) {
      res.status(500).json({ message: 'Učitavanje javnih nabavki nije uspelo.' })
    }
  }

  getOpenTenders(_req: AuthRequest, res: Response) {
    TenderModel.find({ status: 'otvorena', zatvaraSe: { $gt: new Date() } })
      .populate('klijent', 'institucija.naziv')
      .sort({ zatvaraSe: 1 })
      .then((tenders) => res.json(tenders))
      .catch(() => res.status(500).json({ message: 'Učitavanje otvorenih nabavki nije uspelo.' }))
  }

  async submitOffer(req: AuthRequest, res: Response) {
    const { tenderId, productId, amount } = req.body

    if (!tenderId || !productId || !Number.isFinite(amount) || amount < 0) {
      res.status(400).json({ message: 'Podaci ponude nisu ispravni.' })
      return
    }

    try {
      const tender = await TenderModel.findOne({ _id: tenderId, status: 'otvorena', zatvaraSe: { $gt: new Date() } })

      if (!tender || tender.ponude.some((offer) => offer.stamparija.toString() === req.user?.id)) {
        res.status(400).json({ message: 'Ponuda nije dozvoljena za ovu javnu nabavku.' })
        return
      }

      const requestedItem = tender.stavke[0]
      const product = await ProductModel.findOne({ _id: productId, stamparija: req.user?.id, aktivan: true })
      const matchingService = product?.uslugeStampe.find((service) => matchesText(service.tipStampe, requestedItem.tipStampe))

      if (!product || !matchesText(product.kategorija, requestedItem.kategorija) || !matchesText(product.potkategorija, requestedItem.potkategorija) || product.kolicinaNaLageru < requestedItem.kolicina || !matchingService) {
        res.status(400).json({ message: 'Izabrani proizvod ne odgovara uslovima javne nabavke.' })
        return
      }

      tender.ponude.push({
        stamparija: req.user?.id,
        stavke: [{ trazenaStavka: requestedItem._id, proizvod: product._id, kolicina: requestedItem.kolicina, iznos: amount }],
        ukupanIznos: amount
      })
      await tender.save()
      res.json(tender)
    } catch (_error) {
      res.status(400).json({ message: 'Slanje ponude nije uspelo.' })
    }
  }

  async selectOffer(req: AuthRequest, res: Response) {
    const { tenderId, offerId } = req.body

    if (!tenderId || !offerId) {
      res.status(400).json({ message: 'Ponuda nije ispravna.' })
      return
    }

    try {
      const tender = await TenderModel.findOne({ _id: tenderId, klijent: req.user?.id, status: 'otvorena' })

      if (!tender || tender.zatvaraSe > new Date()) {
        res.status(400).json({ message: 'Ponuda još ne može biti izabrana.' })
        return
      }

      const offer = tender.ponude.id(offerId)
      const requestedItem = tender.stavke[0]
      const offerItem = offer?.stavke[0]
      const product = offerItem ? await ProductModel.findOne({ _id: offerItem.proizvod, aktivan: true }) : null
      const printService = product?.uslugeStampe.find((service) => matchesText(service.tipStampe, requestedItem.tipStampe))

      if (!offer || !offerItem || !product || !printService || product.kolicinaNaLageru < offerItem.kolicina) {
        res.status(400).json({ message: 'Izabrana ponuda više nije dostupna.' })
        return
      }

      const invoice = await InvoiceModel.create({
        brojFakture: `JN-${Date.now()}`,
        klijent: req.user?.id,
        stamparija: offer.stamparija,
        stavke: [{
          proizvod: product._id,
          nazivProizvoda: product.naziv,
          boja: requestedItem.boja,
          uslugaStampe: {
            idUsluge: printService.idUsluge,
            tipStampe: printService.tipStampe,
            dodatnaCenaPoKomadu: printService.dodatnaCenaPoKomadu
          },
          kolicina: offerItem.kolicina,
          jedinicnaCena: product.jedinicnaCena,
          ukupanIznos: offerItem.iznos,
          tekstZaStampu: requestedItem.tekstZaStampu,
          slikaZaStampu: requestedItem.slikaZaStampu
        }],
        ukupanIznos: offer.ukupanIznos,
        status: 'naruceno',
        istorijaStatusa: [{ status: 'naruceno', promenio: req.user?.id }],
        javnaNabavka: tender._id
      })

      await ProductModel.updateOne({ _id: product._id }, { $inc: { kolicinaNaLageru: -offerItem.kolicina } })
      tender.status = 'zavrsena'
      tender.pobednickaPonuda = offer._id
      tender.faktura = invoice._id
      await tender.save()
      res.json(invoice)
    } catch (_error) {
      res.status(400).json({ message: 'Izbor ponude nije uspeo.' })
    }
  }

  async downloadOfferReport(req: AuthRequest, res: Response) {
    try {
      const tender = await TenderModel.findOne({ _id: req.params.tenderId, klijent: req.user?.id })
        .populate('ponude.stamparija', 'institucija.naziv')

      if (!tender) {
        res.status(404).json({ message: 'Javna nabavka nije pronađena.' })
        return
      }

      await this.finalizeExpiredTender(tender)

      if (tender.status === 'otvorena') {
        res.status(400).json({ message: 'Izveštaj je dostupan po isteku roka za ponude.' })
        return
      }

      const document = new PDFDocument({ margin: 48 })
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Content-Disposition', `attachment; filename="izvestaj-${tender.identifikator}.pdf"`)
      document.pipe(res)
      document.font(path.join(process.cwd(), 'assets', 'fonts', 'Arial.ttf'))

      document.fontSize(22).text('Printing House - Izveštaj o javnoj nabavci')
      document.moveDown()
      document.fontSize(12).text(`Identifikator: ${tender.identifikator}`)
      document.text(`Traženi proizvod: ${tender.stavke[0].naziv}`)
      document.text(`Količina: ${tender.stavke[0].kolicina}`)
      document.text(`Status: ${tender.status === 'zavrsena' ? 'Završena' : 'Bez validne ponude'}`)
      document.moveDown()
      document.fontSize(15).text('Primljene ponude')
      document.moveDown(0.5)

      if (tender.ponude.length === 0) {
        document.fontSize(11).text('Nema primljenih ponuda.')
      } else {
        for (const offer of tender.ponude) {
          const printer = offer.stamparija as any
          const printerName = printer?.institucija?.naziv ?? 'Štamparija'
          const isWinner = tender.pobednickaPonuda?.toString() === offer._id.toString()
          document.fontSize(11).text(`${printerName}: ${offer.ukupanIznos.toFixed(2)} RSD${isWinner ? ' - izabrana ponuda' : ''}${offer.validna ? '' : ' - nije više validna'}`)
        }
      }

      document.end()
    } catch (_error) {
      res.status(400).json({ message: 'Generisanje izveštaja nije uspelo.' })
    }
  }
}
