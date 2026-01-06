import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ProductSalesReportDto } from '../../../models/product-sales-report';
import { InventoryProduct } from '../../../models/inventory-product';

@Component({
  selector: 'app-warehouse-reports',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './warehouse-reports.html',
  styleUrls: ['./warehouse-reports.css']
})

export class WarehouseReportsComponent implements OnInit {

  lowStock: InventoryProduct[] = [];
  topSelling: ProductSalesReportDto[] = [];
  lowSelling: ProductSalesReportDto[] = [];

  isLoading = true;

  private api = 'https://localhost:7267/api';

  constructor(
    private http: HttpClient,
    private cd: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadAll();
  }

  loadAll() {
    let loadedCount = 0;
    const checkDone = () => {
      loadedCount++;
      if (loadedCount >= 3) {
        this.isLoading = false;
        this.cd.markForCheck();
      }
    };

    this.http.get<any[]>(`${this.api}/inventory/lowstock`)
      .subscribe({
        next: (r) => {
          this.lowStock = r.map(x => ({
            productId: x.productId ?? x.ProductId,
            name: x.name ?? x.Name,
            categoryName: x.categoryName ?? x.CategoryName,
            stockQuantity: x.stockQuantity ?? x.StockQuantity,
            reorderLevel: x.reorderLevel ?? x.ReorderLevel
          }));
          this.cd.markForCheck();
          checkDone();
        },
        error: (err) => {
          console.error('Low stock API error:', err);
          checkDone();
        }
      });

    this.http.get<ProductSalesReportDto[]>(`${this.api}/reports/sales/top-products`)
      .subscribe({
        next: (r) => {
          this.topSelling = r.slice(0, 5);
          this.cd.markForCheck();
          checkDone();
        },
        error: (err) => {
          console.error('Top selling API error:', err);
          checkDone();
        }
      });

    this.http.get<ProductSalesReportDto[]>(`${this.api}/reports/sales/low-selling`)
      .subscribe({
        next: (r) => {
          this.lowSelling = r.slice(0, 5);
          this.cd.markForCheck();
          checkDone();
        },
        error: (err) => {
          console.error('Low selling API error:', err);
          checkDone();
        }
      });
  }

  getRevenuePercentage(revenue: number): number {
    if (!this.topSelling || this.topSelling.length === 0) return 0;
    const max = Math.max(...this.topSelling.map(p => p.totalRevenue));
    return max > 0 ? (revenue / max) * 100 : 0;
  }

  // Cold Storage Bar Chart Helper
  getLowSellingPercentage(qtySold: number): number {
    if (!this.lowSelling || this.lowSelling.length === 0) return 0;
    const max = Math.max(...this.lowSelling.map(p => p.totalQuantitySold));
    return max > 0 ? (qtySold / max) * 100 : 0;
  }
}
