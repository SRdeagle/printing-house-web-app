import express, { Router } from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import userRouter from './routes/user.routes'
import categoryRouter from './routes/category.routes'
import productRouter from './routes/product.routes'
import cartRouter from './routes/cart.routes'
import invoiceRouter from './routes/invoice.routes'
import ratingRouter from './routes/rating.routes'
import tenderRouter from './routes/tender.routes'
import statisticsRouter from './routes/statistics.routes'

dotenv.config()

const app = express()

app.use(cors())
app.use(express.json())
app.use('/uploads', express.static('uploads'))

mongoose.connect('mongodb://127.0.0.1:27017/printing_house')
const connection = mongoose.connection
connection.once('open', () => {
  console.log('MongoDB connected')
})

const router = Router()
router.use('/user', userRouter)
router.use('/category', categoryRouter)
router.use('/product', productRouter)
router.use('/cart', cartRouter)
router.use('/invoice', invoiceRouter)
router.use('/rating', ratingRouter)
router.use('/tender', tenderRouter)
router.use('/statistics', statisticsRouter)
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' })
})

app.use('/', router)

app.listen(4000, () => console.log('Express server running on port 4000'))
