import { Component, OnInit, inject } from '@angular/core'
import { DatePipe } from '@angular/common'
import { FormsModule } from '@angular/forms'
import Invoice from '../models/invoice'
import { InvoiceService } from '../services/invoice.service'
import { RatingService } from '../services/rating.service'
import { ActivatedRoute } from '@angular/router'

interface ArchiveItem {
  invoice: Invoice
  item: Invoice['stavke'][number]
}

@Component({
  selector: 'app-invoices',
  imports: [DatePipe, FormsModule],
  templateUrl: './invoices.html',
  styleUrl: './invoices.css'
})
export class InvoicesComponent implements OnInit {
  private invoiceService = inject(InvoiceService)
  private ratingService = inject(RatingService)
  private route = inject(ActivatedRoute)

  invoices: Invoice[] = []
  error: string = ''
  selectedInvoice: Invoice | null = null
  selectedItemId: string = ''
  selectedProductId: string = ''
  vote: string = 'like'
  comment: string = ''
  ratedItemIds: Set<string> = new Set()
  sortField: 'date' | 'product' | 'quantity' | 'printer' | 'amount' = 'date'
  sortDirection: 1 | -1 = -1
  archiveOnly: boolean = false

  ngOnInit(): void {
    this.archiveOnly = this.route.snapshot.routeConfig?.path === 'archive'
    this.loadInvoices()
  }

  loadInvoices() {
    this.invoiceService.getClientInvoices().subscribe({
      next: (data) => {
        this.invoices = data
        this.ratedItemIds.clear()

        for (const invoice of data.filter((item) => item.status === 'primljeno')) {
          this.ratingService.getRatedInvoiceItemIds(invoice._id).subscribe({
            next: (result) => result.ratedItemIds.forEach((itemId) => this.ratedItemIds.add(itemId))
          })
        }
      },
      error: () => (this.error = 'Fakture trenutno nisu dostupne.')
    })
  }

  cancelInvoice(invoice: Invoice) {
    this.invoiceService.cancelInvoice(invoice._id).subscribe({
      next: () => this.loadInvoices(),
      error: (error) => (this.error = error.error?.message ?? 'Otkazivanje fakture nije uspelo.')
    })
  }

  confirmReceipt(invoice: Invoice) {
    this.updateStatus(invoice, 'primljeno')
  }

  downloadInvoicePdf(invoice: Invoice) {
    this.invoiceService.downloadInvoicePdf(invoice._id).subscribe({
      next: (file) => {
        const fileUrl = URL.createObjectURL(file)
        const link = document.createElement('a')
        link.href = fileUrl
        link.download = `faktura-${invoice.brojFakture}.pdf`
        link.click()
        URL.revokeObjectURL(fileUrl)
      },
      error: () => (this.error = 'Preuzimanje PDF fakture nije uspelo.')
    })
  }

  private updateStatus(invoice: Invoice, status: string) {
    this.invoiceService.updateClientStatus(invoice._id, status).subscribe({
      next: () => this.loadInvoices(),
      error: () => (this.error = 'Promena statusa nije uspela.')
    })
  }

  selectItemForRating(invoice: Invoice, itemId: string, productId: string) {
    this.selectedInvoice = invoice
    this.selectedItemId = itemId
    this.selectedProductId = productId
    this.vote = 'like'
    this.comment = ''
  }

  isItemRated(itemId: string) {
    return this.ratedItemIds.has(itemId)
  }

  setSort(field: 'date' | 'product' | 'quantity' | 'printer' | 'amount') {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 1 ? -1 : 1
      return
    }

    this.sortField = field
    this.sortDirection = field === 'date' ? -1 : 1
  }

  getSortedInvoices() {
    return [...this.invoices].sort((first, second) => {
      const firstValue = this.getSortValue(first)
      const secondValue = this.getSortValue(second)

      if (typeof firstValue === 'number' && typeof secondValue === 'number') {
        return (firstValue - secondValue) * this.sortDirection
      }

      return String(firstValue).localeCompare(String(secondValue), 'sr') * this.sortDirection
    })
  }

  getSortedArchiveItems(): ArchiveItem[] {
    const archiveItems = this.invoices
      .filter((invoice) => invoice.status === 'isporuceno' || invoice.status === 'primljeno')
      .flatMap((invoice) => invoice.stavke.map((item) => ({ invoice, item })))

    return archiveItems.sort((first, second) => {
      const firstValue = this.getArchiveSortValue(first)
      const secondValue = this.getArchiveSortValue(second)

      if (typeof firstValue === 'number' && typeof secondValue === 'number') {
        return (firstValue - secondValue) * this.sortDirection
      }

      return String(firstValue).localeCompare(String(secondValue), 'sr') * this.sortDirection
    })
  }

  getSortIndicator(field: 'date' | 'product' | 'quantity' | 'printer' | 'amount') {
    if (this.sortField !== field) {
      return ''
    }

    return this.sortDirection === 1 ? ' ↑' : ' ↓'
  }

  getTotalQuantity(invoice: Invoice) {
    return invoice.stavke.reduce((total, item) => total + item.kolicina, 0)
  }

  private getSortValue(invoice: Invoice): string | number {
    if (this.sortField === 'date') {
      return new Date(invoice.createdAt).getTime()
    }

    if (this.sortField === 'product') {
      return invoice.stavke.map((item) => item.nazivProizvoda).sort().join(', ')
    }

    if (this.sortField === 'quantity') {
      return this.getTotalQuantity(invoice)
    }

    if (this.sortField === 'amount') {
      return invoice.ukupanIznos
    }

    return invoice.stamparija.institucija.naziv
  }

  private getArchiveSortValue(archiveItem: ArchiveItem): string | number {
    if (this.sortField === 'date') {
      return new Date(archiveItem.invoice.createdAt).getTime()
    }

    if (this.sortField === 'product') {
      return archiveItem.item.nazivProizvoda
    }

    if (this.sortField === 'quantity') {
      return archiveItem.item.kolicina
    }

    if (this.sortField === 'amount') {
      return archiveItem.item.ukupanIznos
    }

    return archiveItem.invoice.stamparija.institucija.naziv
  }

  getStatusLabel(status: string) {
    const statusLabels: Record<string, string> = {
      naruceno: 'Naručeno',
      placeno: 'Plaćeno',
      u_stampi: 'U štampi',
      isporuceno: 'Isporučeno',
      primljeno: 'Primljeno',
      otkazano: 'Otkazano'
    }

    return statusLabels[status] ?? status
  }

  createRating() {
    if (!this.selectedInvoice || !this.comment.trim()) {
      this.error = 'Unesite komentar uz ocenu.'
      return
    }

    this.ratingService
      .createRating(this.selectedInvoice._id, this.selectedItemId, this.selectedProductId, this.vote, this.comment)
      .subscribe({
        next: () => {
          this.ratedItemIds.add(this.selectedItemId)
          this.selectedInvoice = null
          this.comment = ''
          this.error = ''
        },
        error: () => (this.error = 'Ocena nije sačuvana. Proizvod je možda već ocenjen.')
      })
  }
}
