import type { MenuItem } from './menu';
import { Category } from './category';

describe('MenuItem', () => {
  it('supports a typed restaurant menu item', () => {
    const item: MenuItem = {
      id: 1,
      name: 'Salad',
      description: 'Fresh salad',
      price: 120,
      category: Category.Salads
    };

    expect(item.name).toBe('Salad');
    expect(item.category).toBe(Category.Salads);
  });
});
