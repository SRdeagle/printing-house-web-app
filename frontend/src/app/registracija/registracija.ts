import { Component, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { RegistrationData, UserService } from '../services/user.service'

@Component({
  selector: 'app-registracija',
  imports: [FormsModule],
  templateUrl: './registracija.html',
  styleUrl: './registracija.css'
})
export class RegistracijaComponent {
  private userService = inject(UserService)

  username: string = ''
  password: string = ''
  ime: string = ''
  prezime: string = ''
  telefon: string = ''
  email: string = ''
  role: string = 'klijent_fizicko'
  institutionName: string = ''
  institutionAddress: string = ''
  institutionCity: string = ''
  registrationNumber: string = ''
  taxNumber: string = ''
  selectedProfileImage: File | null = null
  error: string = ''
  message: string = ''

  registrujSe() {
    if (!this.username || !this.password || !this.ime || !this.prezime || !this.telefon || !this.email || (this.requiresInstitution() && (!this.institutionName || !this.institutionAddress || !this.institutionCity || !this.registrationNumber || !this.taxNumber))) {
      this.error = 'Unesite sve podatke.'
      this.message = ''
      return
    }

    this.error = ''
    this.message = ''
    const registration: RegistrationData = {
      username: this.username,
      password: this.password,
      ime: this.ime,
      prezime: this.prezime,
      telefon: this.telefon,
      email: this.email,
      role: this.role
    }

    if (this.requiresInstitution()) {
      registration.institution = {
        name: this.institutionName,
        address: this.institutionAddress,
        city: this.institutionCity,
        registrationNumber: this.registrationNumber,
        taxNumber: this.taxNumber
      }
    }

    this.userService
      .register(registration, this.selectedProfileImage)
      .subscribe({
        next: (data) => {
          if (data.message.startsWith('Zahtev')) {
            this.message = data.message
          } else {
            this.error = data.message
          }
        },
        error: () => {
          this.error = 'Server trenutno nije dostupan.'
        }
      })
  }

  requiresInstitution() {
    return this.role === 'klijent_pravno' || this.role === 'stampar'
  }

  selectProfileImage(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0] ?? null

    if (file && !['image/jpeg', 'image/png', 'image/gif'].includes(file.type)) {
      this.selectedProfileImage = null
      input.value = ''
      this.error = 'Dozvoljene su samo JPG, PNG i GIF slike.'
      return
    }

    this.selectedProfileImage = file
    this.error = ''
  }
}
