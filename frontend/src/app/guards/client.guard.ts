import { inject } from '@angular/core'
import { CanActivateFn, Router } from '@angular/router'
import User from '../models/user'

export const clientGuard: CanActivateFn = () => {
  const router = inject(Router)
  const storedUser = localStorage.getItem('ulogovaniKorisnik')
  const token = localStorage.getItem('token')

  if (!storedUser || !token) {
    return router.createUrlTree(['/login'])
  }

  try {
    const user: User = JSON.parse(storedUser)
    if (user.uloga === 'klijent_fizicko' || user.uloga === 'klijent_pravno') {
      return true
    }
  } catch {
    localStorage.clear()
  }

  return router.createUrlTree(['/home'])
}
