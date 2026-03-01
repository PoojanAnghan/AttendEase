import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SuperAdminService } from '../../../core/services/superadmin.service';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-institute-overview',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './institute-overview.component.html',
  styleUrls: ['./institute-overview.component.css']
})
export class InstituteOverviewComponent implements OnInit {
  institute: any = null;
  overview: any = null;
  loading: boolean = true;
  error: string | null = null;
  activeTab: string = 'summary';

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
}
