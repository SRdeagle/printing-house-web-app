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
  tenderItems: TenderItem[] = []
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

  addTenderItem() {
    this.item.kategorija = this.selectedCategory

    if (!this.item.naziv || !this.item.kategorija || !this.item.potkategorija || !this.item.tipStampe || this.item.kolicina < 1) {
      this.message = 'Unesite sve obavezne podatke stavke.'
      this.hasMessageError = true
      return
    }

    this.tenderItems.push({ ...this.item })
    this.item = new TenderItem()
    this.selectedCategory = ''
    this.message = 'Stavka je dodata u javnu nabavku.'
    this.hasMessageError = false
  }

  removeTenderItem(index: number) {
    this.tenderItems.splice(index, 1)
  }

  createTender() {
    if (this.tenderItems.length === 0) {
      this.message = 'Dodajte najmanje jednu stavku u javnu nabavku.'
      this.hasMessageError = true
      return
    }

    const tenderItems = this.tenderItems.map((item) => ({
      name: item.naziv,
      category: item.kategorija,
      subcategory: item.potkategorija,
      color: item.boja,
      printType: item.tipStampe,
      quantity: item.kolicina,
      textForPrint: item.tekstZaStampu
    }))

    this.tenderService.createTender(tenderItems).subscribe({
      next: () => {
        this.message = 'Javna nabavka je objavljena.'
        this.hasMessageError = false
        this.tenderItems = []
        this.selectedCategory = ''
        this.loadTenders()
      },
      error: (error: HttpErrorResponse) => {
        this.message = error.error?.message ?? 'Objavljivanje javne nabavke nije uspelo.'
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
