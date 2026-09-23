import { Component, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router, RouterLink } from '@angular/router'
import { UserService } from '../services/user.service'
import { TenderService } from '../services/tender.service'

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {
  private userService = inject(UserService)
  private router = inject(Router)
  private tenderService = inject(TenderService)

  username: string = ''
  password: string = ''
  error: string = ''
  message: string = ''

  login() {
    if (this.username === '' || this.password === '') {
      this.error = 'Unesite korisničko ime i lozinku.'
      this.message = ''
      return
    }

    this.error = ''
    this.message = ''
    this.userService.login(this.username, this.password).subscribe({
      next: (odgovor) => {
        if (!odgovor) {
          this.error = 'Pogrešno korisničko ime ili lozinka.'
          return
        }

        const user = odgovor.user
        localStorage.setItem('ulogovan', user.korisnickoIme)
        localStorage.setItem('ulogovaniKorisnik', JSON.stringify(user))
        localStorage.setItem('token', odgovor.token)
        if (user.uloga === 'klijent_pravno') {
          this.tenderService.getClientTenders().subscribe({
            next: () => this.router.navigate(['/home']),
            error: () => this.router.navigate(['/home'])
          })
          return
        }

        this.router.navigate([user.uloga === 'stampar' ? '/printer' : '/home'])
      },
      error: () => {
        this.error = 'Server trenutno nije dostupan.'
      }
    })
  }
}
