import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Warehouse {
    id: number;
    name: string;
    location: string;
}

export interface CreateWarehouseDto {
    name: string;
    location: string;
}

export interface UpdateWarehouseDto {
    name: string;
    location: string;
}

@Injectable({
    providedIn: 'root'
})
export class WarehouseService {
    private readonly apiUrl = 'https://localhost:7267/api/warehouses';

    constructor(private http: HttpClient) { }

    getAll(): Observable<Warehouse[]> {
        return this.http.get<Warehouse[]>(this.apiUrl);
    }

    create(dto: CreateWarehouseDto): Observable<Warehouse> {
        return this.http.post<Warehouse>(this.apiUrl, dto);
    }

    update(id: number, dto: UpdateWarehouseDto): Observable<Warehouse> {
        return this.http.put<Warehouse>(`${this.apiUrl}/${id}`, dto);
    }

    delete(id: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }
}
