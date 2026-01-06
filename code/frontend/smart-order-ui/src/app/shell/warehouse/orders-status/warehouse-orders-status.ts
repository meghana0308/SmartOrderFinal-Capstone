import { AfterViewInit, Component, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { OrderListDto } from '../../../models/order.model';
import { OrderStatus } from '../../../core/enums/order-status';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { OrderDetailsDialogComponent } from './order-details.dialog';
import { UpdateStatusDialogComponent } from './update-status.dialog';

@Component({
  selector: 'app-warehouse-orders',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatSnackBarModule,
    FormsModule,
    MatMenuModule,
    MatButtonModule,
    MatDialogModule
  ],
  templateUrl: './warehouse-orders-status.html',
  styleUrls: ['./warehouse-orders-status.css']
})
export class WarehouseOrdersComponent implements AfterViewInit {

  displayedColumns = ['orderId', 'orderDate', 'totalAmount', 'status', 'paymentStatus', 'view', 'actions'];
  dataSource = new MatTableDataSource<OrderListDto>([]);
  allOrders: OrderListDto[] = [];
  statusOptions = Object.keys(OrderStatus).filter(k => Number.isNaN(Number(k)));

  // Filter options
  orderStatusOptions = ['All', ...Object.keys(OrderStatus).filter(k => Number.isNaN(Number(k)))];
  paymentStatusOptions = ['All', 'Paid', 'Pending', 'Refunded'];
  selectedOrderStatus = 'All';
  selectedPaymentStatus = 'All';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  // ...
  success = ''
  error = ''

  constructor(
    private readonly http: HttpClient,
    // private readonly snack: MatSnackBar, // Removed MatSnackBar
    private readonly cd: ChangeDetectorRef,
    private readonly dialog: MatDialog
  ) { }

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.loadOrders();
    this.cd.detectChanges();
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
    this.http.get<OrderListDto[]>('https://localhost:7267/api/orders/all')
      .subscribe({
        next: res => {
          this.allOrders = res;
          this.applyFilters();
          this.dataSource.paginator = this.paginator;
          this.dataSource.sort = this.sort;
          this.cd.detectChanges();
        },
        error: () => this.showMessage('error', 'Failed to load orders')
      });
  }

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

  applyFilter(event: any) {
    const filterValue = event.target.value.toLowerCase().trim();
    this.dataSource.filter = filterValue;
  }

  openViewOrder(order: OrderListDto) {
    this.dialog.open(OrderDetailsDialogComponent, {
      width: '600px',
      data: { order }
    });
  }

  openUpdateDialog(order: OrderListDto) {
    const dialogRef = this.dialog.open(UpdateStatusDialogComponent, {
      width: '400px',
      data: { order, statusOptions: this.statusOptions }
    });

    dialogRef.afterClosed().subscribe(newStatus => {
      if (newStatus && newStatus !== order.status) {
        this.performStatusUpdate(order, newStatus);
      }
    });
  }

  performStatusUpdate(order: OrderListDto, newStatus: string) {
    const previousStatus = order.status;

    this.http.put(`https://localhost:7267/api/orders/${order.orderId}/status`, { status: newStatus })
      .subscribe({
        next: () => {
          // Temporarily update UI for immediate feedback
          order.status = newStatus;

          this.http.get<OrderListDto[]>('https://localhost:7267/api/orders/all')
            .subscribe({
              next: orders => {
                const updatedOrder = orders.find(o => o.orderId === order.orderId);
                if (updatedOrder) {
                  order.status = updatedOrder.status;
                  order.paymentStatus = updatedOrder.paymentStatus;
                  order.totalAmount = updatedOrder.totalAmount;
                  order.orderDate = updatedOrder.orderDate;
                  order.items = updatedOrder.items;
                }
                this.showMessage('success', `Order ${order.orderId} status updated to ${newStatus}`);
                this.cd.detectChanges();
              },
              error: () => {
                // If refresh fails, trust the successful PUT for now
                this.showMessage('success', `Order ${order.orderId} status updated to ${newStatus}`);
              }
            });
        },
        error: err => {
          // Rollback on failure
          order.status = previousStatus;
          this.showMessage('error', `Failed to update status: ${err.error?.message || err.message}`);
          this.cd.detectChanges();
        }
      });
  }
}
