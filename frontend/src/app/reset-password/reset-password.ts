import { Component, OnInit, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, RouterLink } from '@angular/router'
import { UserService } from '../services/user.service'

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule, RouterLink],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.css'
})
export class ResetPasswordComponent implements OnInit {
  private route = inject(ActivatedRoute)
  private userService = inject(UserService)

  token: string = ''
  password: string = ''
  confirmPassword: string = ''
  message: string = ''
  hasError: boolean = false

  ngOnInit() {
    this.token = this.route.snapshot.queryParamMap.get('token') ?? ''
  }

  submitPassword() {
    if (!this.token || this.password !== this.confirmPassword) {
      this.message = 'Link nije ispravan ili se lozinke ne podudaraju.'
      this.hasError = true
      return
    }

    this.userService.resetPassword(this.token, this.password).subscribe({
      next: (data) => {
        this.message = data.message
        this.hasError = false
        this.password = ''
        this.confirmPassword = ''
      },
      error: (error) => {
        this.message = error.error?.message ?? 'Promena lozinke nije uspela.'
        this.hasError = true
      }
    })
  }
}
