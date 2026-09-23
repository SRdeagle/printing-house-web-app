import { Response } from 'express'
import fs from 'fs'
import path from 'path'
import PDFDocument from 'pdfkit'
import { AuthRequest } from '../middleware/auth.middleware'
import CartModel from '../models/korpa'
import InvoiceModel from '../models/faktura'
import ProductModel from '../models/proizvod'
import KorisnikModel from '../models/korisnik'
import { sendEmail } from '../services/mail.service'
import { PaymentService } from '../services/payment.service'

export class InvoiceController {
  createInvoicePdfBuffer(invoice: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const document = new PDFDocument({ margin: 48 })
      const chunks: Buffer[] = []

      document.on('data', (chunk: Buffer) => chunks.push(chunk))
      document.on('end', () => resolve(Buffer.concat(chunks)))
      document.on('error', reject)
      document.font(path.join(process.cwd(), 'assets', 'fonts', 'Arial.ttf'))

      document.fontSize(22).text('Printing House - Faktura')
      document.moveDown()
      document.fontSize(12).text(`Broj fakture: ${invoice.brojFakture}`)
      document.text(`Datum: ${invoice.createdAt.toLocaleString('sr-RS')}`)
      document.text(`Status: ${invoice.status}`)
      document.moveDown()
      document.fontSize(15).text('Stavke')
      document.moveDown(0.5)

      for (const [index, item] of invoice.stavke.entries()) {
        document.fontSize(11).text(`${index + 1}. ${item.nazivProizvoda}`)
        document.fontSize(10).text(`   Kolicina: ${item.kolicina} | Boja: ${item.boja} | Usluga: ${item.uslugaStampe?.tipStampe ?? '-'}`)
        document.text(`   Iznos: ${item.ukupanIznos.toFixed(2)} RSD`)
        if (item.tekstZaStampu) {
          document.text(`   Tekst za stampu: ${item.tekstZaStampu}`)
        }
        if (item.slikaZaStampu) {
          const designPath = path.join(process.cwd(), item.slikaZaStampu.replace(/^[/\\]+/, ''))
          document.text('   Prilozeni dizajn za stampu:')

          if (fs.existsSync(designPath)) {
            const imageTop = document.y + 4
            document.image(designPath, document.x + 12, imageTop, { fit: [120, 120] })
            document.y = imageTop + 128
          } else {
            document.text('   Fajl dizajna vise nije dostupan.')
          }
        }
        document.moveDown(0.5)
      }

      document.moveDown()
      document.fontSize(14).text(`Ukupan iznos: ${invoice.ukupanIznos.toFixed(2)} RSD`, { align: 'right' })
      document.end()
    })
  }

  getClientInvoices(req: AuthRequest, res: Response) {
    InvoiceModel.find({ klijent: req.user?.id })
      .populate('stamparija', 'institucija.naziv institucija.grad')
      .sort({ createdAt: -1 })
      .then((invoices) => res.json(invoices))
      .catch(() => res.status(500).json({ message: 'Greška pri učitavanju faktura.' }))
  }

  async createFromCart(req: AuthRequest, res: Response) {
    try {
      const cart = await CartModel.findOne({ klijent: req.user?.id })

      if (!cart || cart.stavke.length === 0) {
        res.status(400).json({ message: 'Korpa je prazna.' })
        return
      }

      const quantitiesByProduct = new Map<string, number>()

      for (const item of cart.stavke) {
        const productId = item.proizvod.toString()
        quantitiesByProduct.set(productId, (quantitiesByProduct.get(productId) ?? 0) + item.kolicina)
      }

      for (const [productId, quantity] of quantitiesByProduct) {
        const product = await ProductModel.findOne({ _id: productId, aktivan: true })

        if (!product || quantity > product.kolicinaNaLageru) {
          res.status(400).json({ message: 'Nema dovoljno proizvoda trenutno na stanju.' })
          return
        }
      }

      const totalAmount = cart.stavke.reduce(
        (total, item) => total + (item.jedinicnaCena + (item.uslugaStampe?.dodatnaCenaPoKomadu ?? 0)) * item.kolicina,
        0
      )
      const paymentResult = await new PaymentService().process(req.body.payment, totalAmount)
      if (!paymentResult.successful) {
        res.status(400).json({ message: paymentResult.message })
        return
      }

      const printerIds = [...new Set(cart.stavke.map((item) => item.stamparija.toString()))]
      const invoices = []

      for (let index = 0; index < printerIds.length; index++) {
        const printerId = printerIds[index]
        const items = cart.stavke.filter((item) => item.stamparija.toString() === printerId)
        const invoiceItems = items.map((item) => ({
          stavkaKorpeId: item._id,
          proizvod: item.proizvod,
          nazivProizvoda: item.nazivProizvoda,
          boja: item.boja,
          uslugaStampe: item.uslugaStampe,
          kolicina: item.kolicina,
          jedinicnaCena: item.jedinicnaCena,
          ukupanIznos: (item.jedinicnaCena + (item.uslugaStampe?.dodatnaCenaPoKomadu ?? 0)) * item.kolicina,
          tekstZaStampu: item.tekstZaStampu,
          slikaZaStampu: item.slikaZaStampu
        }))
        const totalAmount = invoiceItems.reduce((total, item) => total + item.ukupanIznos, 0)
        const invoiceNumber = `PH-${Date.now()}-${index + 1}`

        const invoice = await InvoiceModel.create({
          brojFakture: invoiceNumber,
          klijent: req.user?.id,
          stamparija: printerId,
          stavke: invoiceItems,
          ukupanIznos: totalAmount,
          status: 'placeno',
          istorijaStatusa: [{ status: 'naruceno', promenio: req.user?.id }, { status: 'placeno', promenio: req.user?.id }]
        })
        invoices.push(invoice)
      }

      for (const [productId, quantity] of quantitiesByProduct) {
        await ProductModel.updateOne({ _id: productId }, { $inc: { kolicinaNaLageru: -quantity } })
      }

      cart.stavke.splice(0, cart.stavke.length)
      await cart.save()

      const client = await KorisnikModel.findById(req.user?.id).select('email')
      if (client) {
        for (const invoice of invoices) {
          try {
            const pdf = await this.createInvoicePdfBuffer(invoice)
            await sendEmail({
              to: client.email,
              subject: `Printing House - faktura ${invoice.brojFakture}`,
              text: `U prilogu se nalazi faktura ${invoice.brojFakture}. Ukupan iznos: ${invoice.ukupanIznos.toFixed(2)} RSD.`,
              attachments: [{ filename: `faktura-${invoice.brojFakture}.pdf`, content: pdf, contentType: 'application/pdf' }]
            })
          } catch (error) {
            console.log(`Slanje fakture ${invoice.brojFakture} e-mailom nije uspelo:`, error)
          }
        }
      }

      res.json(invoices)
    } catch (_error) {
      res.status(400).json({ message: 'Kreiranje fakture nije uspelo.' })
    }
  }

  getPrinterInvoices(req: AuthRequest, res: Response) {
    InvoiceModel.find({ stamparija: req.user?.id })
      .populate('klijent', 'korisnickoIme ime prezime')
      .sort({ createdAt: -1 })
      .then((invoices) => res.json(invoices))
      .catch(() => res.status(500).json({ message: 'Greška pri učitavanju faktura štamparije.' }))
  }

  async updatePrinterStatus(req: AuthRequest, res: Response) {
    const { invoiceId, status } = req.body

    if (!invoiceId || (status !== 'u_stampi' && status !== 'isporuceno')) {
      res.status(400).json({ message: 'Status fakture nije ispravan.' })
      return
    }

    try {
      const invoice = await InvoiceModel.findOne({ _id: invoiceId, stamparija: req.user?.id })

      if (!invoice) {
        res.status(404).json({ message: 'Faktura nije pronađena.' })
        return
      }

      const validTransition =
        ((invoice.status === 'naruceno' || invoice.status === 'placeno') && status === 'u_stampi') ||
        (invoice.status === 'u_stampi' && status === 'isporuceno')

      if (!validTransition) {
        res.status(400).json({ message: 'Promena statusa nije dozvoljena.' })
        return
      }

      invoice.status = status
      invoice.istorijaStatusa.push({ status, promenio: req.user?.id })
      await invoice.save()
      res.json(invoice)
    } catch (_error) {
      res.status(400).json({ message: 'Promena statusa nije uspela.' })
    }
  }

  async updateClientStatus(req: AuthRequest, res: Response) {
    const { invoiceId, status } = req.body

    if (!invoiceId || status !== 'primljeno') {
      res.status(400).json({ message: 'Status fakture nije ispravan.' })
      return
    }

    try {
      const invoice = await InvoiceModel.findOne({ _id: invoiceId, klijent: req.user?.id })

      if (!invoice) {
        res.status(404).json({ message: 'Faktura nije pronađena.' })
        return
      }

      const validTransition =
        invoice.status === 'isporuceno' && status === 'primljeno'

      if (!validTransition) {
        res.status(400).json({ message: 'Promena statusa nije dozvoljena.' })
        return
      }

      invoice.status = status
      invoice.istorijaStatusa.push({ status, promenio: req.user?.id })
      await invoice.save()
      res.json(invoice)
    } catch (_error) {
      res.status(400).json({ message: 'Promena statusa nije uspela.' })
    }
  }

  async cancelInvoice(req: AuthRequest, res: Response) {
    const { invoiceId } = req.body

    if (!invoiceId) {
      res.status(400).json({ message: 'Faktura nije ispravna.' })
      return
    }

    try {
      const invoice = await InvoiceModel.findOne({
        _id: invoiceId,
        klijent: req.user?.id,
        status: 'naruceno'
      })

      if (!invoice) {
        res.status(400).json({ message: 'Otkazivanje ove fakture nije dozvoljeno.' })
        return
      }

      if (invoice.javnaNabavka) {
        res.status(400).json({ message: 'Faktura nastala iz javne nabavke ne može biti otkazana.' })
        return
      }

      for (const item of invoice.stavke) {
        await ProductModel.updateOne({ _id: item.proizvod }, { $inc: { kolicinaNaLageru: item.kolicina } })
      }

      invoice.status = 'otkazano'
      invoice.istorijaStatusa.push({ status: 'otkazano', promenio: req.user?.id })
      await invoice.save()
      res.json(invoice)
    } catch (_error) {
      res.status(400).json({ message: 'Otkazivanje fakture nije uspelo.' })
    }
  }

  async downloadInvoicePdf(req: AuthRequest, res: Response) {
    try {
      const invoice = await InvoiceModel.findOne({
        _id: req.params.invoiceId,
        $or: [{ klijent: req.user?.id }, { stamparija: req.user?.id }]
      })

      if (!invoice) {
        res.status(404).json({ message: 'Faktura nije pronađena.' })
        return
      }

      const fileName = `faktura-${invoice.brojFakture}.pdf`
      const pdf = await this.createInvoicePdfBuffer(invoice)

      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`)
      res.send(pdf)
    } catch (_error) {
      res.status(400).json({ message: 'Generisanje PDF fakture nije uspelo.' })
    }
  }
}
