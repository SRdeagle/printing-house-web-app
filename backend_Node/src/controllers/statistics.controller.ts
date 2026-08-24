import { Response } from 'express'
import { AuthRequest } from '../middleware/auth.middleware'
import InvoiceModel from '../models/faktura'
import RatingModel from '../models/ocena'
import UserModel from '../models/korisnik'

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Avg', 'Sep', 'Okt', 'Nov', 'Dec']

const getMonthRanges = (count: number) => {
  const ranges: { key: string; label: string; start: Date; end: Date }[] = []
  const today = new Date()

  for (let offset = count - 1; offset >= 0; offset--) {
    const start = new Date(today.getFullYear(), today.getMonth() - offset, 1)
    const end = new Date(today.getFullYear(), today.getMonth() - offset + 1, 1)
    ranges.push({
      key: `${start.getFullYear()}-${start.getMonth()}`,
      label: `${monthNames[start.getMonth()]} ${start.getFullYear()}`,
      start,
      end
    })
  }

  return ranges
}

export class StatisticsController {
  async getDashboardStatistics(_req: AuthRequest, res: Response) {
    try {
      const lastThreeMonths = getMonthRanges(3)
      const revenueStart = lastThreeMonths[0].start
      const paidStatuses = ['placeno', 'u_stampi', 'isporuceno', 'primljeno']

      const printerRevenue = await InvoiceModel.aggregate([
        { $match: { createdAt: { $gte: revenueStart }, status: { $in: paidStatuses } } },
        { $group: { _id: '$stamparija', total: { $sum: '$ukupanIznos' } } },
        { $sort: { total: -1 } }
      ])

      const printerIds = printerRevenue.map((item) => item._id)
      const printers = await UserModel.find({ _id: { $in: printerIds } }).select('korisnickoIme institucija.naziv')
      const printerNames = new Map(printers.map((printer) => [printer._id.toString(), printer.institucija?.naziv || printer.korisnickoIme]))

      const salesStart = new Date()
      salesStart.setMonth(salesStart.getMonth() - 1)
      const productSales = await InvoiceModel.aggregate([
        { $match: { createdAt: { $gte: salesStart }, status: { $in: paidStatuses } } },
        { $unwind: '$stavke' },
        { $group: { _id: '$stavke.nazivProizvoda', quantity: { $sum: '$stavke.kolicina' } } },
        { $sort: { quantity: -1 } },
        { $limit: 8 }
      ])

      const ratingStart = lastThreeMonths[0].start
      const ratingRows = await RatingModel.aggregate([
        { $match: { createdAt: { $gte: ratingStart } } },
        {
          $project: {
            proizvod: 1,
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            score: { $cond: [{ $eq: ['$glas', 'like'] }, 1, -1] }
          }
        },
        { $group: { _id: { product: '$proizvod', year: '$year', month: '$month' }, score: { $sum: '$score' } } },
        {
          $lookup: {
            from: 'proizvodi',
            localField: '_id.product',
            foreignField: '_id',
            as: 'product'
          }
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } }
      ])

      const productNames = [...new Set(ratingRows.map((item) => item.product?.naziv || 'Obrisan proizvod'))].slice(0, 5)
      const ratingSeries = productNames.map((name) => ({
        label: name,
        data: lastThreeMonths.map((month) => {
          const row = ratingRows.find((item) =>
            (item.product?.naziv || 'Obrisan proizvod') === name &&
            item._id.year === month.start.getFullYear() &&
            item._id.month === month.start.getMonth() + 1
          )
          return row?.score ?? 0
        })
      }))

      res.json({
        printerRevenue: printerRevenue.map((item) => ({ label: printerNames.get(item._id.toString()) ?? 'Štamparija', value: item.total })),
        productSales: productSales.map((item) => ({ label: item._id, value: item.quantity })),
        ratingTrend: { labels: lastThreeMonths.map((month) => month.label), series: ratingSeries }
      })
    } catch (_error) {
      res.status(500).json({ message: 'Učitavanje statistika nije uspelo.' })
    }
  }
}
