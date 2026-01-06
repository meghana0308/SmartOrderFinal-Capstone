import { AfterViewInit, Component, ViewChild, ChangeDetectorRef } from '@angular/core'
import { CommonModule } from '@angular/common'
import { MatTableDataSource, MatTableModule } from '@angular/material/table'
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator'
import { MatSort, MatSortModule } from '@angular/material/sort'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatInputModule } from '@angular/material/input'
import { MatIconModule } from '@angular/material/icon'
import { MatButtonModule } from '@angular/material/button'
import { CategoryService, Category } from '../../../core/services/category-service'
import { MatDialog, MatDialogModule } from '@angular/material/dialog'
import { CategoryDialogComponent } from './category-dialog'

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatButtonModule,
    MatDialogModule
  ],
  templateUrl: './categories.html',
  styleUrl: './categories.css'
})
export class CategoriesComponent implements AfterViewInit {

  displayedColumns = ['id', 'name', 'actions']
  dataSource = new MatTableDataSource<Category>()

  @ViewChild(MatPaginator) paginator!: MatPaginator
  @ViewChild(MatSort) sort!: MatSort

  constructor(
    private categoryService: CategoryService,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) { }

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
  }

  ngAfterViewInit() {
    this.loadCategories()
  }

  loadCategories() {
    this.categoryService.getAll().subscribe(res => {
      this.dataSource.data = res
      this.dataSource.paginator = this.paginator
      this.dataSource.sort = this.sort
    })
  }

  applyFilter(e: any) {
    this.dataSource.filter = e.target.value.trim().toLowerCase()
  }

  addCategory() {
    this.dialog.open(CategoryDialogComponent)
      .afterClosed()
      .subscribe(r => {
        if (r) {
          this.loadCategories()
          this.showMessage('success', 'Category added successfully')
        }
      })
  }

  editCategory(category: Category) {
    this.dialog.open(CategoryDialogComponent, { data: { category } })
      .afterClosed()
      .subscribe(r => {
        if (r) {
          this.loadCategories()
          this.showMessage('success', 'Category updated successfully')
        }
      })
  }

  deleteCategory(category: Category) {
    if (!confirm(`Delete category "${category.name}"?`)) return
    this.categoryService.delete(category.id).subscribe({
      next: () => {
        this.loadCategories()
        this.showMessage('success', 'Category deleted successfully')
      },
      error: err => this.showMessage('error', err?.message || 'Error deleting category')
    })
  }
}
