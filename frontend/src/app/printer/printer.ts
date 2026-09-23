import { Component, OnInit, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import Invoice from '../models/invoice'
import { InvoiceService } from '../services/invoice.service'
import Category from '../models/category'
import Product from '../models/product'
import { CatalogService } from '../services/catalog.service'
import { PrinterProductData, PrinterService } from '../services/printer.service'
import Tender, { TenderItem } from '../models/tender'
import { TenderService } from '../services/tender.service'

@Component({
  selector: 'app-printer',
  imports: [FormsModule],
  templateUrl: './printer.html',
  styleUrl: './printer.css'
})
export class PrinterComponent implements OnInit {
  private router = inject(Router)
  private invoiceService = inject(InvoiceService)
  private catalogService = inject(CatalogService)
  private printerService = inject(PrinterService)
  private tenderService = inject(TenderService)

  invoices: Invoice[] = []
  categories: Category[] = []
  products: Product[] = []
  stockValues: Record<string, number> = {}
  stockMessages: Record<string, string> = {}
  stockMessageErrors: Record<string, boolean> = {}
  selectedProductForImages: Product | null = null
  mainImage: File | null = null
  additionalImages: File[] = []
  imageUploadMessage: string = ''
  imageUploadHasError: boolean = false
  importedProducts: Product[] = []
  importMessage: string = ''
  importHasError: boolean = false
  openTenders: Tender[] = []
  offerProductIds: Record<string, string> = {}
  offerAmounts: Record<string, number> = {}
  message: string = ''
  hasMessageError: boolean = false
  selectedCategory: string = ''
  product: PrinterProductData = new PrinterProductData()
  newProductMainImage: File | null = null
  newProductAdditionalImages: File[] = []

  ngOnInit(): void {
    this.loadInvoices()
    this.loadCategories()
    this.loadProducts()
    this.loadOpenTenders()
  }

  loadInvoices() {
    this.invoiceService.getPrinterInvoices().subscribe({
      next: (data) => (this.invoices = data),
      error: () => {
        this.message = 'Fakture trenutno nisu dostupne.'
        this.hasMessageError = true
      }
    })
  }

  loadCategories() {
    this.catalogService.getCategories().subscribe({
      next: (data) => (this.categories = data),
      error: () => {
        this.message = 'Kategorije trenutno nisu dostupne.'
        this.hasMessageError = true
      }
    })
  }

  loadProducts() {
    this.printerService.getProducts().subscribe({
      next: (data) => {
        this.products = data
        this.stockValues = Object.fromEntries(data.map((product) => [product._id, product.kolicinaNaLageru]))
      },
      error: () => {
        this.message = 'Proizvodi trenutno nisu dostupni.'
        this.hasMessageError = true
      }
    })
  }

  loadOpenTenders() {
    this.tenderService.getOpenTenders().subscribe({
      next: (data) => (this.openTenders = data),
      error: () => {
        this.message = 'Otvorene javne nabavke trenutno nisu dostupne.'
        this.hasMessageError = true
      }
    })
  }

  getMatchingProducts(item: TenderItem) {
    return this.products.filter(
      (product) =>
        product.aktivan &&
        this.matchesText(product.kategorija, item.kategorija) &&
        this.matchesText(product.potkategorija, item.potkategorija) &&
        product.kolicinaNaLageru >= item.kolicina &&
        product.uslugeStampe.some((service) => this.matchesText(service.tipStampe, item.tipStampe))
    )
  }

  private matchesText(firstValue: string, secondValue: string) {
    const first = this.normalizeText(firstValue)
    const second = this.normalizeText(secondValue)
    return first === second || first.includes(second) || second.includes(first)
  }

  private normalizeText(value: string) {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ')
  }

  submitOffer(tender: Tender) {
    const items = tender.stavke.map((item) => {
      const key = `${tender._id}-${item._id}`
      return { requestedItemId: item._id, productId: this.offerProductIds[key], amount: this.offerAmounts[key] }
    })

    if (items.some((item) => !item.productId || !Number.isFinite(item.amount) || item.amount < 0)) {
      this.message = 'Izaberite proizvod i unesite iznos za svaku traženu stavku.'
      this.hasMessageError = true
      return
    }

    this.tenderService.submitOffer(tender._id, items).subscribe({
      next: () => {
        this.message = 'Ponuda je poslata.'
        this.hasMessageError = false
        this.loadOpenTenders()
      },
      error: () => {
        this.message = 'Slanje ponude nije uspelo.'
        this.hasMessageError = true
      }
    })
  }

  getSubcategories() {
    return this.categories.find((category) => category.naziv === this.selectedCategory)?.potkategorije ?? []
  }

  changeCategory() {
    this.product.category = this.selectedCategory
    this.product.subcategory = ''
  }

  changeColors(value: string) {
    this.product.colors = value.split(',').map((color) => color.trim()).filter(Boolean)
  }

  createProduct() {
    this.product.category = this.selectedCategory
    const colors = this.product.colors

    if (!this.product.code || !this.product.name || !this.product.description || !this.product.category || !this.product.subcategory || colors.length === 0 || !this.newProductMainImage || this.newProductAdditionalImages.length > 3 || this.product.printServices.some((service) => !service.type || service.price < 0 || service.maxWidth < 1 || service.maxHeight < 1)) {
      this.message = 'Unesite sve podatke proizvoda.'
      this.hasMessageError = true
      return
    }

    this.printerService.createProduct(this.product, this.newProductMainImage, this.newProductAdditionalImages).subscribe({
      next: () => {
        this.message = 'Proizvod je dodat.'
        this.hasMessageError = false
        this.product = new PrinterProductData()
        this.selectedCategory = ''
        this.newProductMainImage = null
        this.newProductAdditionalImages = []
        this.loadProducts()
      },
      error: () => {
        this.message = 'Dodavanje proizvoda nije uspelo.'
        this.hasMessageError = true
      }
    })
  }

  addPrintService() {
    this.product.printServices.push({ type: '', price: 0, maxWidth: 1, maxHeight: 1 })
  }

  selectNewProductMainImage(event: Event) {
    const input = event.target as HTMLInputElement
    this.newProductMainImage = input.files?.[0] ?? null
  }

  selectNewProductAdditionalImages(event: Event) {
    const input = event.target as HTMLInputElement
    this.newProductAdditionalImages = Array.from(input.files ?? [])
  }

  removePrintService(index: number) {
    if (this.product.printServices.length > 1) {
      this.product.printServices.splice(index, 1)
    }
  }

  deactivateProduct(product: Product) {
    this.printerService.deactivateProduct(product._id).subscribe({
      next: () => {
        this.message = 'Proizvod je deaktiviran.'
        this.hasMessageError = false
        this.loadProducts()
      },
      error: () => {
        this.message = 'Deaktiviranje proizvoda nije uspelo.'
        this.hasMessageError = true
      }
    })
  }

  updateStock(product: Product) {
    const stock = this.stockValues[product._id]

    if (!Number.isInteger(stock) || stock < 0) {
      this.message = 'Lager mora biti ceo nenegativan broj.'
      this.hasMessageError = true
      return
    }

    this.printerService.updateStock(product._id, stock).subscribe({
      next: () => {
        this.message = 'Lager je izmenjen.'
        this.hasMessageError = false
        this.stockMessages[product._id] = 'Lager je sačuvan.'
        this.stockMessageErrors[product._id] = false
        this.loadProducts()
      },
      error: () => {
        this.message = 'Izmena lagera nije uspela.'
        this.hasMessageError = true
        this.stockMessages[product._id] = 'Izmena lagera nije uspela.'
        this.stockMessageErrors[product._id] = true
      }
    })
  }

  selectProductForImages(product: Product) {
    this.selectedProductForImages = product
    this.mainImage = null
    this.additionalImages = []
    this.imageUploadMessage = ''
    this.imageUploadHasError = false
  }

  selectMainImage(event: Event) {
    const input = event.target as HTMLInputElement
    this.mainImage = input.files?.[0] ?? null
  }

  selectAdditionalImages(event: Event) {
    const input = event.target as HTMLInputElement
    this.additionalImages = Array.from(input.files ?? [])
  }

  uploadProductImages() {
    if (!this.selectedProductForImages || (!this.mainImage && this.additionalImages.length === 0)) {
      this.message = 'Izaberite najmanje jednu sliku proizvoda.'
      this.hasMessageError = true
      return
    }

    if (this.additionalImages.length > 3) {
      this.message = 'Možete izabrati najviše tri dodatne slike.'
      this.hasMessageError = true
      return
    }

    this.printerService.uploadProductImages(this.selectedProductForImages._id, this.mainImage, this.additionalImages).subscribe({
      next: () => {
        this.message = 'Slike proizvoda su sačuvane.'
        this.hasMessageError = false
        this.mainImage = null
        this.additionalImages = []
        this.imageUploadMessage = 'Slike proizvoda su sačuvane.'
        this.imageUploadHasError = false
        this.loadProducts()
      },
      error: (error) => {
        this.message = error.error?.message ?? 'Otpremanje slika proizvoda nije uspelo.'
        this.hasMessageError = true
        this.imageUploadMessage = this.message
        this.imageUploadHasError = true
      }
    })
  }

  selectWarehouseFile(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]

    if (!file) {
      return
    }

    this.importedProducts = []
    this.importMessage = ''
    this.importHasError = false
    this.printerService.previewWarehouseImport(file).subscribe({
      next: (result) => {
        this.importedProducts = result.products
        this.importMessage = `Fajl je proveren. Spremno za uvoz: ${result.products.length} proizvoda.`
        this.importHasError = false
      },
      error: (error) => {
        this.importMessage = error.error?.message ?? 'Provera JSON fajla nije uspela.'
        this.importHasError = true
      }
    })
  }

  confirmWarehouseImport() {
    if (this.importedProducts.length === 0) {
      this.importMessage = 'Prvo izaberite ispravan JSON fajl.'
      this.importHasError = true
      return
    }

    this.printerService.confirmWarehouseImport(this.importedProducts).subscribe({
      next: (result) => {
        this.importMessage = result.message
        this.importHasError = false
        this.importedProducts = []
        this.loadProducts()
      },
      error: (error) => {
        this.importMessage = error.error?.message ?? 'Uvoz lagera nije uspeo.'
        this.importHasError = true
      }
    })
  }

  startPrinting(invoice: Invoice) {
    this.updateStatus(invoice, 'u_stampi')
  }

  markAsDelivered(invoice: Invoice) {
    this.updateStatus(invoice, 'isporuceno')
  }

  private updateStatus(invoice: Invoice, status: string) {
    this.invoiceService.updatePrinterStatus(invoice._id, status).subscribe({
      next: () => {
        this.message = 'Status fakture je izmenjen.'
        this.hasMessageError = false
        this.loadInvoices()
      },
      error: () => {
        this.message = 'Promena statusa nije uspela.'
        this.hasMessageError = true
      }
    })
  }

  logout() {
    localStorage.clear()
    this.router.navigate([''])
  }
}
