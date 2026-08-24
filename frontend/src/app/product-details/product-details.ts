import { Location } from '@angular/common'
import { Component, OnInit, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import Product from '../models/product'
import { CatalogService } from '../services/catalog.service'
import { CartService } from '../services/cart.service'
import Rating from '../models/rating'
import { RatingService } from '../services/rating.service'

@Component({
  selector: 'app-product-details',
  imports: [FormsModule, RouterLink],
  templateUrl: './product-details.html',
  styleUrl: './product-details.css'
})
export class ProductDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute)
  private router = inject(Router)
  private location = inject(Location)
  private catalogService = inject(CatalogService)
  private cartService = inject(CartService)
  private ratingService = inject(RatingService)
  private sanitizer = inject(DomSanitizer)

  product: Product = new Product()
  error: string = ''
  message: string = ''
  hasMessageError: boolean = false
  selectedColor: string = ''
  selectedPrintServiceId: string = ''
  quantity: number = 1
  textForPrint: string = ''
  ratings: Rating[] = []
  selectedImageUrl: string = ''
  selectedDesignFile: File | null = null
  designPreviewUrl: string = ''

  get canAddToCart() {
    const storedUser = localStorage.getItem('ulogovaniKorisnik')

    if (!storedUser || !localStorage.getItem('token')) {
      return false
    }

    try {
      const user = JSON.parse(storedUser)
      return user.uloga === 'klijent_fizicko' || user.uloga === 'klijent_pravno'
    } catch {
      return false
    }
  }

  get mapUrl(): SafeResourceUrl | null {
    const institution = this.product.stamparija.institucija
    const location = [institution.adresa, institution.grad].filter(Boolean).join(', ')

    if (!location) {
      return null
    }

    return this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.google.com/maps?q=${encodeURIComponent(location)}&output=embed`)
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')

    if (!id) {
      this.router.navigate(['/home'])
      return
    }

    this.catalogService.getProduct(id).subscribe({
      next: (data) => {
        this.product = data
        this.selectedColor = data.dostupneBoje[0] ?? ''
        this.selectedPrintServiceId = data.uslugeStampe[0]?.idUsluge ?? ''
        this.restoreSelectedImage()
        this.loadRatings(data._id)
      },
      error: () => (this.error = 'Proizvod nije pronađen.')
    })
  }

  loadRatings(productId: string) {
    this.ratingService.getProductRatings(productId).subscribe({
      next: (data) => (this.ratings = data),
      error: () => (this.ratings = [])
    })
  }

  addToCart() {
    if (this.quantity < 1 || this.quantity > this.product.kolicinaNaLageru) {
      this.message = 'Nema dovoljno proizvoda trenutno na stanju.'
      this.hasMessageError = true
      return
    }

    if (this.selectedDesignFile) {
      this.cartService.uploadPrintDesign(this.selectedDesignFile).subscribe({
        next: (data) => this.addItemToCart(data.imagePath),
        error: (error) => {
          this.message = error.error?.message ?? 'Otpremanje fajla za štampu nije uspelo.'
          this.hasMessageError = true
        }
      })
      return
    }

    this.addItemToCart()
  }

  selectDesignFile(event: Event) {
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

    this.textForPrint = ''
    this.selectedDesignFile = file
    this.clearDesignPreview()
    this.designPreviewUrl = URL.createObjectURL(file)
  }

  changeTextForPrint() {
    if (!this.textForPrint.trim()) {
      return
    }

    this.selectedDesignFile = null
    this.clearDesignPreview()
  }

  resetCustomization() {
    this.selectedColor = this.product.dostupneBoje[0] ?? ''
    this.selectedPrintServiceId = this.product.uslugeStampe[0]?.idUsluge ?? ''
    this.quantity = 1
    this.textForPrint = ''
    this.selectedDesignFile = null
    this.clearDesignPreview()
    this.message = ''
    this.hasMessageError = false
  }

  goBack() {
    this.location.back()
  }

  private clearDesignPreview() {
    if (this.designPreviewUrl) {
      URL.revokeObjectURL(this.designPreviewUrl)
    }

    this.designPreviewUrl = ''
  }

  private addItemToCart(designImagePath: string = '') {
    this.cartService
      .addItem(this.product._id, this.quantity, this.selectedColor, this.selectedPrintServiceId, this.textForPrint, designImagePath)
      .subscribe({
        next: () => {
          this.message = 'Proizvod je dodat u korpu.'
          this.hasMessageError = false
        },
        error: (error) => {
          this.message = error.error?.message ?? 'Dodavanje proizvoda u korpu nije uspelo.'
          this.hasMessageError = true
        }
      })
  }

  selectImage(path: string) {
    this.selectedImageUrl = this.getImageUrl(path)
    document.cookie = `selected-product-image-${this.product._id}=${encodeURIComponent(path)}; max-age=${60 * 60 * 24 * 30}; path=/; SameSite=Lax`
  }

  getLikeCount() {
    return this.ratings.filter((rating) => rating.glas === 'like').length
  }

  getDislikeCount() {
    return this.ratings.filter((rating) => rating.glas === 'dislike').length
  }

  getRecentRatings() {
    return this.ratings.slice(0, 5)
  }

  isCurrentUserRating(rating: Rating) {
    const storedUser = localStorage.getItem('ulogovaniKorisnik')

    if (!storedUser) {
      return false
    }

    try {
      return JSON.parse(storedUser).korisnickoIme === rating.klijent.korisnickoIme
    } catch {
      return false
    }
  }

  private restoreSelectedImage() {
    const availableImages = [this.product.slikaUrl, ...this.product.dodatneSlike].filter(Boolean)
    const savedImage = this.getCookie(`selected-product-image-${this.product._id}`)

    if (savedImage && availableImages.includes(savedImage)) {
      this.selectedImageUrl = this.getImageUrl(savedImage)
      return
    }

    this.selectedImageUrl = this.product.slikaUrl ? this.getImageUrl(this.product.slikaUrl) : ''
  }

  private getCookie(name: string) {
    const cookiePrefix = `${name}=`
    const cookie = document.cookie.split('; ').find((value) => value.startsWith(cookiePrefix))
    return cookie ? decodeURIComponent(cookie.substring(cookiePrefix.length)) : ''
  }

  private getImageUrl(path: string) {
    return `http://localhost:4000${path}`
  }
}
