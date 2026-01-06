import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormsModule } from '@angular/forms';
import { OrderListDto } from '../../../models/order.model';

@Component({
    selector: 'app-update-status-dialog',
    standalone: true,
    imports: [CommonModule, MatDialogModule, MatButtonModule, MatSelectModule, MatFormFieldModule, FormsModule],
    template: `
    <h2 mat-dialog-title>Update Order Status</h2>
    <div mat-dialog-content>
      <p class="dialog-subtitle">Select the new status for Order <strong>#{{data.order.orderId}}</strong></p>
      
      <mat-form-field appearance="outline" class="full-width">
        <mat-label>Order Status</mat-label>
        <mat-select [(ngModel)]="selectedStatus">
          <mat-option *ngFor="let status of data.statusOptions" [value]="status">
            {{status}}
          </mat-option>
        </mat-select>
      </mat-form-field>
    </div>
    <div mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-raised-button color="primary" [mat-dialog-close]="selectedStatus" [disabled]="!selectedStatus || selectedStatus === data.order.status">
        Update Status
      </button>
    </div>
  `,
    styles: [`
    .full-width {
      width: 100%;
      margin-top: 16px;
    }
    .dialog-subtitle {
      margin-bottom: 8px;
      color: var(--text-secondary);
    }
  `]
})
export class UpdateStatusDialogComponent {
    selectedStatus: string;

    constructor(
        public dialogRef: MatDialogRef<UpdateStatusDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: { order: OrderListDto, statusOptions: string[] }
    ) {
        this.selectedStatus = data.order.status;
    }
}
