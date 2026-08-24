import { HttpClient, HttpHeaders } from '@angular/common/http'
import { inject, Injectable } from '@angular/core'

export interface StatisticsValue {
  label: string
  value: number
}

export interface RatingTrendSeries {
  label: string
  data: number[]
}

export interface DashboardStatistics {
  printerRevenue: StatisticsValue[]
  productSales: StatisticsValue[]
  ratingTrend: {
    labels: string[]
    series: RatingTrendSeries[]
  }
}

@Injectable({ providedIn: 'root' })
export class StatisticsService {
  private http = inject(HttpClient)

  getDashboardStatistics() {
    const token = localStorage.getItem('token') ?? ''
    return this.http.get<DashboardStatistics>('http://localhost:4000/statistics', {
      headers: new HttpHeaders({ Authorization: `Bearer ${token}` })
    })
  }
}
