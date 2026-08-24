import { HttpClient, HttpHeaders } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import Rating from '../models/rating'

@Injectable({
  providedIn: 'root'
})
export class RatingService {
  private http = inject(HttpClient)

  private uri = 'http://localhost:4000/rating'

  getProductRatings(productId: string) {
    return this.http.get<Rating[]>(`${this.uri}/product/${productId}`)
  }

  createRating(invoiceId: string, invoiceItemId: string, productId: string, vote: string, comment: string) {
    return this.http.post<Rating>(this.uri, { invoiceId, invoiceItemId, productId, vote, comment }, { headers: this.getAuthHeaders() })
  }

  getRatedInvoiceItemIds(invoiceId: string) {
    return this.http.get<{ ratedItemIds: string[] }>(`${this.uri}/invoice/${invoiceId}`, { headers: this.getAuthHeaders() })
  }

  private getAuthHeaders() {
    const token = localStorage.getItem('token') ?? ''
    return new HttpHeaders({ Authorization: `Bearer ${token}` })
  }
}
