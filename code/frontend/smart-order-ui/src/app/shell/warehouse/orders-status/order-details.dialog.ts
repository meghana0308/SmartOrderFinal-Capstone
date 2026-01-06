import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { OrderListDto } from '../../../models/order.model';

@Component({
    selector: 'app-warehouse-order-details',
    standalone: true,
    imports: [CommonModule, MatDialogModule, MatButtonModule, MatTableModule, MatIconModule],
    template: `
    <h2 mat-dialog-title>Order #{{ data.order.orderId }} Details</h2>
    <mat-dialog-content>
      <div class="meta-info">
        <span class="label">Date:</span> {{ data.order.orderDate | date:'medium' }}
      </div>

      <table mat-table [dataSource]="data.order.items" class="details-table">
        <!-- Product Name -->
        <ng-container matColumnDef="productName">
          <th mat-header-cell *matHeaderCellDef> Product </th>
          <td mat-cell *matCellDef="let item"> {{ item.productName }} </td>
        </ng-container>

        <!-- Quantity -->
        <ng-container matColumnDef="quantity">
          <th mat-header-cell *matHeaderCellDef> Qty </th>
          <td mat-cell *matCellDef="let item"> {{ item.quantity }} </td>
        </ng-container>

        <!-- Price -->
        <ng-container matColumnDef="unitPrice">
          <th mat-header-cell *matHeaderCellDef> Price </th>
          <td mat-cell *matCellDef="let item"> {{ item.unitPrice | currency:'INR' }} </td>
        </ng-container>

        <!-- Total -->
        <ng-container matColumnDef="total">
          <th mat-header-cell *matHeaderCellDef> Total </th>
          <td mat-cell *matCellDef="let item"> {{ item.unitPrice * item.quantity | currency:'INR' }} </td>
        </ng-container>

        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
      </table>

      <div class="grand-total">
        <strong>Grand Total: {{ data.order.totalAmount | currency:'INR' }}</strong>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Close</button>
    </mat-dialog-actions>
  `,
    styles: [`
    .meta-info { margin-bottom: 1rem; color: var(--text-secondary); }
    .details-table { width: 100%; margin-bottom: 1rem; }
    .grand-total { text-align: right; font-size: 1.1rem; border-top: 1px solid var(--border-light); padding-top: 1rem; }
    th { color: var(--text-secondary); font-weight: 600; }
  `]
})
export class OrderDetailsDialogComponent {
    displayedColumns = ['productName', 'quantity', 'unitPrice', 'total'];

    constructor(
        public dialogRef: MatDialogRef<OrderDetailsDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: { order: OrderListDto }
    ) { }
}
