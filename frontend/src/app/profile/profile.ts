import { Component, OnInit, inject } from '@angular/core'
import { DatePipe } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { UserService } from '../services/user.service'
import Invoice from '../models/invoice'
import { InvoiceService } from '../services/invoice.service'

@Component({
  selector: 'app-profile',
  imports: [FormsModule, DatePipe],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class ProfileComponent implements OnInit {
  private userService = inject(UserService)
  private invoiceService = inject(InvoiceService)

  username: string = ''
  firstName: string = ''
  lastName: string = ''
  phone: string = ''
  email: string = ''
  currentPassword: string = ''
  newPassword: string = ''
  message: string = ''
  hasMessageError: boolean = false
  profileImageUrl: string = ''
  selectedImage: File | null = null
  userRole: string = ''
  invoices: Invoice[] = []
  invoiceSortField: 'date' | 'printer' | 'amount' = 'date'
  invoiceSortDirection: 1 | -1 = -1

  ngOnInit(): void {
    this.userService.getProfile().subscribe({
      next: (user) => {
        this.username = user.korisnickoIme
        this.firstName = user.ime
        this.lastName = user.prezime
        this.phone = user.telefon
        this.email = user.email
        this.userRole = user.uloga
        this.profileImageUrl = this.getImageUrl(user.profilnaSlika)
        if (user.uloga === 'klijent_fizicko' || user.uloga === 'klijent_pravno') {
          this.loadInvoices()
        }
      },
      error: () => {
        this.message = 'Profil trenutno nije dostupan.'
        this.hasMessageError = true
      }
    })
  }

  updateProfile() {
    this.userService.updateProfile(this.firstName, this.lastName, this.phone, this.email).subscribe({
      next: (user) => {
        localStorage.setItem('ulogovaniKorisnik', JSON.stringify(user))
        this.message = 'Podaci profila su sačuvani.'
        this.hasMessageError = false
      },
      error: () => {
        this.message = 'Izmena profila nije uspela.'
        this.hasMessageError = true
      }
    })
  }

  changePassword() {
    this.userService.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: (data) => {
        this.message = data.message
        this.hasMessageError = false
        this.currentPassword = ''
        this.newPassword = ''
      },
      error: () => {
        this.message = 'Promena lozinke nije uspela.'
        this.hasMessageError = true
      }
    })
  }

  selectImage(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]

    if (!file) {
      return
    }

    if (!['image/jpeg', 'image/png', 'image/gif'].includes(file.type)) {
      this.message = 'Dozvoljene su samo JPG, PNG i GIF slike.'
      this.hasMessageError = true
      input.value = ''
      return
    }

    this.selectedImage = file
    this.profileImageUrl = URL.createObjectURL(file)
  }

  uploadProfileImage() {
    if (!this.selectedImage) {
      this.message = 'Izaberite sliku za profil.'
      this.hasMessageError = true
      return
    }

    this.userService.uploadProfileImage(this.selectedImage).subscribe({
      next: (user) => {
        localStorage.setItem('ulogovaniKorisnik', JSON.stringify(user))
        this.profileImageUrl = this.getImageUrl(user.profilnaSlika)
        this.selectedImage = null
        this.message = 'Profilna slika je sačuvana.'
        this.hasMessageError = false
      },
      error: (error) => {
        this.message = error.error?.message ?? 'Otpremanje profilne slike nije uspelo.'
        this.hasMessageError = true
      }
    })
  }

  loadInvoices() {
    this.invoiceService.getClientInvoices().subscribe({
      next: (invoices) => (this.invoices = invoices),
      error: () => {
        this.message = 'Narudžbine trenutno nisu dostupne.'
        this.hasMessageError = true
      }
    })
  }

  setInvoiceSort(field: 'date' | 'printer' | 'amount') {
    if (this.invoiceSortField === field) {
      this.invoiceSortDirection = this.invoiceSortDirection === 1 ? -1 : 1
      return
    }

    this.invoiceSortField = field
    this.invoiceSortDirection = field === 'date' ? -1 : 1
  }

  getSortedInvoices() {
    return [...this.invoices].sort((first, second) => {
      if (this.invoiceSortField === 'date') {
        return (new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime()) * this.invoiceSortDirection
      }

      if (this.invoiceSortField === 'amount') {
        return (first.ukupanIznos - second.ukupanIznos) * this.invoiceSortDirection
      }

      return first.stamparija.institucija.naziv.localeCompare(second.stamparija.institucija.naziv, 'sr') * this.invoiceSortDirection
    })
  }

  getInvoiceSortIndicator(field: 'date' | 'printer' | 'amount') {
    return this.invoiceSortField === field ? (this.invoiceSortDirection === 1 ? ' ↑' : ' ↓') : ''
  }

  cancelInvoice(invoice: Invoice) {
    this.invoiceService.cancelInvoice(invoice._id).subscribe({
      next: () => this.loadInvoices(),
      error: (error) => {
        this.message = error.error?.message ?? 'Otkazivanje narudžbine nije uspelo.'
        this.hasMessageError = true
      }
    })
  }

  private getImageUrl(path: string) {
    return path ? `http://localhost:4000${path}` : ''
  }
}
