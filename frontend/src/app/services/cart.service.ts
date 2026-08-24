import { HttpClient, HttpHeaders } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import Cart from '../models/cart'

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private http = inject(HttpClient)

  private uri = 'http://localhost:4000/cart'

  getCart() {
    return this.http.get<Cart>(this.uri, { headers: this.getAuthHeaders() })
  }

  addItem(productId: string, quantity: number, color: string, printServiceId: string, textForPrint: string, designImagePath: string = '') {
    const data = { productId, quantity, color, printServiceId, textForPrint, designImagePath }
    return this.http.post<Cart>(`${this.uri}/add`, data, { headers: this.getAuthHeaders() })
  }

  uploadPrintDesign(file: File) {
    const formData = new FormData()
    formData.append('design', file)
    return this.http.post<{ imagePath: string }>(`${this.uri}/design`, formData, { headers: this.getAuthHeaders() })
  }

  updateItemQuantity(itemId: string, quantity: number) {
    return this.http.patch<Cart>(`${this.uri}/quantity`, { itemId, quantity }, { headers: this.getAuthHeaders() })
  }

  removeItem(itemId: string) {
    return this.http.delete<Cart>(`${this.uri}/${itemId}`, { headers: this.getAuthHeaders() })
  }

  private getAuthHeaders() {
    const token = localStorage.getItem('token') ?? ''
    return new HttpHeaders({ Authorization: `Bearer ${token}` })
  }
}
