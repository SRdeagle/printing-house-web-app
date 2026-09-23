import { HttpClient, HttpHeaders } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'
import Invoice from '../models/invoice'

@Injectable({
  providedIn: 'root'
})
export class InvoiceService {
  private http = inject(HttpClient)

  private uri = 'http://localhost:4000/invoice'

  getClientInvoices() {
    return this.http.get<Invoice[]>(this.uri, { headers: this.getAuthHeaders() })
  }

  createFromCart(payment: { cardType: string; cardNumber: string; cvc: string; expiry: string }) {
    return this.http.post<Invoice[]>(`${this.uri}/create-from-cart`, { payment }, { headers: this.getAuthHeaders() })
  }

  getPrinterInvoices() {
    return this.http.get<Invoice[]>(`${this.uri}/printer`, { headers: this.getAuthHeaders() })
  }

  updatePrinterStatus(invoiceId: string, status: string) {
    return this.http.post<Invoice>(`${this.uri}/printer-status`, { invoiceId, status }, { headers: this.getAuthHeaders() })
  }

  updateClientStatus(invoiceId: string, status: string) {
    return this.http.post<Invoice>(`${this.uri}/client-status`, { invoiceId, status }, { headers: this.getAuthHeaders() })
  }

  cancelInvoice(invoiceId: string) {
    return this.http.post<Invoice>(`${this.uri}/cancel`, { invoiceId }, { headers: this.getAuthHeaders() })
  }

  downloadInvoicePdf(invoiceId: string) {
    return this.http.get(`${this.uri}/pdf/${invoiceId}`, { headers: this.getAuthHeaders(), responseType: 'blob' })
  }

  private getAuthHeaders() {
    const token = localStorage.getItem('token') ?? ''
    return new HttpHeaders({ Authorization: `Bearer ${token}` })
  }
}
