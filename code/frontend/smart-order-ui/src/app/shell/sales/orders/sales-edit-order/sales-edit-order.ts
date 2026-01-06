import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { FormsModule } from '@angular/forms';
import { SalesOrderService } from '../../../../core/services/sales-order-service';
import { ProductService, Product } from '../../../../core/services/product-service';
import { OrderListDto } from '../../../../models/sales-order.model';

type PaymentMode = 'PayLater' | 'PayNow';

@Component({
  standalone: true,
  selector: 'app-edit-order-dialog',
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatProgressSpinnerModule,
    CurrencyPipe,
    MatSelectModule
  ],
  templateUrl: './sales-edit-order.html',
  styleUrls: ['./sales-edit-order.css']
})
export class EditOrderDialogComponent implements OnInit {

  data = inject(MAT_DIALOG_DATA) as { order: OrderListDto };
  dialogRef = inject(MatDialogRef<EditOrderDialogComponent>);
  orderService = inject(SalesOrderService);
  productService = inject(ProductService);
  cdr = inject(ChangeDetectorRef);

  isLoading = true;
  products: Product[] = [];
  orderItems: { productId: number; quantity: number; unitPrice: number }[] = [];
  totalAmount = 0;
  paymentMode: PaymentMode = 'PayLater';

  constructor() { }

  ngOnInit() {
    this.productService.getAll().subscribe({
      next: (products) => {
        this.products = products;
        try {
          this.initializeForm();
        } catch (e) {
          console.error('Error initializing form', e);
        } finally {
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      },
      error: (err) => {
        console.error('Failed to load products', err);
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  initializeForm() {
    if (!this.data.order) return;

    // Map existing order items to the form structure
    // We try to find the product to get the current unit price
    const items = this.data.order.items || [];
    this.orderItems = items.map(i => {
      const prod = this.products.find(p => p.id === i.productId);
      return {
        productId: i.productId,
        quantity: i.quantity,
        unitPrice: prod?.unitPrice ?? i.unitPrice ?? 0 // Fallback to item price if product not found
      };
    });

    // Safely cast access to paymentMode if it's not on the main interface
    this.paymentMode = (this.data.order as any).paymentMode ?? 'PayLater';

    this.updateTotal();
  }

  onProductChange(index: number) {
    const productId = this.orderItems[index].productId;
    const prod = this.products.find(p => p.id === productId);

    if (prod) {
      this.orderItems[index].unitPrice = prod.unitPrice;
      this.updateTotal();
      this.validateSameWarehouse();
    }
  }

  get isValid(): boolean {
    return this.orderItems.length > 0 && this.orderItems.every(i => i.quantity > 0) && !this.warehouseError;
  }

  updateTotal() {
    this.totalAmount = this.orderItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  }

  addItem() {
    if (!this.products.length) return;
    const p = this.products[0];
    this.orderItems.push({ productId: p.id, quantity: 1, unitPrice: p.unitPrice });
    this.updateTotal();
    this.validateSameWarehouse();
  }

  removeItem(index: number) {
    this.orderItems.splice(index, 1);
    this.updateTotal();
    this.validateSameWarehouse();
  }

  save() {
    this.validateSameWarehouse();
    if (!this.isValid) return;

    const payload = {
      items: this.orderItems.map(i => ({ productId: i.productId, quantity: i.quantity })),
      paymentMode: this.paymentMode
    };

    this.orderService.updateOrder(this.data.order.orderId, payload).subscribe({
      next: () => this.dialogRef.close(true),
      error: err => console.error('Update failed', err)
    });
  }

  warehouseError: string | null = null;

  validateSameWarehouse() {
    this.warehouseError = null;
    if (this.orderItems.length === 0) return;

    const itemsWithProduct = this.orderItems.map(i => ({
      item: i,
      product: this.products.find(p => p.id === i.productId)
    })).filter(x => !!x.product);

    if (itemsWithProduct.length === 0) return;

    const firstWarehouseId = itemsWithProduct[0].product!.warehouseId;
    const hasMixed = itemsWithProduct.some(x => x.product!.warehouseId !== firstWarehouseId);

    if (hasMixed) {
      this.warehouseError = 'All products in an order must belong to the same warehouse.';
    }
  }

  getProductName(id: number): string {
    const p = this.products.find(x => x.id === id);
    return p ? p.name : '';
  }

  close() {
    this.dialogRef.close(false);
  }
}

