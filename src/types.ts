export interface Step {
  action: string;
  visual: string;
  imageUrl?: string;
}

export interface Dish {
  name: string;
  ingredients: string[];
  seasonings: string[];
  cookingTime: string;
  steps: Step[];
  finishedDescription: string;
}

export interface MealPlan {
  date: string;
  encouragement: string;
  growthPoint: string;
  meals: {
    breakfast: Dish;
    lunch: Dish;
    dinner: Dish;
  };
}
