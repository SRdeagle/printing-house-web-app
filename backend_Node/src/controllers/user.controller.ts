import * as bcrypt from 'bcrypt'
import crypto from 'crypto'
import * as express from 'express'
import fs from 'fs/promises'
import jwt from 'jsonwebtoken'
import sharp from 'sharp'
import KorisnikModel from '../models/korisnik'
import { AuthRequest } from '../middleware/auth.middleware'
import { sendEmail } from '../services/mail.service'

export class UserController {
  private isValidPassword(password: string) {
    return /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])[A-Za-z][^\s]{7,11}$/.test(password)
  }

  sendSuccessfulLogin = (user: any, res: express.Response) => {
    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
      console.log('JWT_SECRET nije podešen.')
      res.json(null)
      return
    }

    const token = jwt.sign({ id: user._id.toString(), role: user.uloga }, jwtSecret, { expiresIn: '8h' })
    const { lozinkaHash, resetTokenHash, resetIstice, ...userData } = user.toObject()
    res.json({ user: userData, token: token })
  }

  register = async (req: express.Request, res: express.Response) => {
    const username = req.body.username?.trim()
    const password = req.body.password
    const ime = req.body.ime?.trim()
    const prezime = req.body.prezime?.trim()
    const telefon = req.body.telefon?.trim()
    const email = req.body.email?.trim().toLowerCase()
    const role = req.body.role ?? 'klijent_fizicko'
    const requiresInstitution = role === 'klijent_pravno' || role === 'stampar'
    let submittedInstitution: any = req.body.institution

    if (typeof submittedInstitution === 'string') {
      try {
        submittedInstitution = JSON.parse(submittedInstitution)
      } catch (_error) {
        submittedInstitution = undefined
      }
    }

    const institution = {
      naziv: submittedInstitution?.name?.trim(),
      adresa: submittedInstitution?.address?.trim(),
      grad: submittedInstitution?.city?.trim(),
      maticniBroj: submittedInstitution?.registrationNumber?.trim(),
      pib: submittedInstitution?.taxNumber?.trim()
    }

    const removeUploadedImage = async () => {
      if (req.file) {
        await fs.unlink(req.file.path).catch(() => undefined)
      }
    }

    if (!['klijent_fizicko', 'klijent_pravno', 'stampar'].includes(role)) {
      await removeUploadedImage()
      res.json({ message: 'Izabrana uloga nije ispravna.' })
      return
    }

    if (!username || !password || !ime || !prezime || !telefon || !email || (requiresInstitution && (!institution.naziv || !institution.adresa || !institution.grad || !institution.maticniBroj || !institution.pib))) {
      await removeUploadedImage()
      res.json({ message: 'Niste uneli sve podatke.' })
      return
    }

    const lozinkaIspravna = this.isValidPassword(password)
    if (!lozinkaIspravna) {
      await removeUploadedImage()
      res.json({ message: 'Lozinka ne ispunjava zadati format.' })
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      await removeUploadedImage()
      res.json({ message: 'E-mail adresa nije ispravna.' })
      return
    }

    if (requiresInstitution && (!/^\d{8}$/.test(institution.maticniBroj!) || !/^[1-9]\d{8}$/.test(institution.pib!))) {
      await removeUploadedImage()
      res.json({ message: 'Matični broj mora imati 8 cifara, a PIB 9 cifara i ne sme početi nulom.' })
      return
    }

    let profileImage = '/uploads/profiles/default_profile_image.jpg'
    if (req.file) {
      try {
        const metadata = await sharp(req.file.path).metadata()
        const width = metadata.width ?? 0
        const height = metadata.height ?? 0

        if (width < 100 || width > 250 || height < 100 || height > 250) {
          await removeUploadedImage()
          res.json({ message: 'Profilna slika mora biti između 100×100 i 250×250 piksela.' })
          return
        }

        profileImage = `/uploads/profiles/${req.file.filename}`
      } catch (_error) {
        await removeUploadedImage()
        res.json({ message: 'Profilna slika nije ispravna.' })
        return
      }
    }

    try {
      const duplicateChecks: Record<string, string>[] = [{ korisnickoIme: username }, { email }]

      if (requiresInstitution) {
        duplicateChecks.push({ 'institucija.maticniBroj': institution.maticniBroj! }, { 'institucija.pib': institution.pib! })
      }

      const existingUsers = await KorisnikModel.find({ $or: duplicateChecks })
      const rejectedApplication = existingUsers.find(
        (user) => user.status === 'rejected' && user.korisnickoIme === username && user.email === email
      )
      const otherUsers = existingUsers.filter((user) => !rejectedApplication || user._id.toString() !== rejectedApplication._id.toString())

      if (otherUsers.some((user) => user.korisnickoIme === username)) {
        await removeUploadedImage()
        res.json({ message: 'Korisničko ime već postoji.' })
        return
      }

      if (otherUsers.some((user) => user.email === email)) {
        await removeUploadedImage()
        res.json({ message: 'E-mail adresa već postoji.' })
        return
      }

      if (requiresInstitution && otherUsers.some((user) => user.institucija?.maticniBroj === institution.maticniBroj)) {
        await removeUploadedImage()
        res.json({ message: 'Matični broj institucije već postoji.' })
        return
      }

      if (requiresInstitution && otherUsers.some((user) => user.institucija?.pib === institution.pib)) {
        await removeUploadedImage()
        res.json({ message: 'PIB institucije već postoji.' })
        return
      }

      const lozinkaHash = await bcrypt.hash(password, 10)

      if (rejectedApplication) {
        await KorisnikModel.findByIdAndUpdate(rejectedApplication._id, {
          $set: {
            lozinkaHash,
            ime,
            prezime,
            telefon,
            email,
            uloga: role,
            status: 'pending',
            institucija: requiresInstitution ? institution : undefined,
            profilnaSlika: profileImage,
            obrisan: false
          }
        })

        res.json({ message: 'Zahtev za registraciju je ponovo poslat administratoru.' })
        return
      }

      await KorisnikModel.create({
        korisnickoIme: username,
        lozinkaHash,
        ime,
        prezime,
        telefon,
        email,
        uloga: role,
        status: 'pending',
        institucija: requiresInstitution ? institution : undefined,
        profilnaSlika: profileImage
      })

      res.json({ message: 'Zahtev za registraciju je uspešno poslat administratoru.' })
    } catch (err) {
      await removeUploadedImage()
      console.log(err)
      res.json({ message: 'Greška pri registraciji.' })
    }
  }

  login = (req: express.Request, res: express.Response) => {
    const username = req.body.username?.trim()
    const password = req.body.password

    if (!username || !password) {
      res.json(null)
      return
    }

    KorisnikModel.findOne({ korisnickoIme: username, status: 'active', obrisan: false, uloga: { $ne: 'admin' } })
      .then((korisnik) => {
        if (!korisnik) {
          res.json(null)
          return
        }

        bcrypt
          .compare(password, korisnik.lozinkaHash)
          .then((ispravnaLozinka) => {
            if (!ispravnaLozinka) {
              res.json(null)
              return
            }

            this.sendSuccessfulLogin(korisnik, res)
          })
          .catch((err) => {
            console.log(err)
            res.json(null)
          })
      })
      .catch((err) => {
        console.log(err)
        res.json(null)
      })
  }

  adminLogin = (req: express.Request, res: express.Response) => {
    const username = req.body.username?.trim()
    const password = req.body.password

    if (!username || !password) {
      res.json(null)
      return
    }

    KorisnikModel.findOne({ korisnickoIme: username, status: 'active', obrisan: false, uloga: 'admin' })
      .then((admin) => {
        if (!admin) {
          res.json(null)
          return
        }

        bcrypt.compare(password, admin.lozinkaHash).then((isValidPassword) => {
          if (!isValidPassword) {
            res.json(null)
            return
          }

          this.sendSuccessfulLogin(admin, res)
        })
      })
      .catch((err) => {
        console.log(err)
        res.json(null)
      })
  }

  requestPasswordReset = async (req: express.Request, res: express.Response) => {
    const identifier = req.body.identifier?.trim()

    if (!identifier) {
      res.status(400).json({ message: 'Unesite korisničko ime ili e-mail adresu.' })
      return
    }

    try {
      const user = await KorisnikModel.findOne({
        status: 'active',
        obrisan: false,
        $or: [{ korisnickoIme: identifier }, { email: identifier.toLowerCase() }]
      })

      if (user) {
        const rawToken = crypto.randomBytes(32).toString('hex')
        user.resetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex')
        user.resetIstice = new Date(Date.now() + 5 * 60 * 1000)
        await user.save()

        const resetLink = `${process.env.CLIENT_URL ?? 'http://localhost:4200'}/reset-password?token=${rawToken}`
        const emailSent = await sendEmail({
          to: user.email,
          subject: 'Printing House - promena lozinke',
          text: `Za promenu lozinke otvorite sledeći link u narednih 5 minuta:\n${resetLink}`
        })

        if (!emailSent) {
          console.log(`SMTP nije podešen ili slanje nije uspelo. Link za reset lozinke: ${resetLink}`)
        }
      }

      res.json({ message: 'Ako nalog postoji, link za promenu lozinke je poslat.' })
    } catch (_error) {
      res.status(400).json({ message: 'Zahtev za promenu lozinke nije uspeo.' })
    }
  }

  resetPassword = async (req: express.Request, res: express.Response) => {
    const token = req.body.token
    const password = req.body.password

    if (!token || !this.isValidPassword(password ?? '')) {
      res.status(400).json({ message: 'Lozinka ne ispunjava zadati format.' })
      return
    }

    try {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
      const user = await KorisnikModel.findOne({ resetTokenHash: tokenHash, resetIstice: { $gt: new Date() }, obrisan: false })

      if (!user) {
        res.status(400).json({ message: 'Link za promenu lozinke nije ispravan ili je istekao.' })
        return
      }

      user.lozinkaHash = await bcrypt.hash(password, 10)
      user.resetTokenHash = undefined
      user.resetIstice = undefined
      await user.save()
      res.json({ message: 'Lozinka je uspešno promenjena.' })
    } catch (_error) {
      res.status(400).json({ message: 'Promena lozinke nije uspela.' })
    }
  }

  getPendingRequests = (_req: express.Request, res: express.Response) => {
    KorisnikModel.find({ status: 'pending', obrisan: false })
      .select('-lozinkaHash -resetTokenHash -resetIstice')
      .then((users) => {
        res.json(users)
      })
      .catch((err) => {
        console.log(err)
        res.json([])
      })
  }

  approveUser = (req: express.Request, res: express.Response) => {
    const username = req.body.username

    KorisnikModel.updateOne({ korisnickoIme: username, status: 'pending' }, { $set: { status: 'active' } })
      .then((result) => {
        res.json({ message: result.modifiedCount === 1 ? 'OK' : 'Zahtev nije pronađen.' })
      })
      .catch((err) => {
        console.log(err)
        res.json({ message: 'Greška pri odobravanju zahteva.' })
      })
  }

  rejectUser = (req: express.Request, res: express.Response) => {
    const username = req.body.username

    KorisnikModel.updateOne({ korisnickoIme: username, status: 'pending' }, { $set: { status: 'rejected' } })
      .then((result) => {
        res.json({ message: result.modifiedCount === 1 ? 'OK' : 'Zahtev nije pronađen.' })
      })
      .catch((err) => {
        console.log(err)
        res.json({ message: 'Greška pri odbacivanju zahteva.' })
      })
  }

  getUsers = (_req: express.Request, res: express.Response) => {
    KorisnikModel.find({ uloga: { $ne: 'admin' } })
      .select('-lozinkaHash -resetTokenHash -resetIstice')
      .sort({ createdAt: -1 })
      .then((users) => res.json(users))
      .catch(() => res.status(500).json({ message: 'Učitavanje korisnika nije uspelo.' }))
  }

  deleteUser = async (req: express.Request, res: express.Response) => {
    const username = req.body.username

    try {
      const result = await KorisnikModel.updateOne(
        { korisnickoIme: username, uloga: { $ne: 'admin' }, obrisan: false },
        { $set: { obrisan: true, status: 'deleted' } }
      )

      res.json({ message: result.modifiedCount === 1 ? 'OK' : 'Korisnik nije pronađen ili je već deaktiviran.' })
    } catch (_error) {
      res.status(400).json({ message: 'Deaktiviranje korisnika nije uspelo.' })
    }
  }

  updateUserByAdmin = async (req: express.Request, res: express.Response) => {
    const firstName = req.body.firstName?.trim()
    const lastName = req.body.lastName?.trim()
    const phone = req.body.phone?.trim()
    const email = req.body.email?.trim().toLowerCase()

    if (!firstName || !lastName || !phone || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ message: 'Podaci korisnika nisu ispravni.' })
      return
    }

    try {
      const duplicate = await KorisnikModel.findOne({ email, _id: { $ne: req.params.userId } })
      if (duplicate) {
        res.status(400).json({ message: 'E-mail adresa već postoji.' })
        return
      }

      const user = await KorisnikModel.findOneAndUpdate(
        { _id: req.params.userId, uloga: { $ne: 'admin' } },
        { $set: { ime: firstName, prezime: lastName, telefon: phone, email } },
        { new: true }
      ).select('-lozinkaHash -resetTokenHash -resetIstice')

      if (!user) {
        res.status(404).json({ message: 'Korisnik nije pronađen.' })
        return
      }

      res.json(user)
    } catch (_error) {
      res.status(400).json({ message: 'Izmena korisnika nije uspela.' })
    }
  }

  getProfile = async (req: AuthRequest, res: express.Response) => {
    try {
      const user = await KorisnikModel.findById(req.user?.id).select('-lozinkaHash -resetTokenHash -resetIstice')

      if (!user) {
        res.status(404).json({ message: 'Korisnik nije pronađen.' })
        return
      }

      res.json(user)
    } catch (_error) {
      res.status(400).json({ message: 'Učitavanje profila nije uspelo.' })
    }
  }

  updateProfile = async (req: AuthRequest, res: express.Response) => {
    const firstName = req.body.firstName?.trim()
    const lastName = req.body.lastName?.trim()
    const phone = req.body.phone?.trim()
    const email = req.body.email?.trim().toLowerCase()

    if (!firstName || !lastName || !phone || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ message: 'Podaci profila nisu ispravni.' })
      return
    }

    try {
      const duplicate = await KorisnikModel.findOne({ email, _id: { $ne: req.user?.id } })

      if (duplicate) {
        res.status(400).json({ message: 'E-mail adresa već postoji.' })
        return
      }

      const user = await KorisnikModel.findByIdAndUpdate(
        req.user?.id,
        { $set: { ime: firstName, prezime: lastName, telefon: phone, email } },
        { new: true }
      ).select('-lozinkaHash -resetTokenHash -resetIstice')

      res.json(user)
    } catch (_error) {
      res.status(400).json({ message: 'Izmena profila nije uspela.' })
    }
  }

  changePassword = async (req: AuthRequest, res: express.Response) => {
    const currentPassword = req.body.currentPassword
    const newPassword = req.body.newPassword

    const isValidFormat = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])[A-Za-z][^\s]{7,11}$/.test(newPassword ?? '')

    if (!currentPassword || !isValidFormat) {
      res.status(400).json({ message: 'Lozinka ne ispunjava zadati format.' })
      return
    }

    try {
      const user = await KorisnikModel.findById(req.user?.id)

      if (!user || !(await bcrypt.compare(currentPassword, user.lozinkaHash))) {
        res.status(400).json({ message: 'Trenutna lozinka nije ispravna.' })
        return
      }

      user.lozinkaHash = await bcrypt.hash(newPassword, 10)
      await user.save()
      res.json({ message: 'Lozinka je uspešno promenjena.' })
    } catch (_error) {
      res.status(400).json({ message: 'Promena lozinke nije uspela.' })
    }
  }

  updateProfileImage = async (req: AuthRequest, res: express.Response) => {
    if (!req.file) {
      res.status(400).json({ message: 'Izaberite sliku za profil.' })
      return
    }

    try {
      const metadata = await sharp(req.file.path).metadata()
      const width = metadata.width ?? 0
      const height = metadata.height ?? 0

      if (width < 100 || width > 250 || height < 100 || height > 250) {
        await fs.unlink(req.file.path)
        res.status(400).json({ message: 'Profilna slika mora biti između 100×100 i 250×250 piksela.' })
        return
      }

      const profileImage = `/uploads/profiles/${req.file.filename}`
      const user = await KorisnikModel.findByIdAndUpdate(
        req.user?.id,
        { $set: { profilnaSlika: profileImage } },
        { new: true }
      ).select('-lozinkaHash -resetTokenHash -resetIstice')

      if (!user) {
        await fs.unlink(req.file.path)
        res.status(404).json({ message: 'Korisnik nije pronađen.' })
        return
      }

      res.json(user)
    } catch (_error) {
      if (req.file) {
        await fs.unlink(req.file.path).catch(() => undefined)
      }
      res.status(400).json({ message: 'Otpremanje profilne slike nije uspelo.' })
    }
  }
}
