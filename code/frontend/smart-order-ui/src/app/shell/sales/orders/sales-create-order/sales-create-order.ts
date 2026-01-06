import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core'
import { CommonModule, CurrencyPipe } from '@angular/common'
import { RouterLink } from '@angular/router'
import { FormBuilder, FormArray, ReactiveFormsModule, Validators } from '@angular/forms'
import { MatIconModule } from '@angular/material/icon'

import { ProductService } from '../../../../core/services/product-service'
import { OrderService } from '../../../../core/services/order-service'
import { CustomerLookupService } from '../../../../core/services/sales-only-service'
import { CreateOrderDto } from '../../../../models/order.model'
import { AdminUser } from '../../../../models/admin-user.model'
type PaymentMode = 'PayLater' | 'PayNow'

import { MatSelectModule } from '@angular/material/select'

@Component({
  standalone: true,
  selector: 'app-sales-create-order',
  imports: [CommonModule, ReactiveFormsModule, CurrencyPipe, RouterLink, MatIconModule, MatSelectModule],
  templateUrl: './sales-create-order.html',
  styleUrls: ['./sales-create-order.css']
})
export class SalesCreateOrderComponent implements OnInit {

  products: any[] = []
  customers: AdminUser[] = []

  loadingProducts = false
  loadingCustomers = false
  submitting = false

  private fb = inject(FormBuilder)
  private productService = inject(ProductService)
  private orderService = inject(OrderService)
  private customerService = inject(CustomerLookupService)
  private cdr = inject(ChangeDetectorRef)


  readonly form = this.fb.group({
    customerId: [null, Validators.required],
    paymentMode: ['PayLater', Validators.required],
    items: this.fb.array([])
  })

  // ...
  success = ''
  error = ''

  ngOnInit() {
    this.loadProducts()
    this.loadCustomers()
    this.addItem()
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


  get items() {
    return this.form.get('items') as FormArray
  }

  newItem() {
    return this.fb.group({
      productId: [null, Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]]
    })
  }

  addItem() {
    this.items.push(this.newItem())
  }

  removeItem(index: number) {
    this.items.removeAt(index)
    this.validateSameWarehouse()
  }


  submit() {
    this.validateSameWarehouse();
    if (this.form.invalid || this.warehouseError) return

    this.submitting = true
    const v = this.form.value

    const payload: CreateOrderDto = {
      customerId: v.customerId!,
      paymentMode: v.paymentMode as PaymentMode,
      items: (v.items ?? []).map((i: any) => ({
        productId: Number(i.productId),
        quantity: Number(i.quantity)
      }))
    }


    this.orderService.createOrder(payload).subscribe({
      next: res => {
        this.showMessage('success', res.message || 'Order created successfully')
        this.form.reset({ paymentMode: 'PayLater' })
        this.items.clear()
        this.addItem()
        this.warehouseError = null;
        this.selectedWarehouseId = null;
        this.submitting = false
      },
      error: err => {
        this.showMessage('error', err.error?.message || 'Failed to create order')
        this.submitting = false
      }
    })
  }

  loadProducts() {
    this.loadingProducts = true
    this.productService.getAll().subscribe({
      next: res => {
        this.products = res
        this.loadingProducts = false
        this.cdr.detectChanges() // Force updated view
      },
      error: () => {
        this.loadingProducts = false
        this.cdr.detectChanges()
      }
    })
  }

  loadCustomers() {
    this.loadingCustomers = true
    this.customerService.getCustomers().subscribe({
      next: res => {
        this.customers = res
        this.loadingCustomers = false
        this.cdr.detectChanges() // Force updated view
      },
      error: () => {
        this.loadingCustomers = false
        this.cdr.detectChanges()
      }
    })
  }


  getItemTotal(item: any) {
    const product = this.products.find(p => p.id === item.get('productId')?.value)
    return (product?.unitPrice ?? 0) * item.get('quantity')?.value
  }

  get totalAmount() {
    return this.items.controls.reduce(
      (sum, item) => sum + this.getItemTotal(item),
      0
    )
  }

  validateQuantity(index: number) {
    const control = this.items.at(index).get('quantity')
    if (control && (control.value < 1 || !control.value)) {
      control.setValue(1)
    }
  }

  warehouseError: string | null = null;
  selectedWarehouseId: number | null = null;

  validateSameWarehouse() {
    this.warehouseError = null;
    this.selectedWarehouseId = null;

    const selectedProducts = this.items.controls
      .map(control => {
        const pid = control.get('productId')?.value;
        return this.products.find(p => p.id === pid);
      })
      .filter(p => !!p);

    if (selectedProducts.length === 0) return;

    const firstWarehouseId = selectedProducts[0].warehouseId;
    this.selectedWarehouseId = firstWarehouseId;

    const hasMixedWarehouses = selectedProducts.some(p => p.warehouseId !== firstWarehouseId);

    if (hasMixedWarehouses) {
      this.warehouseError = 'All products in an order must belong to the same warehouse.';
    }
  }

  // Helpers for MatSelectTrigger
  getCustomerName(userId: any): string {
    const c = this.customers.find(x => x.userId === userId)
    return c?.fullName ?? ''
  }

  getProductName(id: any): string {
    const p = this.products.find(x => x.id === id)
    return p ? p.name : ''
  }

  onProductChange() {
    this.validateSameWarehouse();
  }




}
