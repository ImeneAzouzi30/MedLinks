import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; text: string; type: 'success' | 'error'; }
export interface Confirm { title: string; text: string; action: () => void; }

@Injectable({ providedIn: 'root' })
export class UiService {
  readonly toasts = signal<Toast[]>([]);
  readonly confirm = signal<Confirm | null>(null);
  private next = 0;

  success(text: string) { this.push(text, 'success'); }
  error(text: string) { this.push(text, 'error'); }
  ask(confirm: Confirm) { this.confirm.set(confirm); }

  private push(text: string, type: Toast['type']) {
    const id = ++this.next;
    this.toasts.update(t => [...t, { id, text, type }]);
    setTimeout(() => this.toasts.update(t => t.filter(x => x.id !== id)), 4500);
  }
}
