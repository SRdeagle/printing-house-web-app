import { Request, Response } from 'express'
import { AuthRequest } from '../middleware/auth.middleware'
import InvoiceModel from '../models/faktura'
import RatingModel from '../models/ocena'

export class RatingController {
  getProductRatings(req: Request, res: Response) {
    RatingModel.find({ proizvod: req.params.productId as string })
      .populate('klijent', 'korisnickoIme')
      .sort({ createdAt: -1 })
      .then((ratings) => res.json(ratings))
      .catch(() => res.status(400).json({ message: 'Učitavanje ocena nije uspelo.' }))
  }

  async createRating(req: AuthRequest, res: Response) {
    const { invoiceId, invoiceItemId, productId, vote, comment } = req.body

    if (!invoiceId || !invoiceItemId || !productId || (vote !== 'like' && vote !== 'dislike') || !comment?.trim()) {
      res.status(400).json({ message: 'Podaci ocene nisu ispravni.' })
      return
    }

    try {
      const invoice = await InvoiceModel.findOne({ _id: invoiceId, klijent: req.user?.id, status: 'primljeno' })
      const invoiceItem = invoice?.stavke.id(invoiceItemId)

      if (!invoice || !invoiceItem || invoiceItem.proizvod.toString() !== productId) {
        res.status(400).json({ message: 'Ovaj proizvod ne možete oceniti.' })
        return
      }

      const rating = await RatingModel.create({
        klijent: req.user?.id,
        proizvod: productId,
        faktura: invoiceId,
        stavkaFakture: invoiceItemId,
        glas: vote,
        komentar: comment.trim()
      })

      res.json(rating)
    } catch (_error) {
      res.status(400).json({ message: 'Proizvod ste već ocenili ili čuvanje ocene nije uspelo.' })
    }
  }

  async getRatedInvoiceItemIds(req: AuthRequest, res: Response) {
    try {
      const invoice = await InvoiceModel.exists({ _id: req.params.invoiceId, klijent: req.user?.id })

      if (!invoice) {
        res.status(404).json({ message: 'Faktura nije pronađena.' })
        return
      }

      const ratings = await RatingModel.find({ faktura: req.params.invoiceId, klijent: req.user?.id }).select('stavkaFakture')
      res.json({ ratedItemIds: ratings.map((rating) => rating.stavkaFakture.toString()) })
    } catch (_error) {
      res.status(400).json({ message: 'Učitavanje ocenjenih stavki nije uspelo.' })
    }
  }
}
