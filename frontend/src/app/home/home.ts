import { Component, OnInit, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router, RouterLink } from '@angular/router'
import User from '../models/user'
import Category from '../models/category'
import Product from '../models/product'
import { CatalogService, PublicCatalogSummary } from '../services/catalog.service'

@Component({
  selector: 'app-home',
  imports: [FormsModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class HomeComponent implements OnInit {
  private router = inject(Router)
  private catalogService = inject(CatalogService)

  user: User = new User()
  categories: Category[] = []
  products: Product[] = []
  error: string = ''
  selectedCategory: string = ''
  selectedSubcategory: string = ''
  searchText: string = ''
  selectedSort: string = 'name'
  publicSummary: PublicCatalogSummary = { printerCount: 0, topProducts: [] }

  get isLoggedIn() {
    return Boolean(localStorage.getItem('token'))
  }

  ngOnInit(): void {
    const storedUser = localStorage.getItem('ulogovaniKorisnik')

    if (storedUser) {
      this.user = JSON.parse(storedUser)
    }

    this.loadCatalog()
    this.loadPublicSummary()
  }

  private loadPublicSummary() {
    this.catalogService.getPublicSummary().subscribe({
      next: (data) => (this.publicSummary = data),
      error: () => (this.error = 'Javni podaci trenutno nisu dostupni.')
    })
  }

  loadCatalog() {
    this.catalogService.getAvailableCategories().subscribe({
      next: (data) => (this.categories = data),
      error: () => (this.error = 'Kategorije trenutno nisu dostupne.')
    })

    this.loadProducts()
  }

  getSubcategoryNames(category: Category) {
    return category.potkategorije.map((subcategory) => subcategory.naziv).join(', ')
  }

  getSelectedSubcategories() {
    return this.categories.find((category) => category.naziv === this.selectedCategory)?.potkategorije ?? []
  }

  changeCategory() {
    this.selectedSubcategory = ''
    this.loadProducts()
  }

  changeSubcategory() {
    this.loadProducts()
  }

  changeSearch() {
    this.loadProducts()
  }

  changeSort() {
    this.loadProducts()
  }

  toggleNameSort() {
    this.selectedSort = this.selectedSort === 'nameDescending' ? 'name' : 'nameDescending'
    this.loadProducts()
  }

  getNameSortIndicator() {
    return this.selectedSort === 'nameDescending' ? ' ↓' : ' ↑'
  }

  private loadProducts() {
    this.catalogService.getProducts(this.selectedCategory, this.selectedSubcategory, this.searchText, this.selectedSort).subscribe({
      next: (data) => (this.products = data),
      error: () => (this.error = 'Proizvodi trenutno nisu dostupni.')
    })
  }

  logout() {
    localStorage.clear()
    this.router.navigate([''])
  }
}
