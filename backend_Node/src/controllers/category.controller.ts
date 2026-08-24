import { Request, Response } from 'express'
import CategoryModel from '../models/kategorija'

export class CategoryController {
  getCategories(_req: Request, res: Response) {
    CategoryModel.find({}, { naziv: 1, potkategorije: 1 })
      .sort({ naziv: 1 })
      .then((categories) => res.json(categories))
      .catch(() => res.status(500).json({ message: 'Greška pri učitavanju kategorija.' }))
  }

  async createCategory(req: Request, res: Response) {
    const name = req.body.name?.trim()

    if (!name) {
      res.status(400).json({ message: 'Naziv kategorije je obavezan.' })
      return
    }

    try {
      const category = await CategoryModel.create({ naziv: name, potkategorije: [] })
      res.json(category)
    } catch (_error) {
      res.status(400).json({ message: 'Kategorija sa tim nazivom već postoji.' })
    }
  }

  async addSubcategory(req: Request, res: Response) {
    const categoryName = req.body.categoryName?.trim()
    const subcategoryName = req.body.subcategoryName?.trim()

    if (!categoryName || !subcategoryName) {
      res.status(400).json({ message: 'Naziv kategorije i potkategorije su obavezni.' })
      return
    }

    try {
      const category = await CategoryModel.findOneAndUpdate(
        { naziv: categoryName },
        { $addToSet: { potkategorije: { naziv: subcategoryName } } },
        { new: true }
      )

      if (!category) {
        res.status(404).json({ message: 'Kategorija nije pronađena.' })
        return
      }

      res.json(category)
    } catch (_error) {
      res.status(400).json({ message: 'Dodavanje potkategorije nije uspelo.' })
    }
  }
}
