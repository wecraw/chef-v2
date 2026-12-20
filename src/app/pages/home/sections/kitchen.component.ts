import { Component } from '@angular/core';
import { BackronymMachineComponent } from '../../../backronym/backronym-machine.component';
import { BandMembersComponent } from './band-members.component';

/** About the band: the bio, the members and the backronym machine. */
@Component({
  selector: 'app-kitchen-section',
  standalone: true,
  imports: [BackronymMachineComponent, BandMembersComponent],
  template: `
    <section id="kitchen" aria-labelledby="kitchen-heading">
      <!-- #about kept as an anchor so old links still land here -->
      <span id="about" class="anchor" aria-hidden="true"></span>
      <div class="section-strip" style="--strip-image: url('/assets/images/about-bg.webp')">
        <h2 id="kitchen-heading">The Kitchen</h2>
      </div>
      <div class="color-block block-plum">
        <p class="bio">
          Originated out of Chicago, Illinois in 2022, C.H.E.F. bakes in a strong variety of
          ingredients to its sound, including funk, psychedelia, blues, alternative, hip hop, jazz,
          classic rock, and electronic.
        </p>
        <app-band-members class="members"></app-band-members>
        <!-- Client-side only: spins words from chefNames.ts -->
        <app-backronym-machine class="backronym"></app-backronym-machine>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    section {
      position: relative;
    }
    .anchor {
      position: absolute;
      top: 0;
    }
    .bio {
      max-width: 640px;
      margin: 0 auto;
      color: var(--chef-cream);
      font-size: var(--step-1);
      line-height: 1.45;
      font-weight: 500;
      text-align: center;
      text-wrap: pretty;
    }
    .members {
      margin-top: 2.5rem;
    }
    .backronym {
      margin: 2.5rem auto 0.5rem;
    }
    @media (max-width: 768px) {
      .bio {
        font-size: 1.125rem;
      }
      .backronym {
        margin-top: 2rem;
      }
    }
  `,
})
export class KitchenSectionComponent {}
