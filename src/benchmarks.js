// Ratios, in multiples of body weight. Sources and study populations in README.
// Cooper Institute (1997), average rating. Ages 20–29, 30–39, 40–49, 50–59.
const fitness = {
  "Bench Press": {
    male: [
      [0.97, 1.16],
      [0.86, 1],
      [0.78, 0.9],
      [0.7, 0.8],
    ],
    female: [
      [0.59, 0.71],
      [0.53, 0.61],
      [0.48, 0.56],
      [0.43, 0.5],
    ],
  },
  "Leg Press": {
    male: [
      [1.83, 1.99],
      [1.63, 1.79],
      [1.56, 1.69],
      [1.46, 1.59],
    ],
    female: [
      [1.35, 1.53],
      [1.2, 1.34],
      [1.12, 1.25],
      [0.99, 1.12],
    ],
  },
};
// van den Hoek et al. (2024). Median competition ratios for adult age groups.
const competition = {
  "Back Squat": {
    male: [2.28, 2.03, 1.62, 1.11],
    female: [1.72, 1.51, 1.17, 0.67],
  },
  "Bench Press": {
    male: [1.56, 1.51, 1.23, 0.93],
    female: [0.96, 0.9, 0.72, 0.55],
  },
  Deadlift: { male: [2.63, 2.34, 2.02, 1.5], female: [2.05, 1.88, 1.6, 1.16] },
};
export function benchmarks({ age, kg, sex }) {
  if (
    !Number.isInteger(age) ||
    age < 18 ||
    age > 125 ||
    !Number.isFinite(kg) ||
    kg <= 0 ||
    kg > 1000 ||
    !["male", "female"].includes(sex)
  )
    return null;
  const decade = Math.floor(age / 10) * 10;
  const band = age < 36 ? 0 : age < 60 ? 1 : age < 80 ? 2 : 3;
  const ranges =
    age >= 20 && age < 60
      ? Object.entries(fitness).map(([name, table]) => {
          const [lo, hi] = table[sex][decade / 10 - 2];
          return { name, low: lo * kg, high: hi * kg };
        })
      : [];
  return {
    group: sex === "male" ? "Men" : "Women",
    fitnessAge: decade + "–" + (decade + 9),
    ranges,
    competitionAge: ["18–35", "36–59", "60–79", "80+"][band],
    medians: Object.entries(competition).map(([name, table]) => ({
      name,
      kg: kg * table[sex][band],
    })),
  };
}
