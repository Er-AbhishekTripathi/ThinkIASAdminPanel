import { CommonModule } from '@angular/common';
import { Component, Input, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';
import { FeatureKey } from './essay-types';
import { FeatureHubCard, featureFromUrl, featureHubCards, isFeatureCardActive } from './feature-hub';

@Component({
  selector: 'app-feature-hub-tabs',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  template: `
    <section
      class="essay-management-grid"
      [class.four-cards]="cards().length === 4"
      *ngIf="cards().length"
      aria-label="Feature management sections">
      <a
        class="essay-management-card"
        *ngFor="let card of cards()"
        [class.active]="isActive(card)"
        [routerLink]="card.link"
        (click)="openCard($event, card)">
        <span class="essay-card-icon"><mat-icon>{{ card.icon }}</mat-icon></span>
        <span class="essay-card-copy">
          <strong>{{ card.title }}</strong>
          <small>{{ card.hint }}</small>
        </span>
        <mat-icon class="essay-card-arrow">arrow_forward</mat-icon>
      </a>
    </section>
  `,
  styleUrl: './feature-hub-tabs.component.css'
})
export class FeatureHubTabsComponent {
  private readonly router = inject(Router);
  @Input() feature: FeatureKey | '' = '';

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(event => event.urlAfterRedirects || event.url),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  cards(): FeatureHubCard[] {
    const feature = this.feature || featureFromUrl(this.url() || '');
    return feature ? featureHubCards(feature) : [];
  }

  isActive(card: FeatureHubCard): boolean {
    return isFeatureCardActive(this.url() || '', card);
  }


  openCard(event: Event, card: FeatureHubCard): void {
    event.preventDefault();
    event.stopPropagation();
    void this.router.navigate(card.link);
  }
}
