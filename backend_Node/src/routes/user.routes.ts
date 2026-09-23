import express from 'express'
import { UserController } from '../controllers/user.controller'
import { authenticate, requireAdmin } from '../middleware/auth.middleware'
import { profileImageUpload } from '../middleware/upload.middleware'

const userRouter = express.Router()

userRouter.route('/register').post(profileImageUpload.single('profileImage'), (req, res) => new UserController().register(req, res))

userRouter.route('/login').post((req, res) => new UserController().login(req, res))

userRouter.route('/admin-login').post((req, res) => new UserController().adminLogin(req, res))

userRouter.route('/password-reset-request').post((req, res) => new UserController().requestPasswordReset(req, res))

userRouter.route('/reset-password').post((req, res) => new UserController().resetPassword(req, res))

userRouter.route('/pending').get(authenticate, requireAdmin, (req, res) => new UserController().getPendingRequests(req, res))

userRouter.route('/approve').post(authenticate, requireAdmin, (req, res) => new UserController().approveUser(req, res))

userRouter.route('/reject').post(authenticate, requireAdmin, (req, res) => new UserController().rejectUser(req, res))

userRouter.route('/all').get(authenticate, requireAdmin, (req, res) => new UserController().getUsers(req, res))

userRouter.route('/delete').post(authenticate, requireAdmin, (req, res) => new UserController().deleteUser(req, res))

userRouter.route('/admin-user/:userId').put(authenticate, requireAdmin, (req, res) => new UserController().updateUserByAdmin(req, res))

userRouter.route('/profile').get(authenticate, (req, res) => new UserController().getProfile(req, res))

userRouter.route('/profile').put(authenticate, (req, res) => new UserController().updateProfile(req, res))

userRouter.route('/profile-image').post(authenticate, profileImageUpload.single('profileImage'), (req, res) => new UserController().updateProfileImage(req, res))

userRouter.route('/change-password').post(authenticate, (req, res) => new UserController().changePassword(req, res))

export default userRouter
