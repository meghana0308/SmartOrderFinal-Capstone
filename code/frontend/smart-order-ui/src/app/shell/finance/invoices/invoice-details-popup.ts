import { Component, inject, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { FinanceService } from '../../../core/services/finance-service';
import { InvoiceDetailDto } from '../../../models/invoice.model';
import { ChangeDetectorRef } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-invoice-details-popup',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatDividerModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './invoice-details-popup.html',
  styleUrls: ['./invoice-details-popup.css']
})
export class InvoiceDetailsPopupComponent {
  private financeService = inject(FinanceService);
  private cd = inject(ChangeDetectorRef);
  public dialogRef = inject(MatDialogRef<InvoiceDetailsPopupComponent>);

  invoice: InvoiceDetailDto | null = null;
  displayedColumns = ['product', 'qty', 'unitPrice', 'lineTotal'];

  constructor(@Inject(MAT_DIALOG_DATA) private data: { invoiceId: number }) {
    this.loadInvoice(data.invoiceId);
  }

  loadInvoice(id: number) {
    this.financeService.getInvoiceById(id).subscribe((res) => {
      this.invoice = res;
      this.cd.detectChanges(); // update view safely
    });
  }

  printInvoice() {
    window.print();
  }

  close() {
    this.dialogRef.close();
  }
}
