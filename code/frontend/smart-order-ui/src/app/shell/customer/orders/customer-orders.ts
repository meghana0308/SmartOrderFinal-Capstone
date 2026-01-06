import { Component, AfterViewInit, ViewChild, OnDestroy, ChangeDetectorRef, NgZone, inject } from '@angular/core'
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common'
import { RouterModule } from '@angular/router'
import { MatTableDataSource, MatTableModule } from '@angular/material/table'
import { MatIconModule } from '@angular/material/icon'
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator'
import { MatSort, MatSortModule } from '@angular/material/sort'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatInputModule } from '@angular/material/input'
import { MatButtonModule } from '@angular/material/button'
import { MatTooltipModule } from '@angular/material/tooltip'
import { MatDialog, MatDialogModule } from '@angular/material/dialog'
import { MatSelectModule } from '@angular/material/select'
import { Observable } from 'rxjs'
import { OrderService } from '../../../core/services/order-service'
import { OrderListDto, OrderQueryDto } from '../../../models/order.model'
import { EditOrderComponent } from '../edit-order/edit-order'
import { OrderDetailsDialogComponent } from './order-details.dialog'

@Component({
  standalone: true,
  selector: 'app-customer-orders',
  templateUrl: './customer-orders.html',
  styleUrl: './customer-orders.css',
  imports: [
    CommonModule,
    DatePipe,
    CurrencyPipe,
    RouterModule,
    MatTableModule,
    MatIconModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatTooltipModule,
    MatDialogModule,
    MatSelectModule,
    EditOrderComponent
  ]
})
export class CustomerOrdersComponent implements AfterViewInit, OnDestroy {
  displayedColumns = ['orderId', 'orderDate', 'status', 'paymentStatus', 'totalAmount', 'view', 'actions'];
  dataSource = new MatTableDataSource<OrderListDto>()
  orders$!: Observable<OrderListDto[]>;
  allOrders: OrderListDto[] = [];

  paymentStatusOptions = ['All', 'Paid', 'Pending', 'Refunded'];
  selectedPaymentStatus = 'All';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  editingOrder: OrderListDto | null = null
  success = ''
  error = ''

  private readonly orderService = inject(OrderService)
  private readonly dialog = inject(MatDialog)
  private cdr = inject(ChangeDetectorRef)
  private zone = inject(NgZone)

  ngAfterViewInit() {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.orders$ = this.dataSource.connect();

    setTimeout(() => {
      this.paginator.pageSize = 5;
      this.dataSource.paginator = this.paginator;
      this.dataSource.sort = this.sort;
      this.loadOrders();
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
    this.cdr.detectChanges()

    setTimeout(() => {
      this.success = ''
      this.error = ''
      this.cdr.detectChanges()
    }, 3000)
  }

  // ... (ngOnDestroy, loadOrders, etc remain same, but I'll skip re-writing them to save tokens if possible, but replace_file needs contiguous block or multi)
  // I will just add showMessage and update cancelOrder.

  // To avoid huge replacement, I'll use multi_replace.


  ngOnDestroy() {
    if (this.dataSource) {
      // MatTableDataSource.disconnect() typically doesn't exist on the type def in some versions,
      // but connect() returns an observable stream that Table manages.
      // Usually we don't need to manually disconnect unless we are doing custom things,
      // but it's good practice if the method exists.
      // If TS errors, we can remove it. For now, let's keep it clean:
      if (this.dataSource.disconnect) {
        this.dataSource.disconnect();
      }
    }
  }

  loadOrders() {
    const query: OrderQueryDto = { page: 1, pageSize: 1000 }

    this.orderService.getMyOrders(query).subscribe({
      next: res => {
        this.zone.run(() => {
          this.allOrders = res;
          this.applyPaymentFilter();
          if (this.paginator) {
            this.paginator.pageSize = 5;
            this.dataSource.paginator = this.paginator;
          }
          if (this.sort) {
            this.dataSource.sort = this.sort;
          }
          this.cdr.detectChanges();
        });
      },
      error: err => {
        console.error(err)
      }
    })
  }

  applyPaymentFilter() {
    if (this.selectedPaymentStatus === 'All') {
      this.dataSource.data = this.allOrders;
    } else {
      this.dataSource.data = this.allOrders.filter(o => o.paymentStatus === this.selectedPaymentStatus);
    }
  }

  onPaymentStatusChange() {
    this.applyPaymentFilter();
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

  canEdit(order: OrderListDto) {
    if (order.paymentStatus === 'Paid') return false
    return !['Shipped', 'Delivered', 'Cancelled'].includes(order.status)
  }

  canCancel(order: OrderListDto) {
    return !['Shipped', 'Delivered', 'Cancelled'].includes(order.status)
  }

  openViewOrder(order: OrderListDto) {
    this.dialog.open(OrderDetailsDialogComponent, {
      width: '600px',
      data: { order }
    });
  }

  startEdit(order: OrderListDto) {
    this.editingOrder = order
  }

  onUpdated() {
    this.editingOrder = null
    this.loadOrders()
  }

  cancelOrder(orderId: number) {
    if (!confirm('Are you sure you want to cancel this order?')) return

    this.orderService.cancelOrder(orderId).subscribe({
      next: () => {
        this.showMessage('success', 'Order cancelled successfully')
        this.loadOrders()
      },
      error: err => this.showMessage('error', err.error?.message || 'Error cancelling order')
    })
  }
}
