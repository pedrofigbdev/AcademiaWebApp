import { z } from "zod";

export const PROFILE_TRAINING_DATA_STORAGE_KEY = "fitai.profile-training-data";

export const profileTrainingDataSchema = z.object({
  weightInKilograms: z.coerce.number().min(20).max(400),
  heightInCentimeters: z.coerce.number().int().min(80).max(260),
  bodyFatPercentage: z.coerce.number().min(1).max(80),
  age: z.coerce.number().int().min(10).max(120),
});

export type ProfileTrainingData = z.infer<typeof profileTrainingDataSchema>;

export function getStoredProfileTrainingData() {
  if (typeof window === "undefined") {
    return null;
  }

  const storedData = window.localStorage.getItem(
    PROFILE_TRAINING_DATA_STORAGE_KEY,
  );

  if (!storedData) {
    return null;
  }

  try {
    const parsedData = profileTrainingDataSchema.safeParse(
      JSON.parse(storedData),
    );

    return parsedData.success ? parsedData.data : null;
  } catch {
    return null;
  }
}

export function storeProfileTrainingData(data: ProfileTrainingData) {
  window.localStorage.setItem(
    PROFILE_TRAINING_DATA_STORAGE_KEY,
    JSON.stringify(data),
  );
}

export function hasCompleteTrainingData(
  data: {
    weightInGrams?: number | null;
    heightInCentimeters?: number | null;
    bodyFatPercentage?: number | null;
    age?: number | null;
  } | null,
): data is {
  weightInGrams: number;
  heightInCentimeters: number;
  bodyFatPercentage: number;
  age: number;
} {
  return Boolean(
    data?.weightInGrams &&
      data.heightInCentimeters &&
      data.bodyFatPercentage &&
      data.age,
  );
}
