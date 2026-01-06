import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { WarehouseService, Warehouse } from '../../../core/services/warehouse.service';
import { WarehouseDialogComponent } from './warehouse-dialog.component';

@Component({
    selector: 'app-admin-warehouses',
    standalone: true,
    imports: [
        CommonModule,
        MatTableModule,
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        MatSnackBarModule
    ],
    templateUrl: './admin-warehouses.component.html',
    styleUrls: ['./admin-warehouses.component.css']
})
export class AdminWarehousesComponent implements OnInit {
    displayedColumns: string[] = ['id', 'name', 'location', 'actions'];
    dataSource = new MatTableDataSource<Warehouse>([]);

    success = '';
    error = '';

    constructor(
        private service: WarehouseService,
        private dialog: MatDialog
    ) { }

    ngOnInit() {
        this.loadWarehouses();
    }

    loadWarehouses() {
        this.service.getAll().subscribe({
            next: (res) => this.dataSource.data = res,
            error: () => this.showMessage('error', 'Failed to load warehouses')
        });
    }

    openCreateDialog() {
        const dialogRef = this.dialog.open(WarehouseDialogComponent, {
            width: '400px',
            data: { warehouse: { name: '', location: '' }, isEdit: false }
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.service.create(result).subscribe({
                    next: () => {
                        this.showMessage('success', 'Warehouse created successfully');
                        this.loadWarehouses();
                    },
                    error: (err) => this.showMessage('error', err.error || 'Failed to create warehouse')
                });
            }
        });
    }

    openEditDialog(warehouse: Warehouse) {
        const dialogRef = this.dialog.open(WarehouseDialogComponent, {
            width: '400px',
            data: { warehouse: { ...warehouse }, isEdit: true }
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.service.update(warehouse.id, result).subscribe({
                    next: () => {
                        this.showMessage('success', 'Warehouse updated successfully');
                        this.loadWarehouses();
                    },
                    error: () => this.showMessage('error', 'Failed to update warehouse')
                });
            }
        });
    }

    deleteWarehouse(id: number) {
        if (confirm('Are you sure you want to delete this warehouse?')) {
            this.service.delete(id).subscribe({
                next: () => {
                    this.showMessage('success', 'Warehouse deleted successfully');
                    this.loadWarehouses();
                },
                error: (err) => {
                    console.error('Delete error:', err);
                    this.showMessage('error', err.error?.message || 'Failed to delete warehouse');
                }
            });
        }
    }

    showMessage(type: 'success' | 'error', message: string) {
        if (type === 'success') {
            this.success = message;
            this.error = '';
        } else {
            this.error = message;
            this.success = '';
        }
        setTimeout(() => {
            this.success = '';
            this.error = '';
        }, 3000);
    }
}
