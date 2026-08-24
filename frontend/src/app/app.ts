import { Component } from '@angular/core'
import { Router, RouterLink, RouterOutlet } from '@angular/router'


@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  constructor(private router: Router) {}

  get userRole() {
    const storedUser = localStorage.getItem('ulogovaniKorisnik')

    if (!storedUser || !localStorage.getItem('token')) {
      return ''
    }

    try {
      return JSON.parse(storedUser).uloga ?? ''
    } catch {
      return ''
    }
  }

  get isLoggedIn() {
    return Boolean(this.userRole)
  }

  logout() {
    localStorage.clear()
    this.router.navigate(['/'])
  }
}
