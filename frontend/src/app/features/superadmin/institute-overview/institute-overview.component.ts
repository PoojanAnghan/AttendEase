import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SuperAdminService } from '../../../core/services/superadmin.service';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-institute-overview',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './institute-overview.component.html',
  styleUrls: ['./institute-overview.component.css']
})
export class InstituteOverviewComponent implements OnInit {
  institute: any = null;
  overview: any = null;
  loading: boolean = true;
  error: string | null = null;
  activeTab: string = 'summary';

  // Edit Owner Modal State
  showEditOwnerModal: boolean = false;
  selectedOwner: any = { name: '', email: '', phone: '', password: '' };
  showOwnerPassword: boolean = false;
  savingOwner: boolean = false;

  constructor(
    private superAdminService: SuperAdminService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.fetchOverview(id);
    } else {
      this.error = "No Institute ID provided in route.";
      this.loading = false;
    }
  }

  fetchOverview(id: string): void {
    this.superAdminService.getInstituteOverview(id).subscribe({
      next: (res) => {
        this.institute = res.institute;
        this.overview = res.overview;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || "Failed to load institute overview.";
        this.loading = false;
      }
    });
  }

  setTab(tabName: string): void {
    this.activeTab = tabName;
  }

  openEditOwnerModal(owner: any): void {
    // Copy the original owner data
    this.selectedOwner = { ...owner, password: '' }; // Keep password empty initially
    this.showOwnerPassword = false;
    this.showEditOwnerModal = true;
  }

  closeEditOwnerModal(): void {
    this.showEditOwnerModal = false;
    this.selectedOwner = { name: '', email: '', phone: '', password: '' };
    this.showOwnerPassword = false;
  }

  toggleOwnerPasswordVisibility(): void {
    this.showOwnerPassword = !this.showOwnerPassword;
  }

  updateOwner(): void {
    this.savingOwner = true;
    const updateData: any = {
      name: this.selectedOwner.name,
      email: this.selectedOwner.email,
      phone: this.selectedOwner.phone,
    };
    if (this.selectedOwner.password) {
      updateData.password = this.selectedOwner.password;
    }

    this.superAdminService.updateInstituteOwner(this.institute._id, this.selectedOwner._id, updateData).subscribe({
      next: () => {
        this.savingOwner = false;
        this.closeEditOwnerModal();
        // Refresh overview data
        this.fetchOverview(this.institute._id);
      },
      error: (err) => {
        this.savingOwner = false;
        alert(err.error?.message || "Failed to update owner details.");
      }
    });
  }
}
