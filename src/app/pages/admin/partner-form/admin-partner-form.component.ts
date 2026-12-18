import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { form, FormField, required } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { UserResponse } from '@core/interfaces/admin/users.interface';
import { PartnerRequest } from '@core/interfaces/partner.interface';
import { AdminService } from '@core/services/admin/admin.service';
import { PartnersAdminService } from '@core/services/admin/partners.service';
import { ToastService } from '@core/services/toast.service';
import { HlmAutocompleteImports } from '@spartan-ng/helm/autocomplete';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSkeletonImports } from '@spartan-ng/helm/skeleton';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { blankToNull, errorMessage } from '@utils/companies';

interface PartnerFormModel {
  company_name: string;
  website: string;
  phone_number: string;
  iban: string;
  discount_percent: string;
  is_active: boolean;
  note: string;
}

@Component({
  selector: 'app-admin-partner-form',
  imports: [
    FormField,
    HlmAutocompleteImports,
    HlmButtonImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmLabelImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmSwitchImports,
    HlmTextareaImports,
  ],
  templateUrl: './admin-partner-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminPartnerFormComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly adminService = inject(AdminService);
  private readonly partnersService = inject(PartnersAdminService);
  private readonly toastService = inject(ToastService);
  private searchTimer?: number;

  readonly partnerId = Number(this.route.snapshot.paramMap.get('id')) || null;
  readonly isEditMode = this.partnerId !== null;

  readonly submitted = signal(false);
  readonly isSaving = signal(false);
  readonly isLoading = signal(this.isEditMode);
  readonly accountLabel = signal('');

  readonly selectedUser = signal<UserResponse | null>(null);
  readonly userQuery = signal('');
  private readonly userTerm = signal('');
  readonly userToString = (user: UserResponse) => (user ? `${user.name} · ${user.email}` : '');

  readonly usersResource = rxResource({
    params: () => this.userTerm() || undefined,
    stream: ({ params }) =>
      params
        ? this.adminService.searchUsers(
            new URLSearchParams({ email: params, role: 'user', limit: '8' }).toString(),
          )
        : of(undefined),
  });

  readonly userResults = computed<UserResponse[]>(() =>
    this.usersResource.hasValue() ? (this.usersResource.value()?.users ?? []) : [],
  );

  readonly model = signal<PartnerFormModel>({
    company_name: '',
    website: '',
    phone_number: '',
    iban: '',
    discount_percent: '15',
    is_active: true,
    note: '',
  });

  readonly partnerForm = form(this.model, (path) => {
    required(path.company_name, { message: 'კომპანიის დასახელება აუცილებელია' });
    required(path.discount_percent, { message: 'ფასდაკლება აუცილებელია' });
  });

  constructor() {
    if (this.partnerId !== null) {
      this.partnersService.getPartner(this.partnerId).subscribe({
        next: (partner) => {
          this.model.set({
            company_name: partner.company_name,
            website: partner.website ?? '',
            phone_number: partner.phone_number ?? '',
            iban: partner.iban ?? '',
            discount_percent: String(Number(partner.discount_percent)),
            is_active: partner.is_active,
            note: partner.note ?? '',
          });
          this.accountLabel.set(`${partner.name} · ${partner.email}`);
          this.isLoading.set(false);
        },
        error: () => {
          this.toastService.add('შეცდომა', 'პარტნიორი ვერ მოიძებნა', 4000, 'error');
          this.router.navigate(['/admin/partners']);
        },
      });
    }
  }

  onUserSearch(value: string): void {
    this.userQuery.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => this.userTerm.set(value.trim()), 300);
  }

  onUserPicked(user: UserResponse | null | undefined): void {
    this.selectedUser.set(user ?? null);
    if (user && !this.model().company_name) {
      this.partnerForm.company_name().value.set(user.name);
    }
  }

  onSubmit(event?: Event): void {
    event?.preventDefault();
    this.submitted.set(true);

    if (!this.isEditMode && !this.selectedUser()) {
      this.toastService.add('შეცდომა', 'აირჩიეთ მომხმარებელი', 4000, 'error');
      return;
    }
    if (this.partnerForm().invalid()) {
      const first = this.partnerForm().errorSummary()[0]?.message;
      this.toastService.add('შეცდომა', first || 'შეავსეთ აუცილებელი ველები', 4000, 'error');
      return;
    }

    const value = this.model();
    const discount = Number(value.discount_percent.replace(',', '.'));
    if (!Number.isFinite(discount) || discount < 0 || discount >= 100) {
      this.toastService.add('შეცდომა', 'ფასდაკლება უნდა იყოს 0-დან 100%-მდე', 4000, 'error');
      return;
    }

    const payload: PartnerRequest = {
      user_id: this.selectedUser()?.id,
      company_name: value.company_name.trim(),
      website: blankToNull(value.website),
      phone_number: blankToNull(value.phone_number),
      iban: blankToNull(value.iban),
      discount_percent: discount,
      is_active: value.is_active,
      note: blankToNull(value.note),
    };

    this.isSaving.set(true);
    const request = this.partnerId
      ? this.partnersService.updatePartner(this.partnerId, payload)
      : this.partnersService.createPartner(payload);

    request.subscribe({
      next: (partner) => {
        this.isSaving.set(false);
        this.toastService.add(
          'წარმატება',
          this.isEditMode ? 'პარტნიორი განახლდა' : 'პარტნიორი დაემატა. ცვლილება ძალაში შევა მომხმარებლის ხელახალი შესვლისას',
          5000,
          'success',
        );
        this.router.navigate(['/admin/partners', partner.user_id]);
      },
      error: (error) => {
        this.isSaving.set(false);
        this.toastService.add('შეცდომა', errorMessage(error, 'შენახვა ვერ მოხერხდა'), 5000, 'error');
      },
    });
  }

  cancel(): void {
    this.router.navigate(this.partnerId ? ['/admin/partners', this.partnerId] : ['/admin/partners']);
  }
}
