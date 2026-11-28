import { Category } from './category';

describe('Category', () => {
  it('exposes the supported restaurant menu categories', () => {
    expect(Category.Appetizers).toBe('Appetizers');
    expect(Category.MainCourses).toBe('MainCourses');
    expect(Category.SoftDrinks).toBe('SoftDrinks');
  });
});
