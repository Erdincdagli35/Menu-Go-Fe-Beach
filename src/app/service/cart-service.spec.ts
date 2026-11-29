import { CartService } from './cart-service';

describe('CartService', () => {
  let cart: CartService;
  const coffee = { id: 1, name: 'Coffee', price: 50 };
  const tea = { id: 2, name: 'Tea', price: 12.5 };

  beforeEach(() => (cart = new CartService()));

  it('starts empty', () => {
    expect(cart.lines).toEqual([]);
    expect(cart.total).toBe(0);
    expect(cart.itemCount).toBe(0);
  });

  it('adds a product and merges repeated adds into one line', () => {
    cart.add(coffee);
    cart.add(coffee);
    expect(cart.lines.length).toBe(1);
    expect(cart.quantityOf(1)).toBe(2);
  });

  it('computes line totals and order total', () => {
    cart.add(coffee);
    cart.add(tea);
    cart.setQuantity(2, 3);
    expect(cart.lineTotal(cart.lines[1])).toBe(37.5);
    expect(cart.total).toBe(87.5);
    expect(cart.itemCount).toBe(4);
  });

  it('decrement removes the line at zero', () => {
    cart.add(coffee);
    cart.decrement(1);
    expect(cart.lines).toEqual([]);
  });

  it('removes a line', () => {
    cart.add(coffee);
    cart.add(tea);
    cart.remove(1);
    expect(cart.lines.map(l => l.productId)).toEqual([2]);
  });

  it('clamps quantity to 20 and refuses to add beyond it', () => {
    cart.setQuantity(1, 5);
    cart.add(coffee);
    cart.setQuantity(1, 99);
    expect(cart.quantityOf(1)).toBe(20);
    expect(cart.add(coffee)).toBeFalse();
    expect(cart.quantityOf(1)).toBe(20);
  });

  it('refuses a 51st distinct line', () => {
    for (let i = 1; i <= 50; i++) { expect(cart.add({ id: i, name: 'p' + i, price: 1 })).toBeTrue(); }
    expect(cart.add({ id: 51, name: 'p51', price: 1 })).toBeFalse();
  });

  it('clear empties the cart', () => {
    cart.add(coffee);
    cart.clear();
    expect(cart.lines).toEqual([]);
  });
});
