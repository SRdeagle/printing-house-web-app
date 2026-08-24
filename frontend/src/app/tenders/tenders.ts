import { Component, OnInit, inject } from '@angular/core'
import { DatePipe } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { HttpErrorResponse } from '@angular/common/http'
import Category from '../models/category'
import Tender, { TenderItem } from '../models/tender'
import { CatalogService } from '../services/catalog.service'
import { TenderService } from '../services/tender.service'

@Component({
  selector: 'app-tenders',
  imports: [DatePipe, FormsModule],
  templateUrl: './tenders.html',
  styleUrl: './tenders.css'
})
export class TendersComponent implements OnInit {
  private catalogService = inject(CatalogService)
  private tenderService = inject(TenderService)

  categories: Category[] = []
  tenders: Tender[] = []
  item: TenderItem = new TenderItem()
  selectedCategory: string = ''
  message: string = ''
  hasMessageError: boolean = false

  ngOnInit(): void {
    this.catalogService.getCategories().subscribe({ next: (data) => (this.categories = data) })
    this.loadTenders()
  }

  loadTenders() {
    this.tenderService.getClientTenders().subscribe({
      next: (data) => (this.tenders = data),
      error: () => {
        this.message = 'Javne nabavke trenutno nisu dostupne.'
        this.hasMessageError = true
      }
    })
  }

  getSubcategories() {
    return this.categories.find((category) => category.naziv === this.selectedCategory)?.potkategorije ?? []
  }

  changeCategory() {
    this.item.kategorija = this.selectedCategory
    this.item.potkategorija = ''
  }

  createTender() {
    this.item.kategorija = this.selectedCategory

    if (!this.item.naziv || !this.item.kategorija || !this.item.potkategorija || !this.item.tipStampe || this.item.kolicina < 1) {
      this.message = 'Unesite sve obavezne podatke nabavke.'
      this.hasMessageError = true
      return
    }

    const tenderItem = {
      name: this.item.naziv,
      category: this.item.kategorija,
      subcategory: this.item.potkategorija,
      color: this.item.boja,
      printType: this.item.tipStampe,
      quantity: this.item.kolicina,
      textForPrint: this.item.tekstZaStampu
    }

    this.tenderService.createTender(tenderItem).subscribe({
      next: () => {
        this.message = 'Javna nabavka je objavljena.'
        this.hasMessageError = false
        this.item = new TenderItem()
        this.selectedCategory = ''
        this.loadTenders()
      },
      error: (error: HttpErrorResponse) => {
        this.message = error.error?.message ?? 'Objavljivanje javne nabavke nije uspelo.'
        this.hasMessageError = true
      }
    })
  }

  canSelectOffer(tender: Tender) {
    return tender.status === 'otvorena' && new Date(tender.zatvaraSe) <= new Date()
  }

  selectOffer(tender: Tender, offerId: string) {
    this.tenderService.selectOffer(tender._id, offerId).subscribe({
      next: () => {
        this.message = 'Ponuda je izabrana i faktura je kreirana.'
        this.hasMessageError = false
        this.loadTenders()
      },
      error: () => {
        this.message = 'Izbor ponude nije uspeo.'
        this.hasMessageError = true
      }
    })
  }

  downloadOfferReport(tender: Tender) {
    this.tenderService.downloadOfferReport(tender._id).subscribe({
      next: (file) => {
        const fileUrl = URL.createObjectURL(file)
        const link = document.createElement('a')
        link.href = fileUrl
        link.download = `izvestaj-${tender.identifikator}.pdf`
        link.click()
        URL.revokeObjectURL(fileUrl)
      },
      error: () => {
        this.message = 'Preuzimanje PDF izveštaja nije uspelo.'
        this.hasMessageError = true
      }
    })
  }
}
