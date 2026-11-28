import type { BeachMenu } from './beach-menu';
import { BeachCategory } from './beach-category';

describe('BeachMenu', () => {
  it('supports a typed menu item with translations', () => {
    const item: BeachMenu = {
      id: 1,
      name: 'Coffee',
      description: 'Hot coffee',
      price: 80,
      beachCategory: BeachCategory.HotDrinks,
      translations: []
    };

    expect(item.name).toBe('Coffee');
    expect(item.beachCategory).toBe(BeachCategory.HotDrinks);
  });
});
