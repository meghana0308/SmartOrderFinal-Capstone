import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core'
import { FormBuilder, FormArray, ReactiveFormsModule, Validators } from '@angular/forms'
import { CommonModule, CurrencyPipe } from '@angular/common'
import { ProductService } from '../../../core/services/product-service'
import { OrderService } from '../../../core/services/order-service'
import { CreateOrderDto } from '../../../models/order.model'
import { MatSelectModule } from '@angular/material/select'
import { MatIconModule } from '@angular/material/icon'

@Component({
  standalone: true,
  selector: 'app-create-order',
  styleUrl: './create-order.css',
  templateUrl: './create-order.html',
  imports: [CommonModule, ReactiveFormsModule, CurrencyPipe, MatSelectModule, MatIconModule]
})
export class CreateOrderComponent implements OnInit {
  products: any[] = []
  loadingProducts = false
  submitting = false
  warehouseError: string | null = null

  private readonly fb = inject(FormBuilder)
  private readonly productService = inject(ProductService)
  private readonly orderService = inject(OrderService)
  private readonly cdr = inject(ChangeDetectorRef)

  readonly form = this.fb.group({
    items: this.fb.array([]),
    paymentMode: ['PayLater', Validators.required]
  })

  // ...
  success = ''
  error = ''

  ngOnInit() {
    this.loadProducts()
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


  get items() { return this.form.get('items') as FormArray }

  newItem() {
    return this.fb.group({
      productId: [null, Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]]
    })
  }

  addItem() { this.items.push(this.newItem()) }

  removeItem(index: number) {
    this.items.removeAt(index)
    this.validateSameWarehouse()
  }


  submit() {
    if (!this.canSubmit) return
    this.submitting = true

    const formValue = this.form.value
    const mode: 'PayNow' | 'PayLater' = formValue.paymentMode === 'PayNow' ? 'PayNow' : 'PayLater'

    const payload: CreateOrderDto = {
      items: (formValue.items ?? []).map((i: any) => ({
        productId: Number(i.productId),
        quantity: Number(i.quantity)
      })),

      paymentMode: mode
    }

    this.orderService.createOrder(payload).subscribe({
      next: (res) => {
        this.showMessage('success', res.message || 'Order created successfully')
        this.form.reset({ paymentMode: 'PayLater' })
        this.items.clear()
        this.addItem()
        this.warehouseError = null
        this.submitting = false
      },
      error: (err) => {
        this.showMessage('error', err.error?.message || 'Error creating order')
        this.submitting = false
      }
    })
  }


  loadProducts() {
    this.loadingProducts = true
    this.productService.getAll().subscribe({
      next: (res) => {
        this.products = res
        this.loadingProducts = false
        this.cdr.detectChanges()
      },
      error: () => {
        this.loadingProducts = false
        this.cdr.detectChanges()
      }
    })
  }

  getProductName(id: any): string {
    const p = this.products.find(x => x.id === id)
    return p ? p.name : ''
  }

  getProductWarehouse(id: any): string {
    const p = this.products.find(x => x.id === id)
    return p?.warehouseName || ''
  }

  getItemTotal(item: any) {
    const product = this.products.find(p => p.id === item.get('productId')?.value)
    return (product?.unitPrice ?? 0) * item.get('quantity')?.value
  }

  get totalAmount() {
    return this.items.controls.reduce((sum, item) => sum + this.getItemTotal(item), 0)
  }

  validateQuantity(index: number) {
    const control = this.items.at(index).get('quantity')
    if (control && (control.value < 1 || !control.value)) {
      control.setValue(1)
    }
  }

  onProductSelect() {
    this.validateSameWarehouse()
  }

  validateSameWarehouse(): boolean {
    this.warehouseError = null

    const selectedProductIds = this.items.controls
      .map(item => item.get('productId')?.value)
      .filter(id => id != null)

    if (selectedProductIds.length < 2) return true

    const warehouseIds = new Set<number>()
    for (const productId of selectedProductIds) {
      const product = this.products.find(p => p.id === productId)
      if (product?.warehouseId) {
        warehouseIds.add(product.warehouseId)
      }
    }

    if (warehouseIds.size > 1) {
      this.warehouseError = 'All products must be from the same warehouse. Please remove products from different warehouses.'
      return false
    }

    return true
  }

  get canSubmit(): boolean {
    return this.form.valid &&
      this.items.length > 0 &&
      !this.warehouseError &&
      this.validateSameWarehouse()
  }


}
