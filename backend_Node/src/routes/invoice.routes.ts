import express from 'express'
import { InvoiceController } from '../controllers/invoice.controller'
import { authenticate, requireClient, requirePhysicalClient, requirePrinter } from '../middleware/auth.middleware'

const invoiceRouter = express.Router()

invoiceRouter.route('/').get(authenticate, requireClient, (req, res) => new InvoiceController().getClientInvoices(req, res))

invoiceRouter.route('/create-from-cart').post(authenticate, requirePhysicalClient, (req, res) => new InvoiceController().createFromCart(req, res))

invoiceRouter.route('/printer').get(authenticate, requirePrinter, (req, res) => new InvoiceController().getPrinterInvoices(req, res))

invoiceRouter.route('/printer-status').post(authenticate, requirePrinter, (req, res) => new InvoiceController().updatePrinterStatus(req, res))

invoiceRouter.route('/client-status').post(authenticate, requireClient, (req, res) => new InvoiceController().updateClientStatus(req, res))

invoiceRouter.route('/cancel').post(authenticate, requireClient, (req, res) => new InvoiceController().cancelInvoice(req, res))

invoiceRouter.route('/pdf/:invoiceId').get(authenticate, (req, res) => new InvoiceController().downloadInvoicePdf(req, res))

export default invoiceRouter
