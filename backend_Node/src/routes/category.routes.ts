import express from 'express'
import { CategoryController } from '../controllers/category.controller'
import { authenticate, requireAdmin } from '../middleware/auth.middleware'

const categoryRouter = express.Router()

categoryRouter.route('/').get((req, res) => new CategoryController().getCategories(req, res))

categoryRouter.route('/').post(authenticate, requireAdmin, (req, res) => new CategoryController().createCategory(req, res))

categoryRouter.route('/subcategory').post(authenticate, requireAdmin, (req, res) => new CategoryController().addSubcategory(req, res))

export default categoryRouter
