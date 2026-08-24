import express from 'express'
import { StatisticsController } from '../controllers/statistics.controller'
import { authenticate, requireAdmin } from '../middleware/auth.middleware'

const statisticsRouter = express.Router()

statisticsRouter.route('/').get(authenticate, requireAdmin, (req, res) => new StatisticsController().getDashboardStatistics(req, res))

export default statisticsRouter
