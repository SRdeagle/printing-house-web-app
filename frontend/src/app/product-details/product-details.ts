import { Component, OnInit, inject } from '@angular/core'
import { DatePipe } from '@angular/common'
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser'
import { ActivatedRoute, Router, RouterLink } from '@angular/router'
import Product from '../models/product'
import { CatalogService } from '../services/catalog.service'
import Rating from '../models/rating'
import { RatingService } from '../services/rating.service'

@Component({
  selector: 'app-product-details',
  imports: [RouterLink, DatePipe],
  templateUrl: './product-details.html',
  styleUrl: './product-details.css'
})
export class ProductDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute)
  private router = inject(Router)
  private catalogService = inject(CatalogService)
  private ratingService = inject(RatingService)
  private sanitizer = inject(DomSanitizer)

  product: Product = new Product()
  error: string = ''
  ratings: Rating[] = []
  selectedImageUrl: string = ''

  get canPrepareProduct() {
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

  goToPreparation() {
    this.router.navigate(['/product', this.product._id, 'prepare'])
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
