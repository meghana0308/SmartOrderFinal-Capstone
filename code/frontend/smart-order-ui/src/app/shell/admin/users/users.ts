import {
  Component,
  OnInit,
  ViewChild,
  ChangeDetectorRef
} from '@angular/core'
import { CommonModule } from '@angular/common'

import { MatTableModule } from '@angular/material/table'
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner'
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator'
import { MatSort, MatSortModule } from '@angular/material/sort'
import { MatDialog, MatDialogModule } from '@angular/material/dialog'
import { MatButtonModule } from '@angular/material/button'
import { MatTableDataSource } from '@angular/material/table'
import { MatIconModule } from '@angular/material/icon'
import { MatFormFieldModule } from '@angular/material/form-field'
import { MatSelectModule } from '@angular/material/select'
import { MatInputModule } from '@angular/material/input'

import { AdminUserService } from '../../../core/services/user-service'
import { AdminUser } from '../../../models/admin-user.model'
import { RoleEditDialogComponent } from './role-edit-dialog'

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatPaginatorModule,
    MatSortModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule
  ],
  templateUrl: './users.html',
  styleUrl: './users.css'
})
export class UsersComponent implements OnInit {

  dataSource = new MatTableDataSource<AdminUser>()
  allUsers: AdminUser[] = []
  loading = false

  columns = ['email', 'fullName', 'role', 'warehouse', 'actions']

  // Role filter options
  roleOptions = ['All', 'Admin', 'Customer', 'SalesExecutive', 'WarehouseManager', 'FinanceOfficer']
  selectedRole = 'All'

  @ViewChild(MatPaginator) paginator!: MatPaginator
  @ViewChild(MatSort) sort!: MatSort

  // ...
  success = ''
  error = ''

  constructor(
    private userService: AdminUserService,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadUsers()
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

  loadUsers() {
    this.loading = true

    this.userService.getAllUsers().subscribe({
      next: users => {
        this.allUsers = users
        this.applyRoleFilter()
        this.dataSource.paginator = this.paginator
        this.dataSource.sort = this.sort
        this.loading = false
      },
      error: () => {
        this.showMessage('error', 'Failed to load users')
        this.loading = false
      }
    })
  }

  applyRoleFilter() {
    if (this.selectedRole === 'All') {
      this.dataSource.data = this.allUsers
    } else {
      this.dataSource.data = this.allUsers.filter(u => u.role === this.selectedRole)
    }
  }

  onRoleFilterChange() {
    this.applyRoleFilter()
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage()
    }
  }

  applyFilter(event: Event) {
    const value = (event.target as HTMLInputElement).value
    this.dataSource.filter = value.trim().toLowerCase()
  }

  openEditRole(user: AdminUser) {
    const dialogRef = this.dialog.open(RoleEditDialogComponent, {
      data: { user }
    })

    dialogRef.afterClosed().subscribe(result => {
      if (result && result.newRole) {
        this.userService.changeUserRole(user.userId, result.newRole, result.warehouseId).subscribe({
          next: () => {
            user.role = result.newRole
            if (result.newRole === 'WarehouseManager') {
              user.warehouseId = result.warehouseId
              user.warehouseName = result.warehouseName // Assuming backend returns name or we can derive it? 
              // Actually warehouseName might not be in result directly unless returned by dialog.
              // For now, accept the role change as main feedback.
            } else {
              user.warehouseId = undefined
              user.warehouseName = undefined
            }
            this.showMessage('success', `Role updated to ${result.newRole}`)
            this.loadUsers() // Reload to get fully updated state
          },
          error: err => {
            this.showMessage('error', err.error?.message || 'Role change failed')
          }
        })
      }
    })
  }
}
