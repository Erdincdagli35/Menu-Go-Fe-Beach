import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { MAX_LINES, MAX_QUANTITY } from '../model/order';

export interface CartLine {
  productId: number;
  name: string;
  unitLabel?: string | null;
  unitPrice: number;
  quantity: number;
}

/** In-memory customer cart. Prices here are for display only; the server computes the real totals. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly linesSubject = new BehaviorSubject<CartLine[]>([]);
  readonly lines$ = this.linesSubject.asObservable();

  get lines(): CartLine[] {
    return this.linesSubject.value;
  }

  get itemCount(): number {
    return this.lines.reduce((sum, l) => sum + l.quantity, 0);
  }

  get total(): number {
    return this.lines.reduce((sum, l) => sum + this.lineTotal(l), 0);
  }

  lineTotal(line: CartLine): number {
    return Math.round(line.unitPrice * line.quantity * 100) / 100;
  }

  quantityOf(productId: number): number {
    return this.lines.find(l => l.productId === productId)?.quantity ?? 0;
  }

  /** Returns false when the line or quantity limit prevents adding. */
  add(product: { id: number; name: string; price: number; unitLabel?: string | null }): boolean {
    const existing = this.lines.find(l => l.productId === product.id);
    if (existing) {
      if (existing.quantity >= MAX_QUANTITY) { return false; }
      this.emit(this.lines.map(l => l.productId === product.id ? { ...l, quantity: l.quantity + 1 } : l));
      return true;
    }
    if (this.lines.length >= MAX_LINES) { return false; }
    this.emit([...this.lines, { productId: product.id, name: product.name, unitLabel: product.unitLabel ?? null, unitPrice: product.price ?? 0, quantity: 1 }]);
    return true;
  }

  /** Sets quantity; 0 or less removes the line; values above the limit are clamped. */
  setQuantity(productId: number, quantity: number): void {
    if (!Number.isFinite(quantity) || quantity <= 0) {
      this.remove(productId);
      return;
    }
    const q = Math.min(Math.floor(quantity), MAX_QUANTITY);
    this.emit(this.lines.map(l => l.productId === productId ? { ...l, quantity: q } : l));
  }

  decrement(productId: number): void {
    this.setQuantity(productId, this.quantityOf(productId) - 1);
  }

  remove(productId: number): void {
    this.emit(this.lines.filter(l => l.productId !== productId));
  }

  clear(): void {
    this.emit([]);
  }

  private emit(lines: CartLine[]): void {
    this.linesSubject.next(lines);
  }
}
