import { inject } from '@angular/core'
import { CanActivateFn, Router } from '@angular/router'

export const authGuard: CanActivateFn = () => {
  const router = inject(Router)
  const user = localStorage.getItem('ulogovaniKorisnik')
  const token = localStorage.getItem('token')

  return user && token ? true : router.createUrlTree(['/'])
}
