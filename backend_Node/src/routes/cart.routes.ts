import express from 'express'
import { CartController } from '../controllers/cart.controller'
import { authenticate, requireClient } from '../middleware/auth.middleware'
import { printDesignUpload } from '../middleware/upload.middleware'

const cartRouter = express.Router()

cartRouter.route('/').get(authenticate, requireClient, (req, res) => new CartController().getCart(req, res))

cartRouter.route('/add').post(authenticate, requireClient, (req, res) => new CartController().addItem(req, res))

cartRouter.route('/design').post(authenticate, requireClient, printDesignUpload.single('design'), (req, res) => new CartController().uploadPrintDesign(req, res))

cartRouter.route('/quantity').patch(authenticate, requireClient, (req, res) => new CartController().updateItemQuantity(req, res))

cartRouter.route('/:itemId').delete(authenticate, requireClient, (req, res) => new CartController().removeItem(req, res))

export default cartRouter
