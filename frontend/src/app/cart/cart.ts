import { Component, OnInit, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import Cart, { CartItem } from '../models/cart'
import { CartService } from '../services/cart.service'
import { InvoiceService } from '../services/invoice.service'
import { TenderService } from '../services/tender.service'

interface PrinterCartGroup {
  printerId: string
  printerName: string
  items: CartItem[]
}

@Component({
  selector: 'app-cart',
  imports: [FormsModule],
  templateUrl: './cart.html',
  styleUrl: './cart.css'
})
export class CartComponent implements OnInit {
  private cartService = inject(CartService)
  private invoiceService = inject(InvoiceService)
  private tenderService = inject(TenderService)
  private router = inject(Router)

  cart: Cart = new Cart()
  error: string = ''
  creatingInvoice: boolean = false
  cardType: string = 'visa'
  cardNumber: string = ''
  cvc: string = ''
  expiry: string = ''

  get isLegalClient() {
    const storedUser = localStorage.getItem('ulogovaniKorisnik')

    if (!storedUser) {
      return false
    }

    try {
      return JSON.parse(storedUser).uloga === 'klijent_pravno'
    } catch {
      return false
    }
  }

  ngOnInit(): void {
    this.loadCart()
  }

  loadCart() {
    this.cartService.getCart().subscribe({
      next: (data) => (this.cart = data),
      error: () => (this.error = 'Korpa trenutno nije dostupna.')
    })
  }

  updateQuantity(item: CartItem) {
    this.cartService.updateItemQuantity(item._id, item.kolicina).subscribe({
      next: (data) => (this.cart = data),
      error: () => {
        this.error = 'Količina nije izmenjena.'
        this.loadCart()
      }
    })
  }

  removeItem(item: CartItem) {
    this.cartService.removeItem(item._id).subscribe({
      next: (data) => (this.cart = data),
      error: () => (this.error = 'Stavka nije obrisana.')
    })
  }

  createInvoice() {
    this.creatingInvoice = true
    this.error = ''

    if (this.isLegalClient) {
      this.tenderService.createTendersFromCart().subscribe({
        next: () => this.router.navigate(['/tenders']),
        error: (error) => {
          this.error = error.error?.message ?? 'Kreiranje javnih nabavki nije uspelo.'
          this.creatingInvoice = false
        }
      })
      return
    }

    this.invoiceService.createFromCart({
      cardType: this.cardType,
      cardNumber: this.cardNumber,
      cvc: this.cvc,
      expiry: this.expiry
    }).subscribe({
      next: () => this.router.navigate(['/invoices']),
      error: (error) => {
        this.error = error.error?.message ?? 'Plaćanje i kreiranje fakture nisu uspeli.'
        this.creatingInvoice = false
      }
    })
  }

  getItemTotal(item: CartItem) {
    return (item.jedinicnaCena + item.uslugaStampe.dodatnaCenaPoKomadu) * item.kolicina
  }

  getCartTotal() {
    return this.cart.stavke.reduce((total, item) => total + this.getItemTotal(item), 0)
  }

  getPrinterGroups(): PrinterCartGroup[] {
    const groups = new Map<string, PrinterCartGroup>()

    for (const item of this.cart.stavke) {
      const printerId = typeof item.stamparija === 'string' ? item.stamparija : item.stamparija._id
      const printerName = typeof item.stamparija === 'string' ? 'Štamparija' : item.stamparija.institucija?.naziv || 'Štamparija'
      const group = groups.get(printerId)

      if (group) {
        group.items.push(item)
      } else {
        groups.set(printerId, { printerId, printerName, items: [item] })
      }
    }

    return [...groups.values()]
  }

  getGroupTotal(items: CartItem[]) {
    return items.reduce((total, item) => total + this.getItemTotal(item), 0)
  }
}
