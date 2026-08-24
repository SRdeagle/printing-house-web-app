import { Component, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { UserService } from '../services/user.service'

@Component({
  selector: 'app-admin-login',
  imports: [FormsModule],
  templateUrl: './admin-login.html',
  styleUrl: './admin-login.css'
})
export class AdminLoginComponent {
  private router = inject(Router)
  private userService = inject(UserService)

  username: string = ''
  password: string = ''
  error: string = ''

  login() {
    if (!this.username || !this.password) {
      this.error = 'Unesite korisničko ime i lozinku.'
      return
    }

    this.userService.adminLogin(this.username, this.password).subscribe({
      next: (response) => {
        if (!response) {
          this.error = 'Pogrešno administratorsko korisničko ime ili lozinka.'
          return
        }

        localStorage.setItem('ulogovan', response.user.korisnickoIme)
        localStorage.setItem('ulogovaniKorisnik', JSON.stringify(response.user))
        localStorage.setItem('token', response.token)
        this.router.navigate(['/admin'])
      },
      error: () => (this.error = 'Server trenutno nije dostupan.')
    })
  }
}
