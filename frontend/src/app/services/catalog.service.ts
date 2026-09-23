import { HttpClient, HttpHeaders } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import Category from '../models/category'
import Product from '../models/product'

export interface PublicCatalogSummary {
  printerCount: number
  topProducts: Array<{
    _id: string
    naziv: string
    kategorija: string
    potkategorija: string
    slikaUrl: string
    likeCount: number
  }>
}

@Injectable({
  providedIn: 'root'
})
export class CatalogService {
  private http = inject(HttpClient)

  private uri = 'http://localhost:4000'

  getCategories() {
    return this.http.get<Category[]>(`${this.uri}/category`)
  }

  getAvailableCategories() {
    return this.http.get<Category[]>(`${this.uri}/category/available`)
  }

  getProducts(category: string = '', subcategory: string = '', search: string = '', sort: string = 'name') {
    const parameters: string[] = []

    if (category) {
      parameters.push(`category=${encodeURIComponent(category)}`)
    }

    if (subcategory) {
      parameters.push(`subcategory=${encodeURIComponent(subcategory)}`)
    }

    if (search.trim()) {
      parameters.push(`search=${encodeURIComponent(search.trim())}`)
    }

    if (sort !== 'name') {
      parameters.push(`sort=${encodeURIComponent(sort)}`)
    }

    const query = parameters.length > 0 ? `?${parameters.join('&')}` : ''
    return this.http.get<Product[]>(`${this.uri}/product${query}`)
  }

  getProduct(id: string) {
    return this.http.get<Product>(`${this.uri}/product/${id}`)
  }

  getPublicSummary() {
    return this.http.get<PublicCatalogSummary>(`${this.uri}/product/public-summary`)
  }

  createCategory(name: string) {
    return this.http.post<{ message?: string }>(`${this.uri}/category`, { name }, { headers: this.getAuthHeaders() })
  }

  addSubcategory(categoryName: string, subcategoryName: string) {
    return this.http.post<{ message?: string }>(`${this.uri}/category/subcategory`, { categoryName, subcategoryName }, { headers: this.getAuthHeaders() })
  }

  private getAuthHeaders() {
    const token = localStorage.getItem('token') ?? ''
    return new HttpHeaders({ Authorization: `Bearer ${token}` })
  }
}
