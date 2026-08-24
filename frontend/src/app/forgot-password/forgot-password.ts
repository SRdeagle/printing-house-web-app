import { Component, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { RouterLink } from '@angular/router'
import { UserService } from '../services/user.service'

@Component({
  selector: 'app-forgot-password',
  imports: [FormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css'
})
export class ForgotPasswordComponent {
  private userService = inject(UserService)

  identifier: string = ''
  message: string = ''
  hasError: boolean = false

  submitRequest() {
    this.userService.requestPasswordReset(this.identifier).subscribe({
      next: (data) => {
        this.message = data.message
        this.hasError = false
      },
      error: (error) => {
        this.message = error.error?.message ?? 'Zahtev za promenu lozinke nije uspeo.'
        this.hasError = true
      }
    })
  }
}
