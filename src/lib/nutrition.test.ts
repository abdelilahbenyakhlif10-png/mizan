import { describe, expect, it } from 'vitest';
import {
  calculateMifflinStJeorBMR,
  calculateNutritionTargets,
  createDefaultProfile,
  validateProfile,
} from './nutrition';

describe('calculateMifflinStJeorBMR', () => {
  it('computes male BMR accurately', () => {
    // 10*75 + 6.25*180 - 5*25 + 5 = 750 + 1125 - 125 + 5 = 1755
    expect(calculateMifflinStJeorBMR(75, 180, 25, 'male')).toBe(1755);
  });

  it('computes female BMR accurately', () => {
    // 10*60 + 6.25*165 - 5*28 - 161 = 600 + 1031.25 - 140 - 161 = 1330.25 -> 1330
    expect(calculateMifflinStJeorBMR(60, 165, 28, 'female')).toBe(1330);
  });
});

describe('calculateNutritionTargets', () => {
  it('keeps maintenance target equal to TDEE', () => {
    const profile = createDefaultProfile();
    profile.goal = 'maintain';
    const res = calculateNutritionTargets(profile);
    expect(res.targetCalories).toBe(res.tdee);
    expect(res.clampedToBmr).toBe(false);
  });

  it('applies moderate surplus for bulk', () => {
    const profile = createDefaultProfile();
    profile.goal = 'bulk';
    const res = calculateNutritionTargets(profile);
    expect(res.targetCalories).toBeGreaterThan(res.tdee);
    expect(res.targetCalories - res.tdee).toBeLessThanOrEqual(300);
  });

  it('NEVER sets target calories below BMR even for sedentary fat loss', () => {
    const res = calculateNutritionTargets({
      age: 35,
      sex: 'female',
      heightCm: 158,
      weightKg: 54,
      activityLevel: 'sedentary',
      goal: 'cut',
      proteinPerKg: 1.8,
      fatPercentage: 25,
    });
    expect(res.rawTargetCalories).toBeLessThan(res.bmr);
    expect(res.targetCalories).toBe(res.bmr);
    expect(res.clampedToBmr).toBe(true);
    expect(res.notes.length).toBeGreaterThan(0);
  });

  it('clamps protein factor strictly between 1.6 and 2.2 g/kg', () => {
    const low = calculateNutritionTargets({
      ...createDefaultProfile(),
      weightKg: 80,
      proteinPerKg: 0.9,
    });
    expect(low.proteinG).toBe(Math.round(80 * 1.6));

    const high = calculateNutritionTargets({
      ...createDefaultProfile(),
      weightKg: 80,
      proteinPerKg: 3.5,
    });
    expect(high.proteinG).toBe(Math.round(80 * 2.2));
  });

  it('calculates fat and carbs so total macros match target calories closely', () => {
    const res = calculateNutritionTargets({
      age: 26,
      sex: 'male',
      heightCm: 178,
      weightKg: 75,
      activityLevel: 'moderate',
      goal: 'bulk',
      proteinPerKg: 2.0,
      fatPercentage: 25,
    });
    const macroSum = res.proteinCalories + res.fatCalories + res.carbsCalories;
    expect(Math.abs(macroSum - res.targetCalories)).toBeLessThanOrEqual(12);
    expect(res.carbsG).toBeGreaterThan(0);
    expect(res.fatG).toBeGreaterThan(0);
  });
});

describe('validateProfile', () => {
  it('accepts valid default profile', () => {
    expect(validateProfile(createDefaultProfile())).toEqual([]);
  });

  it('reports invalid measurements', () => {
    const bad = { ...createDefaultProfile(), age: 10, heightCm: 90, weightKg: 20 };
    const errs = validateProfile(bad);
    expect(errs.length).toBeGreaterThanOrEqual(3);
  });
});
