import express from 'express'
import { RatingController } from '../controllers/rating.controller'
import { authenticate, requireClient } from '../middleware/auth.middleware'

const ratingRouter = express.Router()

ratingRouter.route('/product/:productId').get((req, res) => new RatingController().getProductRatings(req, res))

ratingRouter.route('/invoice/:invoiceId').get(authenticate, requireClient, (req, res) => new RatingController().getRatedInvoiceItemIds(req, res))

ratingRouter.route('/').post(authenticate, requireClient, (req, res) => new RatingController().createRating(req, res))

export default ratingRouter
