import { Component, ChangeDetectorRef } from '@angular/core'
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms'
import { Router, RouterModule } from '@angular/router'
import { CommonModule } from '@angular/common'
import { AuthService } from '../../core/services/auth-service'

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.html'
})
export class RegisterComponent {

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
      fullName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    })
  }

  register(event?: Event) {
    if (event) event.preventDefault();
    if (this.form.invalid) return

    const payload = {
      fullName: this.form.controls.fullName.value!,
      email: this.form.controls.email.value!,
      password: this.form.controls.password.value!
    }

    this.auth.register(payload).subscribe({
      next: () => {
        this.success = 'Registration successful! Redirecting to login...'
        console.log('REGISTER SUCCESS:', this.success)
        this.cdr.detectChanges(); // Force update

        setTimeout(() => {
          this.router.navigateByUrl('/login')
        }, 1500)
      },
      error: err => {
        this.error = err?.error?.message || 'Registration failed'
      }
    })
  }

}
