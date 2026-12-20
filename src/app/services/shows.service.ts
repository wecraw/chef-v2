import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
  Timestamp,
} from '@angular/fire/firestore';
import { Observable, shareReplay } from 'rxjs';

export interface Show {
  id?: string;
  name: string;
  /** ISO date string, e.g. "2025-10-17". */
  date: string;
  ticketUrl: string;
  ticketsAvailable: boolean;
  /** When true, tickets are sold at the door — replaces the purchase link. */
  atDoor?: boolean;
  /** "instagram" when created by scripts/sync-shows.mjs; absent for hand-entered shows. */
  source?: string;
  /** Instagram post the show was found in (sync-created shows only). */
  igPostUrl?: string;
  /** Venue street address, e.g. "3159 N Southport Ave, Chicago, IL 60657". Used for Google event listings. */
  address?: string;
  /** Ticket price in US dollars (null/absent when unknown). Used for Google event listings. */
  price?: number | null;
  /** Set by Firestore when the show is first added. */
  createdAt?: Timestamp;
}

/** Today's date as "YYYY-MM-DD" in local time. */
export function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** True if the show's date (YYYY-MM-DD) is before today, in local time. */
export function isPastShow(show: Pick<Show, 'date'>): boolean {
  return !!show.date && show.date < todayIso();
}

/** Format an ISO date string (YYYY-MM-DD) as M/D/YY without timezone drift. */
export function formatShowDate(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  return `${+m}/${+d}/${y.slice(2)}`;
}

@Injectable({ providedIn: 'root' })
export class ShowsService {
  private firestore = inject(Firestore);
  private showsCol = collection(this.firestore, 'shows');

  /** Live stream of all shows, ordered by date ascending. */
  readonly shows$: Observable<Show[]> = (
    collectionData(query(this.showsCol, orderBy('date', 'asc')), {
      idField: 'id',
    }) as Observable<Show[]>
  ).pipe(
    // One Firestore listener shared by every section that lists shows.
    shareReplay({ bufferSize: 1, refCount: true })
  );

  async addShow(show: Omit<Show, 'id'>): Promise<void> {
    await addDoc(this.showsCol, { ...show, createdAt: serverTimestamp() });
  }

  async updateShow(id: string, show: Partial<Omit<Show, 'id'>>): Promise<void> {
    await updateDoc(doc(this.firestore, `shows/${id}`), { ...show });
  }

  async deleteShow(id: string): Promise<void> {
    await deleteDoc(doc(this.firestore, `shows/${id}`));
  }
}
