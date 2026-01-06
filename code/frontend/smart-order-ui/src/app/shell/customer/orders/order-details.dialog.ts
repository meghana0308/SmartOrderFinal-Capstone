import { Component, Inject } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { OrderListDto } from '../../../models/order.model';

@Component({
  selector: 'app-order-details-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule, CurrencyPipe, DatePipe],
  template: `
    <h2 mat-dialog-title>
      <mat-icon>receipt_long</mat-icon>
      Order #{{ data.order.orderId }} Details
    </h2>
    <mat-dialog-content>
      <div class="order-info">
        <div class="info-row">
          <span class="label">Date:</span>
          <span class="value">{{ data.order.orderDate | date:'medium' }}</span>
        </div>
        <div class="info-row">
          <span class="label">Status:</span>
          <span class="status-badge" [attr.data-status]="data.order.status">{{ data.order.status }}</span>
        </div>
        <div class="info-row">
          <span class="label">Payment:</span>
          <span class="status-badge" [attr.data-status]="data.order.paymentStatus">{{ data.order.paymentStatus }}</span>
        </div>
      </div>

      <h3>Order Items</h3>
      <div class="items-list">
        <div *ngFor="let item of data.order.items" class="item-row">
          <span class="item-name">{{ item.productName }}</span>
          <span class="item-qty">× {{ item.quantity }}</span>
          <span class="item-price">{{ item.unitPrice | currency:'INR' }}</span>
          <span class="item-total">{{ item.unitPrice * item.quantity | currency:'INR' }}</span>
        </div>
        <div *ngIf="data.order.items.length === 0" class="no-items">No items in this order</div>
      </div>

      <div class="order-total">
        <span class="label">Total Amount:</span>
        <span class="total-value">{{ data.order.totalAmount | currency:'INR' }}</span>
      </div>

      <!-- Invoice Section -->
      <div *ngIf="data.order.invoiceId !== null && data.order.invoiceId !== undefined" class="invoice-section">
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
            <span class="invoice-number">{{ data.order.invoiceNumber }}</span>
          </div>
          <div class="info-row">
            <span class="label">Status:</span>
            <span class="status-badge" [attr.data-status]="data.order.paymentStatus">{{ data.order.paymentStatus }}</span>
          </div>
        </div>
      </div>
      <div *ngIf="data.order.invoiceId === null || data.order.invoiceId === undefined" class="no-invoice">
        <mat-icon>pending</mat-icon>
        <span>Invoice not yet generated</span>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Close</button>
    </mat-dialog-actions>
  `,
  styles: [`
    h2[mat-dialog-title] {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--text-primary);
      margin: 0;
      padding: 16px 24px;
      background: var(--bg-elevated);
      border-bottom: 1px solid var(--border-light);
    }

    h2 mat-icon {
      color: var(--color-primary);
    }

    mat-dialog-content {
      padding: 24px !important;
      background: var(--bg-card);
    }

    .order-info {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 24px;
      padding: 16px;
      background: var(--bg-elevated);
      border-radius: 8px;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .label {
      color: var(--text-muted);
      font-weight: 500;
    }

    .value {
      color: var(--text-primary);
    }

    h3 {
      color: var(--text-primary);
      margin: 0 0 16px 0;
      font-size: 1rem;
    }

    .items-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 24px;
    }

    .item-row {
      display: grid;
      grid-template-columns: 1fr auto auto auto;
      gap: 16px;
      padding: 12px 16px;
      background: var(--bg-elevated);
      border-radius: 8px;
      align-items: center;
    }

    .item-name {
      color: var(--text-primary);
      font-weight: 500;
    }

    .item-qty {
      color: var(--text-muted);
    }

    .item-price {
      color: var(--text-secondary);
    }

    .item-total {
      color: var(--color-accent);
      font-weight: 600;
    }

    .no-items {
      color: var(--text-muted);
      font-style: italic;
      text-align: center;
      padding: 24px;
    }

    .order-total {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px;
      background: linear-gradient(135deg, rgba(124, 58, 237, 0.1), rgba(6, 182, 212, 0.1));
      border-radius: 8px;
      border: 1px solid var(--border-light);
    }

    .total-value {
      font-size: 1.25rem;
      font-weight: 700;
      color: #22C55E;
    }

    mat-dialog-actions {
      padding: 16px 24px;
      background: var(--bg-elevated);
      border-top: 1px solid var(--border-light);
    }

    /* Text Only Status Badges */
    .status-badge {
      font-size: 0.85rem;
      font-weight: 600;
      text-transform: uppercase;
      display: inline-block;
    }
    
    .status-badge[data-status="Created"] { color: #FBBF24; }
    .status-badge[data-status="Approved"] { color: #06B6D4; }

    .status-badge[data-status="Packed"],
    .status-badge[data-status="Shipped"] { color: #A78BFA; }

    .status-badge[data-status="Delivered"],
    .status-badge[data-status="Paid"] { color: #22C55E; }

    .status-badge[data-status="Cancelled"],
    .status-badge[data-status="Refunded"] { color: #F87171; }

    .status-badge[data-status="Pending"] { color: #D97706; }

    .invoice-section {
      margin-top: 24px;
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
      background: var(--bg-elevated);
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
      margin-top: 24px;
      padding: 16px;
      background: var(--bg-elevated);
      border-radius: 8px;
      color: var(--text-muted);
      font-style: italic;
    }

    .no-invoice mat-icon {
      color: var(--text-muted);
    }
  `]
})
export class OrderDetailsDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<OrderDetailsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { order: OrderListDto }
  ) { }

  printInvoice() {
    window.print();
  }
}
