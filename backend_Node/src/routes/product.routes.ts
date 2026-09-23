import express from 'express'
import { ProductController } from '../controllers/product.controller'
import { authenticate, requirePrinter } from '../middleware/auth.middleware'
import { productImagesUpload, warehouseImportUpload } from '../middleware/upload.middleware'

const productRouter = express.Router()

productRouter.route('/').get((req, res) => new ProductController().getProducts(req, res))

productRouter.route('/').post(
  authenticate,
  requirePrinter,
  productImagesUpload.fields([{ name: 'mainImage', maxCount: 1 }, { name: 'additionalImages', maxCount: 3 }]),
  (req, res) => new ProductController().createProduct(req, res)
)

productRouter.route('/public-summary').get((req, res) => new ProductController().getPublicSummary(req, res))

productRouter.route('/mine').get(authenticate, requirePrinter, (req, res) => new ProductController().getPrinterProducts(req, res))

productRouter.route('/stock').patch(authenticate, requirePrinter, (req, res) => new ProductController().updateStock(req, res))

productRouter.route('/import-preview').post(authenticate, requirePrinter, warehouseImportUpload.single('warehouseFile'), (req, res) => new ProductController().previewWarehouseImport(req, res))

productRouter.route('/import-confirm').post(authenticate, requirePrinter, (req, res) => new ProductController().confirmWarehouseImport(req, res))

productRouter.route('/:id/images').post(
  authenticate,
  requirePrinter,
  productImagesUpload.fields([{ name: 'mainImage', maxCount: 1 }, { name: 'additionalImages', maxCount: 3 }]),
  (req, res) => new ProductController().uploadProductImages(req, res)
)

productRouter.route('/:id').get((req, res) => new ProductController().getProduct(req, res))

productRouter.route('/:id').delete(authenticate, requirePrinter, (req, res) => new ProductController().deactivateProduct(req, res))

export default productRouter
