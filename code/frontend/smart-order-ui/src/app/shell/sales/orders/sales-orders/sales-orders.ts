import { Component, OnInit, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';

import { MatSelectModule } from '@angular/material/select';

import { SalesOrderService } from '../../../../core/services/sales-order-service';
import { OrderListDto } from '../../../../models/sales-order.model';
import { EditOrderDialogComponent } from '../sales-edit-order/sales-edit-order';
import { SalesOrderDetailsDialogComponent } from '../sales-order-details/sales-order-details.dialog';

@Component({
  standalone: true,
  selector: 'app-sales-orders',
  imports: [
    CommonModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatPaginatorModule,
    MatSortModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    DatePipe,
    CurrencyPipe
  ],
  templateUrl: './sales-orders.html',
  styleUrls: ['./sales-orders.css']
})
export class SalesOrdersComponent implements OnInit {

  displayedColumns = ['orderId', 'orderDate', 'status', 'totalAmount', 'actions'];
  dataSource = new MatTableDataSource<OrderListDto>([]);
  allOrders: OrderListDto[] = [];

  // Filter options
  orderStatusOptions = ['All', 'Created', 'Approved', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
  paymentStatusOptions = ['All', 'Paid', 'Pending', 'Refunded'];
  selectedOrderStatus = 'All';
  selectedPaymentStatus = 'All';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  // ...
  success = ''
  error = ''

  constructor(
    private service: SalesOrderService,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog
  ) { }

  ngOnInit() {
    this.loadOrders();
  }

  showMessage(type: 'success' | 'error', message: string) {
    if (type === 'success') {
      this.success = message
      this.error = ''
    } else {
      this.error = message
      this.success = ''
    }
    this.cdr.detectChanges()

    setTimeout(() => {
      this.success = ''
      this.error = ''
      this.cdr.detectChanges()
    }, 3000)
  }

  loadOrders() {
    this.service.getCreatedOrders().subscribe({
      next: res => {
        this.allOrders = res;
        this.applyFilters();
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.cdr.detectChanges();
      },
      error: () => this.showMessage('error', 'Failed to load orders')
    });
  }

  // ... (applyFilters, onFilterChange, applyFilter, viewOrder, editOrder, editOrder methods remain unchanged,
  // except I need to be careful not to delete them. I'll include them if range forces me, or use multi-replace if scattered.)

  // Since cancelOrder is further down, I will use multi-replace or careful single replace.
  // Actually, I can replace the logic block from constructor to loadOrders, then cancelOrder separately.


  applyFilters() {
    let filtered = this.allOrders;
    if (this.selectedOrderStatus !== 'All') {
      filtered = filtered.filter(o => o.status === this.selectedOrderStatus);
    }
    if (this.selectedPaymentStatus !== 'All') {
      filtered = filtered.filter(o => o.paymentStatus === this.selectedPaymentStatus);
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

  viewOrder(order: OrderListDto) {
    this.dialog.open(SalesOrderDetailsDialogComponent, {
      data: order,
      width: '600px'
    });
  }

  editOrder(order: OrderListDto) {
    const ref = this.dialog.open(EditOrderDialogComponent, { data: { order } });
    ref.afterClosed().subscribe(updated => {
      if (updated) {
        this.loadOrders();
        this.showMessage('success', 'Order updated successfully');
      }
    });
  }



  cancelOrder(orderId: number) {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    this.service.cancelOrder(orderId).subscribe({
      next: () => {
        this.showMessage('success', 'Order cancelled successfully')
        this.loadOrders()
      },
      error: err => this.showMessage('error', `Cancel failed: ${err.error?.message || err.message || JSON.stringify(err)}`)
    });
  }

  canEdit(order: OrderListDto): boolean {
    if (order.status === 'Cancelled' || order.status === 'Shipped') return false;
    if (order.paymentStatus === 'Paid') return false;
    return true;
  }

  canCancel(order: OrderListDto): boolean {
    if (order.status === 'Cancelled' || order.status === 'Shipped') return false;
    return true;
  }
}
