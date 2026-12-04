import { BeachCategory } from "./beach-category";
import { MenuItemTranslation } from "../model/menu-item-translation.model";

export type PreparationStation = 'BAR' | 'KITCHEN';

export interface BeachMenu {
    id: number;
    name: string;
    description: string;
    price: number;
    beachCategory: BeachCategory;
    translations: MenuItemTranslation[];
    imageUrl?: string | null;
    preparationStation?: PreparationStation;
    unitLabel?: string | null;
}
