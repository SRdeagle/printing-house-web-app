import { inject } from '@angular/core'
import { CanActivateFn, Router } from '@angular/router'
import User from '../models/user'

export const adminGuard: CanActivateFn = () => {
  const router = inject(Router)
  const storedUser = localStorage.getItem('ulogovaniKorisnik')
  const token = localStorage.getItem('token')

  if (!storedUser || !token) {
    return router.createUrlTree(['/admin-login'])
  }

  try {
    const user: User = JSON.parse(storedUser)

    if (user.uloga === 'admin') {
      return true
    }
  } catch {
    localStorage.clear()
  }

  return router.createUrlTree(['/admin-login'])
}
