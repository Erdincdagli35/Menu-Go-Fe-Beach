import { BeachCategory } from './beach-category';

describe('BeachCategory', () => {
  it('exposes the supported beach menu categories', () => {
    expect(BeachCategory.HotDrinks).toBe('HotDrinks');
    expect(BeachCategory.ColdDrinks).toBe('ColdDrinks');
    expect(BeachCategory.Burgers).toBe('Burgers');
  });
});
