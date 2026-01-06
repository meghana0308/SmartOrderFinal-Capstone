
import { Component, Input, Output, EventEmitter, OnInit, ChangeDetectorRef } from '@angular/core'
import { FormBuilder, FormArray, ReactiveFormsModule, Validators } from '@angular/forms'
import { CommonModule } from '@angular/common'
import { catchError, finalize, of } from 'rxjs'
import { OrderListDto, UpdateOrderDto } from '../../../models/order.model'
import { ProductService } from '../../../core/services/product-service'
import { OrderService } from '../../../core/services/order-service'
import { MatSelectModule } from '@angular/material/select'

@Component({
  standalone: true,
  selector: 'app-edit-order',
  imports: [CommonModule, ReactiveFormsModule, MatSelectModule],
  styleUrl: './edit-order.css',
  templateUrl: './edit-order.html'
})
export class EditOrderComponent implements OnInit {
  @Input() order!: OrderListDto
  @Output() updated = new EventEmitter<void>()

  products: any[] = []
  errorMessage = ''
  submitting = false

  form: any

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private orderService: OrderService,
    private cdr: ChangeDetectorRef
  ) {
    this.form = this.fb.group({
      items: this.fb.array([]),
      paymentMode: ['PayLater']
    })
  }

  get items(): FormArray {
    return this.form.get('items') as FormArray
  }

  warehouseError: string | null = null;
  selectedWarehouseId: number | null = null;

  ngOnInit() {
    // Populate immediately
    if (this.order) {
      this.resetFormFromOrder()
    }

    // Load products and trigger detection
    this.productService.getAll().subscribe(p => {
      this.products = p
      this.cdr.detectChanges() // Force update to match select options
      this.validateSameWarehouse(); // Validate initial state
    })

    this.items.valueChanges.subscribe(() => this.validateSameWarehouse());
  }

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

  // Removed ngOnChanges as component is re-created each time


  resetFormFromOrder() {
    this.items.clear()

    if (this.order && this.order.items) {
      this.order.items.forEach(i => {
        this.items.push(this.fb.group({
          productId: [Number(i.productId), Validators.required],
          quantity: [Number(i.quantity), [Validators.required, Validators.min(1)]]
        }))
      })
    }
    // Also patch payment mode if available? OrderListDto might not have it, assuming default
  }

  addItem() {
    this.items.push(this.fb.group({
      productId: [null, Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]]
    }))
  }

  removeItem(index: number) {
    this.items.removeAt(index)
  }

  cancel() {
    this.updated.emit() // Or emit a separate close event if you prefer, but main component treats any event as closing editing mode
  }

  // ...
  success = ''
  error = ''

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
    if (type === 'success') {
      setTimeout(() => this.updated.emit(), 1500)
    }
  }

  getProductName(id: number): string {
    const p = this.products.find(x => x.id === id);
    return p ? p.name : '';
  }

  submit() {
    if (this.submitting) return
    this.errorMessage = ''

    this.validateSameWarehouse();
    if (this.warehouseError) return;

    if (this.form.invalid) {
      this.errorMessage = 'Fix form errors'
      return
    }

    const map = new Map<number, number>()
    for (const c of this.items.controls) {
      const pid = c.get('productId')!.value
      const qty = c.get('quantity')!.value
      if (!pid || qty <= 0) continue
      map.set(pid, (map.get(pid) || 0) + qty)
    }

    if (map.size === 0) {
      this.errorMessage = 'Order must contain at least one product'
      return
    }

    const payload: UpdateOrderDto = {
      items: Array.from(map.entries()).map(([productId, quantity]) => ({
        productId,
        quantity
      })),
      paymentMode: this.form.get('paymentMode')!.value as any
    }

    this.submitting = true

    this.orderService.updateOrder(this.order.orderId, payload)
      .pipe(
        catchError(err => {
          this.showMessage('error', err?.error?.message || 'Update failed')
          return of(null)
        }),
        finalize(() => {
          this.submitting = false
        })
      )
      .subscribe(res => {
        if (res) {
          this.showMessage('success', 'Order updated successfully')
        }
      })
  }
}

