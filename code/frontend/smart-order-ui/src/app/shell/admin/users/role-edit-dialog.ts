import { Component, Inject, OnInit } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog'
import { MatSelectModule } from '@angular/material/select'
import { MatButtonModule } from '@angular/material/button'
import { MatIconModule } from '@angular/material/icon'
import { WarehouseService } from '../../../core/services/warehouse-service'
import { Warehouse } from '../../../models/warehouse.model'

@Component({
    selector: 'app-role-edit-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatDialogModule,
        MatSelectModule,
        MatButtonModule,
        MatIconModule
    ],
    templateUrl: './role-edit-dialog.html',
    styleUrl: './role-edit-dialog.css'
})
export class RoleEditDialogComponent implements OnInit {
    selectedRole: string
    selectedWarehouseId?: number
    warehouses: Warehouse[] = []

    roles = [
        'Admin',
        'Customer',
        'SalesExecutive',
        'WarehouseManager',
        'FinanceOfficer'
    ]

    constructor(
        private dialogRef: MatDialogRef<RoleEditDialogComponent>,
        private warehouseService: WarehouseService,
        @Inject(MAT_DIALOG_DATA) public data: { user: any }
    ) {
        this.selectedRole = data.user.role
        this.selectedWarehouseId = data.user.warehouseId
    }

    ngOnInit() {
        this.warehouseService.getAll().subscribe({
            next: warehouses => this.warehouses = warehouses,
            error: () => console.error('Failed to load warehouses')
        })
    }

    get isWarehouseManager(): boolean {
        return this.selectedRole === 'WarehouseManager'
    }

    save() {
        if (this.selectedRole !== this.data.user.role ||
            (this.isWarehouseManager && this.selectedWarehouseId !== this.data.user.warehouseId)) {
            this.dialogRef.close({
                newRole: this.selectedRole,
                warehouseId: this.isWarehouseManager ? this.selectedWarehouseId : undefined
            })
        }
    }

    cancel() {
        this.dialogRef.close()
    }
}
