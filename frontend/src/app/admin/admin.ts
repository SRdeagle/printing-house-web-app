import { AfterViewInit, Component, ElementRef, inject, OnDestroy, OnInit, ViewChild } from '@angular/core'
import { Chart, ChartConfiguration, registerables } from 'chart.js'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import User from '../models/user'
import { UserService } from '../services/user.service'
import Category from '../models/category'
import { CatalogService } from '../services/catalog.service'
import { DashboardStatistics, StatisticsService } from '../services/statistics.service'

Chart.register(...registerables)

@Component({
  selector: 'app-admin',
  imports: [FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class AdminComponent implements OnInit, AfterViewInit, OnDestroy {
  private router = inject(Router)
  private userService = inject(UserService)
  private catalogService = inject(CatalogService)
  private statisticsService = inject(StatisticsService)

  @ViewChild('revenueChart') revenueChart?: ElementRef<HTMLCanvasElement>
  @ViewChild('salesChart') salesChart?: ElementRef<HTMLCanvasElement>
  @ViewChild('ratingsChart') ratingsChart?: ElementRef<HTMLCanvasElement>

  requests: User[] = []
  users: User[] = []
  editedUser: User | null = null
  message: string = ''
  hasMessageError: boolean = false
  categories: Category[] = []
  categoryName: string = ''
  selectedCategory: string = ''
  subcategoryName: string = ''
  statisticsMessage: string = ''
  hasStatisticsError: boolean = false
  private charts: Chart[] = []

  ngOnInit(): void {
    this.loadRequests()
    this.loadUsers()
    this.loadCategories()
  }

  ngAfterViewInit(): void {
    this.loadStatistics()
  }

  ngOnDestroy(): void {
    this.destroyCharts()
  }

  loadRequests() {
    this.userService.getPendingRequests().subscribe({
      next: (data) => (this.requests = data),
      error: () => {
        this.message = 'Nemate pristup administratorskim podacima.'
        this.hasMessageError = true
      }
    })
  }

  loadUsers() {
    this.userService.getUsers().subscribe({
      next: (data) => (this.users = data),
      error: () => {
        this.message = 'Korisnici trenutno nisu dostupni.'
        this.hasMessageError = true
      }
    })
  }

  loadCategories() {
    this.catalogService.getCategories().subscribe({
      next: (data) => (this.categories = data),
      error: () => {
        this.message = 'Kategorije trenutno nisu dostupne.'
        this.hasMessageError = true
      }
    })
  }

  loadStatistics() {
    this.statisticsService.getDashboardStatistics().subscribe({
      next: (data) => this.renderStatistics(data),
      error: () => {
        this.statisticsMessage = 'Statistike trenutno nisu dostupne.'
        this.hasStatisticsError = true
      }
    })
  }

  private renderStatistics(data: DashboardStatistics) {
    this.destroyCharts()

    this.createChart(this.revenueChart, {
      type: 'bar',
      data: {
        labels: data.printerRevenue.map((item) => item.label),
        datasets: [{ label: 'Promet (RSD)', data: data.printerRevenue.map((item) => item.value), backgroundColor: '#216e39' }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    })

    this.createChart(this.salesChart, {
      type: 'pie',
      data: {
        labels: data.productSales.map((item) => item.label),
        datasets: [{ data: data.productSales.map((item) => item.value), backgroundColor: ['#216e39', '#2e7d9a', '#e3a12f', '#a855f7', '#e76f51', '#3d9970', '#5465ff', '#d946ef'] }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    })

    this.createChart(this.ratingsChart, {
      type: 'line',
      data: {
        labels: data.ratingTrend.labels,
        datasets: data.ratingTrend.series.map((series, index) => ({
          label: series.label,
          data: series.data,
          borderColor: ['#216e39', '#2e7d9a', '#e3a12f', '#a855f7', '#e76f51'][index % 5],
          tension: 0.25
        }))
      },
      options: { responsive: true, maintainAspectRatio: false }
    })
  }

  private createChart(element: ElementRef<HTMLCanvasElement> | undefined, configuration: ChartConfiguration) {
    if (element) {
      this.charts.push(new Chart(element.nativeElement, configuration))
    }
  }

  private destroyCharts() {
    this.charts.forEach((chart) => chart.destroy())
    this.charts = []
  }

  createCategory() {
    if (!this.categoryName.trim()) {
      this.message = 'Unesite naziv kategorije.'
      this.hasMessageError = true
      return
    }

    this.catalogService.createCategory(this.categoryName).subscribe({
      next: (data) => {
        this.message = data.message ?? 'Kategorija je dodata.'
        this.hasMessageError = false
        this.categoryName = ''
        this.loadCategories()
      },
      error: () => {
        this.message = 'Dodavanje kategorije nije uspelo.'
        this.hasMessageError = true
      }
    })
  }

  addSubcategory() {
    if (!this.selectedCategory || !this.subcategoryName.trim()) {
      this.message = 'Izaberite kategoriju i unesite potkategoriju.'
      this.hasMessageError = true
      return
    }

    this.catalogService.addSubcategory(this.selectedCategory, this.subcategoryName).subscribe({
      next: (data) => {
        this.message = data.message ?? 'Potkategorija je dodata.'
        this.hasMessageError = false
        this.subcategoryName = ''
        this.loadCategories()
      },
      error: () => {
        this.message = 'Dodavanje potkategorije nije uspelo.'
        this.hasMessageError = true
      }
    })
  }

  approve(user: User) {
    this.userService.approveUser(user.korisnickoIme).subscribe((data) => {
      this.message = data.message === 'OK' ? 'Zahtev je odobren.' : data.message
      this.hasMessageError = data.message !== 'OK'
      this.loadRequests()
      this.loadUsers()
    })
  }

  reject(user: User) {
    this.userService.rejectUser(user.korisnickoIme).subscribe((data) => {
      this.message = data.message === 'OK' ? 'Zahtev je odbačen.' : data.message
      this.hasMessageError = data.message !== 'OK'
      this.loadRequests()
      this.loadUsers()
    })
  }

  deleteUser(user: User) {
    this.userService.deleteUser(user.korisnickoIme).subscribe((data) => {
      this.message = data.message === 'OK' ? 'Korisnik je deaktiviran.' : data.message
      this.hasMessageError = data.message !== 'OK'
      this.loadUsers()
    })
  }

  editUser(user: User) {
    this.editedUser = { ...user }
  }

  saveUserChanges() {
    if (!this.editedUser) {
      return
    }

    this.userService.updateUserByAdmin(
      this.editedUser._id,
      this.editedUser.ime,
      this.editedUser.prezime,
      this.editedUser.telefon,
      this.editedUser.email
    ).subscribe({
      next: () => {
        this.message = 'Podaci korisnika su sačuvani.'
        this.hasMessageError = false
        this.editedUser = null
        this.loadUsers()
      },
      error: (error) => {
        this.message = error.error?.message ?? 'Izmena korisnika nije uspela.'
        this.hasMessageError = true
      }
    })
  }

  cancelUserEdit() {
    this.editedUser = null
  }

  logout() {
    localStorage.clear()
    this.router.navigate([''])
  }
}
