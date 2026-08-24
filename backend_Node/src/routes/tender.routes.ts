import express from 'express'
import { TenderController } from '../controllers/tender.controller'
import { authenticate, requireLegalClient, requirePrinter } from '../middleware/auth.middleware'

const tenderRouter = express.Router()

tenderRouter.route('/').post(authenticate, requireLegalClient, (req, res) => new TenderController().createTender(req, res))

tenderRouter.route('/from-cart').post(authenticate, requireLegalClient, (req, res) => new TenderController().createTendersFromCart(req, res))

tenderRouter.route('/mine').get(authenticate, requireLegalClient, (req, res) => new TenderController().getClientTenders(req, res))

tenderRouter.route('/open').get(authenticate, requirePrinter, (req, res) => new TenderController().getOpenTenders(req, res))

tenderRouter.route('/offer').post(authenticate, requirePrinter, (req, res) => new TenderController().submitOffer(req, res))

tenderRouter.route('/select-offer').post(authenticate, requireLegalClient, (req, res) => new TenderController().selectOffer(req, res))

tenderRouter.route('/:tenderId/report').get(authenticate, requireLegalClient, (req, res) => new TenderController().downloadOfferReport(req, res))

export default tenderRouter
