import { Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router'
import { NavbarComponent } from '../../../layout/navbar/navbar'
@Component({
  selector: 'app-sales-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NavbarComponent
  ],
  templateUrl: './sales-shell.html',
  styleUrl: './sales-shell.css'
})
export class SalesShellComponent { }
