import { HttpClient, HttpHeaders } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import Product from '../models/product'

export class PrinterProductData {
  code: string = ''
  name: string = ''
  description: string = ''
  category: string = ''
  subcategory: string = ''
  price: number = 0
  stock: number = 0
  colors: string[] = []
  printServices: {
    type: string
    price: number
    maxWidth: number
    maxHeight: number
  }[] = [{ type: '', price: 0, maxWidth: 1, maxHeight: 1 }]
}

@Injectable({
  providedIn: 'root'
})
export class PrinterService {
  private http = inject(HttpClient)

  private uri = 'http://localhost:4000/product'

  getProducts() {
    return this.http.get<Product[]>(`${this.uri}/mine`, { headers: this.getAuthHeaders() })
  }

  createProduct(data: PrinterProductData, mainImage: File, additionalImages: File[]) {
    const formData = new FormData()
    formData.append('product', JSON.stringify(data))
    formData.append('mainImage', mainImage)

    for (const image of additionalImages) {
      formData.append('additionalImages', image)
    }

    return this.http.post<Product>(this.uri, formData, { headers: this.getAuthHeaders() })
  }

  deactivateProduct(id: string) {
    return this.http.delete<Product>(`${this.uri}/${id}`, { headers: this.getAuthHeaders() })
  }

  updateStock(productId: string, stock: number) {
    return this.http.patch<Product>(`${this.uri}/stock`, { productId, stock }, { headers: this.getAuthHeaders() })
  }

  uploadProductImages(productId: string, mainImage: File | null, additionalImages: File[]) {
    const formData = new FormData()

    if (mainImage) {
      formData.append('mainImage', mainImage)
    }

    for (const image of additionalImages) {
      formData.append('additionalImages', image)
    }

    return this.http.post<Product>(`${this.uri}/${productId}/images`, formData, { headers: this.getAuthHeaders() })
  }

  previewWarehouseImport(file: File) {
    const formData = new FormData()
    formData.append('warehouseFile', file)
    return this.http.post<{ printerName: string; products: Product[] }>(`${this.uri}/import-preview`, formData, { headers: this.getAuthHeaders() })
  }

  confirmWarehouseImport(products: Product[]) {
    return this.http.post<{ message: string }>(`${this.uri}/import-confirm`, { products }, { headers: this.getAuthHeaders() })
  }

  private getAuthHeaders() {
    const token = localStorage.getItem('token') ?? ''
    return new HttpHeaders({ Authorization: `Bearer ${token}` })
  }
}
