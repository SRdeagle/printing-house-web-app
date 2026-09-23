import { HttpClient, HttpHeaders } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import Tender from '../models/tender'

@Injectable({
  providedIn: 'root'
})
export class TenderService {
  private http = inject(HttpClient)

  private uri = 'http://localhost:4000/tender'

  createTender(items: object[]) {
    return this.http.post<Tender>(this.uri, { items }, { headers: this.getAuthHeaders() })
  }

  createTendersFromCart() {
    return this.http.post<{ message: string }>(`${this.uri}/from-cart`, {}, { headers: this.getAuthHeaders() })
  }

  getClientTenders() {
    return this.http.get<Tender[]>(`${this.uri}/mine`, { headers: this.getAuthHeaders() })
  }

  getOpenTenders() {
    return this.http.get<Tender[]>(`${this.uri}/open`, { headers: this.getAuthHeaders() })
  }

  submitOffer(tenderId: string, items: { requestedItemId: string; productId: string; amount: number }[]) {
    return this.http.post<Tender>(`${this.uri}/offer`, { tenderId, items }, { headers: this.getAuthHeaders() })
  }

  downloadOfferReport(tenderId: string) {
    return this.http.get(`${this.uri}/${tenderId}/report`, { headers: this.getAuthHeaders(), responseType: 'blob' })
  }

  private getAuthHeaders() {
    const token = localStorage.getItem('token') ?? ''
    return new HttpHeaders({ Authorization: `Bearer ${token}` })
  }
}
