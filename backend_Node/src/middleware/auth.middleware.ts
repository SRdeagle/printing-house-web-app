import * as express from 'express'
import jwt from 'jsonwebtoken'

export interface AuthRequest extends express.Request {
  user?: {
    id: string
    role: string
  }
}

export const authenticate = (req: AuthRequest, res: express.Response, next: express.NextFunction) => {
  const authorization = req.headers.authorization
  const token = authorization?.startsWith('Bearer ') ? authorization.substring(7) : null
  const jwtSecret = process.env.JWT_SECRET

  if (!token || !jwtSecret) {
    res.status(401).json({ message: 'Niste prijavljeni.' })
    return
  }

  try {
    const payload = jwt.verify(token, jwtSecret) as { id: string; role: string }
    req.user = payload
    next()
  } catch (_err) {
    res.status(401).json({ message: 'Prijava je istekla ili nije ispravna.' })
  }
}

export const requireAdmin = (req: AuthRequest, res: express.Response, next: express.NextFunction) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ message: 'Ova akcija je dozvoljena samo administratoru.' })
    return
  }

  next()
}

export const requireClient = (req: AuthRequest, res: express.Response, next: express.NextFunction) => {
  if (req.user?.role !== 'klijent_fizicko' && req.user?.role !== 'klijent_pravno') {
    res.status(403).json({ message: 'Korpa je dostupna samo klijentima.' })
    return
  }

  next()
}

export const requirePrinter = (req: AuthRequest, res: express.Response, next: express.NextFunction) => {
  if (req.user?.role !== 'stampar') {
    res.status(403).json({ message: 'Ova akcija je dozvoljena samo štampariji.' })
    return
  }

  next()
}

export const requireLegalClient = (req: AuthRequest, res: express.Response, next: express.NextFunction) => {
  if (req.user?.role !== 'klijent_pravno') {
    res.status(403).json({ message: 'Ova akcija je dozvoljena samo pravnom licu.' })
    return
  }

  next()
}
