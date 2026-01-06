import { Component, Inject, OnInit } from '@angular/core'
import { CommonModule } from '@angular/common'
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatInputModule } from '@angular/material/input'
import { MatButtonModule } from '@angular/material/button'
import { MatSelectModule } from '@angular/material/select'
import { MatIconModule } from '@angular/material/icon'
import { FormsModule } from '@angular/forms'
import { ProductService } from '../../../../core/services/product-service'
import { CategoryService, Category } from '../../../../core/services/category-service'
import { WarehouseService } from '../../../../core/services/warehouse-service'
import { Warehouse } from '../../../../models/warehouse.model'

@Component({
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatDialogModule,
    MatIconModule
  ],
  templateUrl: './product-dialog.html',
  styleUrl: './product-dialog.css'
})
export class ProductDialogComponent implements OnInit {

  name = ''
  unitPrice = 0
  categoryId!: number
  warehouseId!: number

  categories: Category[] = []
  warehouses: Warehouse[] = []
  isEditMode = false

  constructor(
    private dialogRef: MatDialogRef<ProductDialogComponent>,
    private productService: ProductService,
    private categoryService: CategoryService,
    private warehouseService: WarehouseService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) { }

  ngOnInit() {
    this.loadCategories()
    this.loadWarehouses()

    if (this.data?.product) {
      this.isEditMode = true
      this.name = this.data.product.name
      this.unitPrice = this.data.product.unitPrice
      this.categoryId = this.data.product.categoryId
      this.warehouseId = this.data.product.warehouseId
    }
  }

  loadCategories() {
    this.categoryService.getAll().subscribe(res => {
      this.categories = res
    })
  }

  loadWarehouses() {
    this.warehouseService.getAll().subscribe(res => {
      this.warehouses = res
    })
  }

  save() {
    const payload: any = {
      name: this.name,
      unitPrice: this.unitPrice,
      categoryId: this.categoryId
    }

    if (this.data?.product) {
      // Edit mode - don't change warehouse
      this.productService
        .update(this.data.product.id, payload)
        .subscribe(() => this.dialogRef.close(true))
    } else {
      // Create mode - include warehouse
      payload.warehouseId = this.warehouseId
      this.productService
        .create(payload)
        .subscribe(() => this.dialogRef.close(true))
    }
  }

  cancel() {
    this.dialogRef.close()
  }
}
