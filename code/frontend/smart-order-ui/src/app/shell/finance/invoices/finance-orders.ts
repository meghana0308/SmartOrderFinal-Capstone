import { Component, OnInit, AfterViewInit, inject, ChangeDetectorRef, ViewChild, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { FinanceService } from '../../../core/services/finance-service';
import { FinanceOrderDto } from '../../../models/invoice.model';
import { InvoiceDetailsPopupComponent } from '../invoices/invoice-details-popup';

@Component({
  selector: 'app-finance-orders',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatButtonModule,
    MatDialogModule,
    MatPaginatorModule,
    MatSortModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule
  ],
  templateUrl: './finance-orders.html',
  styleUrls: ['./finance-orders.css']
})
export class FinanceOrdersComponent implements OnInit, AfterViewInit {
  private financeService = inject(FinanceService);
  private dialog = inject(MatDialog);
  private cd = inject(ChangeDetectorRef);
  private zone = inject(NgZone);

  dataSource = new MatTableDataSource<FinanceOrderDto>([]);
  allOrders: FinanceOrderDto[] = [];
  displayedColumns = [
    'orderId',
    'orderDate',
    'orderStatus',
    'paymentMode',
    'paymentStatus',
    'totalAmount',
    'invoice'
  ];

  // Filter options
  paymentStatusOptions = ['All', 'Paid', 'Pending', 'Refunded'];
  orderStatusOptions = ['All', 'Created', 'Approved', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
  selectedPaymentStatus = 'All';
  selectedOrderStatus = 'All';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  // ...
  success = ''
  error = ''

  ngOnInit() {
    this.loadOrders();
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.paginator.pageSize = 5;
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
    });
  }

  showMessage(type: 'success' | 'error', message: string) {
    if (type === 'success') {
      this.success = message
      this.error = ''
    } else {
      this.error = message
      this.success = ''
    }
    this.cd.detectChanges()

    setTimeout(() => {
      this.success = ''
      this.error = ''
      this.cd.detectChanges()
    }, 3000)
  }

  loadOrders() {
    this.financeService.getFinanceOrders().subscribe({
      next: (res) => {
        this.zone.run(() => {
          this.allOrders = res;
          this.applyFilters();
          if (this.paginator) {
            this.paginator.pageSize = 5;
            this.dataSource.paginator = this.paginator;
          }
          if (this.sort) {
            this.dataSource.sort = this.sort;
          }
          this.cd.detectChanges();
        });
      },
      error: () => this.showMessage('error', 'Failed to load finance orders')
    });
  }

  applyFilters() {
    let filtered = this.allOrders;
    if (this.selectedPaymentStatus !== 'All') {
      filtered = filtered.filter(o => o.paymentStatus === this.selectedPaymentStatus);
    }
    if (this.selectedOrderStatus !== 'All') {
      filtered = filtered.filter(o => o.orderStatus === this.selectedOrderStatus);
    }
    this.dataSource.data = filtered;
  }

  onFilterChange() {
    this.applyFilters();
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  viewInvoice(invoiceId: number) {
    this.dialog.open(InvoiceDetailsPopupComponent, {
      data: { invoiceId },
      width: '600px',
      panelClass: 'custom-dialog-container'
    });
  }
}
