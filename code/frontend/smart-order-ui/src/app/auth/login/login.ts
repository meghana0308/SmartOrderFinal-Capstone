import { Component, ChangeDetectorRef } from '@angular/core'
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms'
import { Router, RouterModule } from '@angular/router'
import { CommonModule } from '@angular/common'
import { AuthService } from '../../core/services/auth-service'

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.html'
})
export class LoginComponent {

  form
  error = ''
  success = ''

  constructor(
    private readonly fb: FormBuilder,
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    })
  }

  login() {
    if (this.form.invalid) {
      this.error = 'Please enter valid email and password'
      return
    }

    const payload = {
      email: this.form.controls.email.value!,
      password: this.form.controls.password.value!
    }

    this.auth.login(payload).subscribe({
      next: res => {
        this.auth.saveToken(res.token)
        this.success = 'Login successful! Redirecting...'
        console.log('LOGIN SUCCESS:', this.success)
        this.cdr.detectChanges(); // Force update

        // Delay navigation to show success message
        setTimeout(() => {
          const role = this.auth.getRole()
          console.log('ROLE AFTER LOGIN:', role)

          switch (role) {
            case 'Admin': this.router.navigate(['/admin']); break
            case 'SalesExecutive': this.router.navigate(['/sales']); break
            case 'WarehouseManager': this.router.navigate(['/warehouse']); break
            case 'FinanceOfficer': this.router.navigate(['/finance']); break
            default: this.router.navigate(['/customer'])
          }
        }, 1500)
      },
      error: () => {
        this.error = 'Invalid email or password'
      }
    })
  }
}
