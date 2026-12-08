export type HolidayCategory = "national" | "other";

export const HOLIDAY_CATEGORIES: { value: HolidayCategory; label: string }[] = [
  { value: "national", label: "National Holidays" },
  { value: "other", label: "Other Holidays and Celebrations" },
];

export interface IHolidayRequest {
  data: {
    Name: string;
    date: string;
    category: HolidayCategory;
    isHalfDay: boolean;
  };
}

export interface IAddHolidayFormData {
  name: string;
  date: string;
  category: HolidayCategory;
  isHalfDay: boolean;
}

export interface IHolidayApiResponse {
  data: {
    id: number;
    attributes: {
      Name: string;
      date: string;
      category?: HolidayCategory | null;
      isHalfDay?: boolean | null;
      createdAt: string;
      updatedAt: string;
      publishedAt: string;
    };
  };
}

export interface IHolidayAttributes {
  Name: string;
  date: string; // ISO date (YYYY-MM-DD)
  category?: HolidayCategory | null;
  isHalfDay?: boolean | null;
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
  publishedAt: string; // ISO datetime
}

export interface IHoliday {
  id: number;
  attributes: IHolidayAttributes;
}
export interface IHolidayResponse {
  data: IHoliday[];
}
export interface IHolidayFlat {
  id: number;
  name: string;
  date: string;
  category: HolidayCategory;
  isHalfDay: boolean;
}
