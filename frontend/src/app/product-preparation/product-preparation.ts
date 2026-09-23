import { Component, OnDestroy, OnInit, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import Product from '../models/product'
import { CartService } from '../services/cart.service'
import { CatalogService } from '../services/catalog.service'

@Component({
  selector: 'app-product-preparation',
  imports: [FormsModule],
  templateUrl: './product-preparation.html',
  styleUrl: './product-preparation.css'
})
export class ProductPreparationComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute)
  private router = inject(Router)
  private catalogService = inject(CatalogService)
  private cartService = inject(CartService)

  product: Product = new Product()
  error = ''
  message = ''
  hasMessageError = false
  selectedColor = ''
  selectedPrintServiceId = ''
  quantity = 1
  textForPrint = ''
  selectedDesignFile: File | null = null
  designPreviewUrl = ''

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')
    if (!id) {
      this.router.navigate(['/home'])
      return
    }

    this.catalogService.getProduct(id).subscribe({
      next: (product) => {
        this.product = product
        this.resetCustomization()
      },
      error: () => (this.error = 'Proizvod nije pronađen.')
    })
  }

  ngOnDestroy() {
    this.clearDesignPreview()
  }

  get displayImageUrl() {
    return this.product.slikaUrl ? `http://localhost:4000${this.product.slikaUrl}` : ''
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
    if (!file) return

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
    if (this.textForPrint.trim()) {
      this.selectedDesignFile = null
      this.clearDesignPreview()
    }
  }

  resetCustomization() {
    this.selectedColor = this.product.dostupneBoje[0] ?? 'Bela'
    this.selectedPrintServiceId = this.product.uslugeStampe[0]?.idUsluge ?? ''
    this.quantity = 1
    this.textForPrint = ''
    this.selectedDesignFile = null
    this.clearDesignPreview()
    this.message = ''
    this.hasMessageError = false
  }

  goBack() {
    this.router.navigate(['/product', this.product._id])
  }

  private addItemToCart(designImagePath = '') {
    this.cartService.addItem(this.product._id, this.quantity, this.selectedColor, this.selectedPrintServiceId, this.textForPrint, designImagePath).subscribe({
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

  private clearDesignPreview() {
    if (this.designPreviewUrl) URL.revokeObjectURL(this.designPreviewUrl)
    this.designPreviewUrl = ''
  }
}
