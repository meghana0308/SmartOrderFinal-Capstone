import { Component, inject } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { OrderListDto } from '../../../../models/sales-order.model';

@Component({
  standalone: true,
  selector: 'app-sales-order-details-dialog',
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatTableModule, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <div class="dialog-header">
      <h2 mat-dialog-title>Order #{{data.orderId}}</h2>
      <button mat-icon-button mat-dialog-close class="close-btn">
        <mat-icon>close</mat-icon>
      </button>
    </div>

    <mat-dialog-content>
      <div class="order-meta-card">
        <div class="meta-item">
          <span class="label">Date</span>
          <span class="value">{{data.orderDate | date:'mediumDate'}}</span>
        </div>
        <div class="meta-divider"></div>
        <div class="meta-item">
          <span class="label">Status</span>
          <span class="status-badge" [attr.data-status]="data.status">{{data.status}}</span>
        </div>
        <div class="meta-divider"></div>
        <div class="meta-item">
          <span class="value">{{data.paymentStatus}}</span>
        </div>
      </div>

      <h3 class="section-title">Product Details</h3>
      <div class="table-container">
        <table mat-table [dataSource]="data.items">
          
          <ng-container matColumnDef="productName">
            <th mat-header-cell *matHeaderCellDef> Product </th>
            <td mat-cell *matCellDef="let item" class="product-cell">
              <span class="product-name">{{item.productName}}</span>
              <span class="product-id">ID: {{item.productId}}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="quantity">
            <th mat-header-cell *matHeaderCellDef> Qty </th>
            <td mat-cell *matCellDef="let item"> {{item.quantity}} </td>
          </ng-container>

          <ng-container matColumnDef="unitPrice">
            <th mat-header-cell *matHeaderCellDef> Price </th>
            <td mat-cell *matCellDef="let item"> {{item.unitPrice | currency:'INR'}} </td>
          </ng-container>

          <ng-container matColumnDef="total">
            <th mat-header-cell *matHeaderCellDef> Total </th>
            <td mat-cell *matCellDef="let item" class="total-cell"> {{item.unitPrice * item.quantity | currency:'INR'}} </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>
      </div>

      <!-- Invoice Section -->
      <div *ngIf="data.invoiceId !== null && data.invoiceId !== undefined" class="invoice-section">
        <h3>
          <div class="header-content">
            <mat-icon>description</mat-icon> Invoice Details
          </div>
          <button mat-icon-button (click)="printInvoice()" title="Print Invoice" class="print-btn">
            <mat-icon>print</mat-icon>
          </button>
        </h3>
        <div class="invoice-info">
          <div class="info-row">
            <span class="label">Invoice #:</span>
            <span class="invoice-number">{{ data.invoiceNumber }}</span>
          </div>
          <div class="info-row">
            <span class="label">Status:</span>
            <span class="status-badge" [attr.data-status]="data.paymentStatus">{{ data.paymentStatus }}</span>
          </div>
        </div>
      </div>
      <div *ngIf="data.invoiceId === null || data.invoiceId === undefined" class="no-invoice">
        <mat-icon>pending</mat-icon>
        <span>Invoice not yet generated</span>
      </div>

      <div class="summary-section">
        <div class="total-row">
          <span>Grand Total</span>
          <span class="grand-total">{{data.totalAmount | currency:'INR'}}</span>
        </div>
      </div>
    </mat-dialog-content>
  `,
  styles: [`
    :host {
      display: block;
      background: var(--bg-card);
      color: var(--text-primary);
    }
    
    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 24px;
      border-bottom: 1px solid var(--border-light);
      background: var(--bg-tertiary);
    }
    
    h2 {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--text-primary);
    }
    
    .close-btn {
      color: var(--text-secondary);
    }

    mat-dialog-content {
      padding: 24px !important;
      max-height: 70vh;
    }

    .order-meta-card {
      display: flex;
      align-items: center;
      background: var(--bg-tertiary);
      padding: 16px;
      border-radius: 12px;
      margin-bottom: 24px;
      border: 1px solid var(--border-light);
    }

    .meta-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }

    .meta-divider {
      width: 1px;
      height: 30px;
      background: var(--border-light);
    }

    .label {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--text-secondary);
      margin-bottom: 4px;
    }

    .value {
      font-weight: 600;
      color: var(--text-primary);
    }

    .section-title {
      font-size: 1rem;
      font-weight: 600;
      margin-bottom: 12px;
      color: var(--text-primary);
    }

    .table-container {
      border: 1px solid var(--border-light);
      border-radius: 8px;
      overflow: hidden;
      margin-bottom: 24px;
    }

    table {
      width: 100%;
    }

    th.mat-header-cell {
      background: var(--bg-tertiary);
      color: var(--text-secondary);
      font-size: 0.75rem;
      text-transform: uppercase;
      padding: 12px 16px;
    }

    td.mat-cell {
      padding: 12px 16px;
      border-bottom: 1px solid var(--border-light);
      color: var(--text-primary);
    }

    .product-cell {
      display: flex;
      flex-direction: column;
    }

    .product-name {
      font-weight: 500;
    }

    .product-id {
      font-size: 0.75rem;
      color: var(--text-secondary);
    }

    .total-cell {
      font-weight: 600;
      color: var(--color-primary-light);
    }

    .summary-section {
      display: flex;
      justify-content: flex-end;
      padding-top: 16px;
      border-top: 1px dashed var(--border-light);
    }

    .total-row {
      text-align: right;
    }

    .total-row span:first-child {
      display: block;
      font-size: 0.85rem;
      color: var(--text-secondary);
      margin-bottom: 4px;
    }

    .grand-total {
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--color-primary);
    }

    .status-badge {
      display: inline-block;
      font-size: 0.85rem;
      font-weight: 600;
      text-transform: uppercase;
    }
    
    .status-badge[data-status="Pending"] { color: #FBBF24; }
    .status-badge[data-status="Shipped"] { color: #A78BFA; }
    .status-badge[data-status="Delivered"] { color: #22C55E; }
    .status-badge[data-status="Cancelled"] { color: #F87171; }

    .invoice-section {
      margin-bottom: 24px;
    }

    .invoice-section h3 {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      color: var(--text-primary);
      margin: 0 0 16px 0;
      font-size: 1rem;
    }

    .header-content {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .invoice-section h3 mat-icon {
      color: var(--color-accent);
    }

    .invoice-info {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 16px;
      background: var(--bg-tertiary);
      border-radius: 8px;
      border: 1px solid rgba(6, 182, 212, 0.3);
    }

    .invoice-number {
      font-family: 'Roboto Mono', monospace;
      font-weight: 600;
      color: var(--color-accent);
    }

    .no-invoice {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 24px;
      padding: 16px;
      background: var(--bg-tertiary);
      border-radius: 8px;
      color: var(--text-muted);
      font-style: italic;
    }

    .no-invoice mat-icon {
      color: var(--text-muted);
    }
  `]
})
export class SalesOrderDetailsDialogComponent {
  data = inject(MAT_DIALOG_DATA) as OrderListDto;
  displayedColumns = ['productName', 'quantity', 'unitPrice', 'total'];

  printInvoice() {
    window.print();
  }
}
