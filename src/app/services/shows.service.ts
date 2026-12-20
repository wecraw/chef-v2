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
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';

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
}

@Injectable({ providedIn: 'root' })
export class ShowsService {
  private firestore = inject(Firestore);
  private showsCol = collection(this.firestore, 'shows');

  /** Live stream of all shows, ordered by date ascending. */
  readonly shows$: Observable<Show[]> = collectionData(
    query(this.showsCol, orderBy('date', 'asc')),
    { idField: 'id' }
  ) as Observable<Show[]>;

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
