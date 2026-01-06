import { Component, OnInit, ChangeDetectorRef, inject, ViewChildren, QueryList, NgZone, AfterViewInit } from '@angular/core'
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common'
import { MatTableModule, MatTableDataSource } from '@angular/material/table'
import { SalesReportsService } from '../../../core/services/sales-reports-service'
import { ProductSalesReportDto } from '../../../models/product-sales-report'
import { FormsModule } from '@angular/forms'
import { BaseChartDirective } from 'ng2-charts'
import { ChartConfiguration } from 'chart.js'
import { MatCardModule } from '@angular/material/card'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'

@Component({
  standalone: true,
  selector: 'app-sales-reports',
  imports: [CommonModule, MatTableModule, DatePipe, CurrencyPipe, FormsModule, BaseChartDirective, MatCardModule, MatButtonModule, MatIconModule],
  templateUrl: './sales-reports.html',
  styleUrls: ['./sales-reports.css']
})
export class SalesReportsComponent implements OnInit, AfterViewInit {

  fromDate = ''
  toDate = ''

  // Use MatTableDataSource for reliable change detection, like SalesOrdersComponent
  salesByDate = new MatTableDataSource<any>([])
  salesByProduct = new MatTableDataSource<ProductSalesReportDto>([])

  topProducts: ProductSalesReportDto[] = []
  lowProducts: ProductSalesReportDto[] = []

  totalOrders = 0
  totalRevenue = 0

  private cdr = inject(ChangeDetectorRef)
  private zone = inject(NgZone)

  // Access charts to force update
  @ViewChildren(BaseChartDirective) charts?: QueryList<BaseChartDirective>

  // --- Chart Configs ---
  private themeColors = ['#7C3AED', '#2DD4BF', '#F472B6', '#38BDF8', '#A78BFA', '#FB7185']

  // 1. Sales Trend (Line Chart)
  public lineChartData: ChartConfiguration<'line'>['data'] = {
    labels: [],
    datasets: [
      {
        data: [],
        label: 'Daily Revenue',
        fill: true,
        tension: 0.4,
        borderColor: '#7c3aed',
        backgroundColor: 'rgba(124, 58, 237, 0.1)',
        pointBackgroundColor: '#7c3aed',
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  }
  public lineChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    animation: false,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { mode: 'index', intersect: false }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#a1a1aa' } },
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' }, beginAtZero: true }
    }
  }

  // 2. Top Products (Bar Chart - Vertical)
  public barChartData: ChartConfiguration<'bar'>['data'] = {
    labels: [],
    datasets: [
      { data: [], label: 'Revenue', backgroundColor: this.themeColors, borderRadius: 6 }
    ]
  }
  public barChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    animation: false,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#a1a1aa' } },
      y: { display: false }
    }
  }


  constructor(private service: SalesReportsService) { }

  ngOnInit() {
    const today = new Date()
    this.toDate = today.toISOString().split('T')[0]

    // Default to last 30 days
    const lastMonth = new Date()
    lastMonth.setDate(lastMonth.getDate() - 30)
    this.fromDate = lastMonth.toISOString().split('T')[0]


  }

  ngAfterViewInit() {
    // Small delay to ensure view is fully stable before data load
    setTimeout(() => {
      this.loadAll()
    }, 100)
  }

  loadAll() {
    this.loadSalesByDate()
    this.loadSalesByProduct()
    this.loadTopProducts()
    this.loadLowProducts()
  }

  loadSalesByDate() {
    this.service.getSalesByDate(this.fromDate, this.toDate)
      .subscribe({
        next: (res) => {
          this.salesByDate.data = res
          this.totalOrders = res.reduce((s: any, x: any) => s + x.ordersCount, 0)
          this.totalRevenue = res.reduce((s: any, x: any) => s + x.totalSales, 0)

          this.lineChartData.labels = res.map((x: any) => new Date(x.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))
          this.lineChartData.datasets[0].data = res.map((x: any) => x.totalSales)

          // Force update charts
          setTimeout(() => {
            this.charts?.forEach(c => c.update())
          })

          this.cdr.markForCheck()
        },
        error: () => {
          this.cdr.markForCheck()
        }
      })
  }

  loadSalesByProduct() {
    this.service.getSalesByProduct()
      .subscribe({
        next: (res) => {
          this.salesByProduct.data = res
          this.cdr.markForCheck()
        },
        error: () => this.cdr.markForCheck()
      })
  }

  loadTopProducts() {
    this.service.getTopSellingProducts(5)
      .subscribe({
        next: (res) => {
          this.topProducts = res

          // RE-ENABLE BAR CHART DATA MAPPING
          this.barChartData = {
            labels: res.map(p => p.productName),
            datasets: [{
              data: res.map(p => p.totalRevenue),
              label: 'Revenue',
              backgroundColor: this.themeColors,
              borderRadius: 6,
              barThickness: 40
            }]
          }

          // Force update charts (Critical for "One Click" fix)
          setTimeout(() => {
            this.charts?.forEach(c => c.update())
          })

          this.cdr.markForCheck()
        },
        error: (err) => {
          console.error(err)
          this.cdr.markForCheck()
        }
      })
  }

  loadLowProducts() {
    this.service.getLowSellingProducts(5)
      .subscribe({
        next: (res) => {
          this.lowProducts = res
          this.cdr.markForCheck()
        },
        error: (err) => {
          console.error(err)
          this.cdr.markForCheck()
        }
      })
  }

  // HTML Bar Helper
  getRevenuePercentage(revenue: number): number {
    if (!this.topProducts || this.topProducts.length === 0) return 0;
    const max = Math.max(...this.topProducts.map(p => p.totalRevenue));
    return max > 0 ? (revenue / max) * 100 : 0;
  }
}
