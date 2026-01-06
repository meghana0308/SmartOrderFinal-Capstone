import { Component, OnInit, AfterViewInit, inject, ViewChild, ChangeDetectorRef, NgZone } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FinanceService } from '../../../core/services/finance-service';
import { InvoiceListDto } from '../../../models/invoice.model';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { RouterModule } from '@angular/router';
import { InvoiceDetailsPopupComponent } from '../invoices/invoice-details-popup';

@Component({
    selector: 'app-finance-dashboard',
    standalone: true,
    imports: [
        CommonModule,
        MatCardModule,
        MatIconModule,
        MatButtonModule,
        MatTableModule,
        MatPaginatorModule,
        MatSortModule,
        MatDialogModule,
        CurrencyPipe,
        DatePipe,
        BaseChartDirective,
        RouterModule
    ],
    templateUrl: './finance-dashboard.html',
    styleUrls: ['./finance-dashboard.css']
})
export class FinanceDashboardComponent implements OnInit, AfterViewInit {
    private service = inject(FinanceService);
    private dialog = inject(MatDialog);
    private cdr = inject(ChangeDetectorRef);
    private zone = inject(NgZone);

    // Metrics
    totalRevenue = 0;
    totalInvoices = 0;
    avgInvoiceValue = 0;

    // Data Source for Table
    dataSource = new MatTableDataSource<InvoiceListDto>([]);
    displayedColumns: string[] = ['invoiceId', 'orderId', 'invoiceDate', 'totalAmount', 'paymentStatus', 'actions'];

    @ViewChild(MatPaginator) paginator!: MatPaginator;
    @ViewChild(MatSort) sort!: MatSort;

    // Chart Config (Revenue Trend)
    public lineChartData: ChartConfiguration<'line'>['data'] = {
        labels: [],
        datasets: [{
            data: [],
            label: 'Daily Revenue',
            fill: true,
            tension: 0.4,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            pointBackgroundColor: '#10b981',
            pointBorderColor: '#fff',
            pointHoverBackgroundColor: '#fff',
            pointHoverBorderColor: '#10b981'
        }]
    };

    public lineChartOptions: ChartConfiguration<'line'>['options'] = {
        responsive: true,
        animation: false,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: { mode: 'index', intersect: false }
        },
        scales: {
            x: { grid: { display: false }, ticks: { color: '#a1a1aa' } },
            y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#a1a1aa' }, beginAtZero: true }
        }
    };

    ngOnInit() {
        this.service.getInvoices().subscribe(res => {
            // NUCLEAR OPTION: Wrap in NgZone.run to guarantee change detection
            this.zone.run(() => {
                this.processData(res);
            });
        });
    }

    ngAfterViewInit() {
        setTimeout(() => {
            this.paginator.pageSize = 5;
            this.dataSource.paginator = this.paginator;
            this.dataSource.sort = this.sort;
        });
    }

    processData(invoices: InvoiceListDto[]) {
        this.totalInvoices = invoices.length;
        this.totalRevenue = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
        this.avgInvoiceValue = this.totalInvoices > 0 ? this.totalRevenue / this.totalInvoices : 0;

        // Update Table DataSource
        this.dataSource.data = invoices;

        // Prepare Revenue Trend Chart Data
        const revenueByDate = new Map<string, number>();
        const sortedInvoices = [...invoices].sort((a, b) => new Date(a.invoiceDate).getTime() - new Date(b.invoiceDate).getTime());

        sortedInvoices.forEach(inv => {
            const dateKey = new Date(inv.invoiceDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            const current = revenueByDate.get(dateKey) || 0;
            revenueByDate.set(dateKey, current + inv.totalAmount);
        });

        this.lineChartData = {
            labels: Array.from(revenueByDate.keys()),
            datasets: [{
                data: Array.from(revenueByDate.values()),
                label: 'Revenue',
                fill: true,
                tension: 0.4,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                pointBackgroundColor: '#10b981',
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        };

        this.cdr.detectChanges();
    }

    viewInvoice(invoiceId: number) {
        this.dialog.open(InvoiceDetailsPopupComponent, {
            data: { invoiceId },
            width: '600px',
        });
    }
}
