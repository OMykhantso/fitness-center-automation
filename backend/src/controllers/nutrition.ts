import { Request, Response } from 'express';
import { anthropic } from '../server';

// ─── Mock data for demo (when no LogMeal key) ────────────────────────────────

const MOCK_FOODS = [
  {
    name: 'Куряча грудка',
    probability: 0.94,
    serving_size: 150,
    nutritional_info: { calories: 248, protein: 46.5, fat: 5.4, carbohydrates: 0 },
  },
  {
    name: 'Варений рис',
    probability: 0.89,
    serving_size: 200,
    nutritional_info: { calories: 260, protein: 4.8, fat: 0.4, carbohydrates: 57 },
  },
  {
    name: 'Броколі',
    probability: 0.82,
    serving_size: 100,
    nutritional_info: { calories: 34, protein: 2.8, fat: 0.4, carbohydrates: 6.6 },
  },
];

const getMockNutritionData = () => {
  const foods = MOCK_FOODS;
  const totals = foods.reduce(
    (acc, food) => ({
      calories: acc.calories + food.nutritional_info.calories,
      protein: acc.protein + food.nutritional_info.protein,
      fat: acc.fat + food.nutritional_info.fat,
      carbohydrates: acc.carbohydrates + food.nutritional_info.carbohydrates,
    }),
    { calories: 0, protein: 0, fat: 0, carbohydrates: 0 }
  );

  return { foods, totals, is_demo: true };
};

// ─── Fitness Recommendations based on macros ─────────────────────────────────

const generateSimpleRecommendations = (totals: {
  calories: number;
  protein: number;
  fat: number;
  carbohydrates: number;
}) => {
  const recs: string[] = [];

  if (totals.protein < 30) {
    recs.push('⚠️ Низький вміст білка — додай курку, яйця або творог');
  } else if (totals.protein >= 30 && totals.protein < 50) {
    recs.push('✅ Нормальний рівень білка для підтримки м\'язів');
  } else {
    recs.push('💪 Відмінний вміст білка — ідеально для набору м\'язової маси');
  }

  if (totals.fat > 40) {
    recs.push('⚠️ Забагато жирів — зменши кількість олії, горіхів або жирного м\'яса');
  } else {
    recs.push('✅ Жири в нормі');
  }

  if (totals.calories < 300) {
    recs.push('⚡ Низькокалорійний прийом — добре для сушки');
  } else if (totals.calories > 700) {
    recs.push('📊 Висококалорійний прийом — зарахуй до денного КБЖУ');
  } else {
    recs.push('✅ Збалансований прийом їжі');
  }

  const goal =
    totals.protein > 30 && totals.fat < 20 ? 'сушка/рельєф' : totals.protein > 40 ? 'набір маси' : 'підтримка';
  recs.push(`🎯 Цей прийом підходить для цілі: **${goal}**`);

  return recs;
};

// ─── Main controller ──────────────────────────────────────────────────────────

export const analyzeNutrition = async (req: Request, res: Response) => {
  try {
    const file = (req as Request & { file?: Express.Multer.File }).file;

    const LOGMEAL_API_KEY = process.env.LOGMEAL_API_KEY;

    let nutritionData: {
      foods: typeof MOCK_FOODS;
      totals: { calories: number; protein: number; fat: number; carbohydrates: number };
      is_demo?: boolean;
    };

    // ── Call LogMeal API if key is set ────────────────────────────────────────
    if (LOGMEAL_API_KEY && file) {
      try {
        // Step 1: Segmentation — identify foods and get imageId
        const formData = new FormData();
        const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
        formData.append('image', blob, file.originalname || 'food.jpg');

        const segRes = await fetch('https://api.logmeal.com/v2/image/segmentation/complete', {
          method: 'POST',
          headers: { Authorization: `Bearer ${LOGMEAL_API_KEY}` },
          body: formData,
        });

        if (!segRes.ok) {
          throw new Error(`LogMeal segmentation error: ${segRes.status}`);
        }

        const segData = (await segRes.json()) as {
          imageId: number;
          segmentation_results?: Array<{
            recognition_results?: Array<{ name: string; prob: number; id: number }>;
          }>;
        };

        if (!segData.imageId) {
          throw new Error('No imageId returned from LogMeal');
        }

        // Step 2: Get nutritional info using imageId
        const nutriRes = await fetch('https://api.logmeal.com/v2/nutrition/recipe/nutritionalInfo', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${LOGMEAL_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ imageId: segData.imageId }),
        });

        if (!nutriRes.ok) {
          throw new Error(`LogMeal nutrition error: ${nutriRes.status}`);
        }

        const nutriData = (await nutriRes.json()) as {
          foodName?: string[];
          nutritional_info?: {
            calories: number;
            totalNutrients?: {
              PROCNT?: { quantity: number };
              FAT?: { quantity: number };
              CHOCDF?: { quantity: number };
            };
          };
          nutritional_info_per_item?: Array<{
            id: number;
            food_item_position: number;
            serving_size: number;
            nutritional_info?: {
              calories: number;
              totalNutrients?: {
                PROCNT?: { quantity: number };
                FAT?: { quantity: number };
                CHOCDF?: { quantity: number };
              };
            };
          }>;
        };

        // Build foods list from segmentation results + per-item nutrition
        const foods = (segData.segmentation_results || []).map((seg, idx) => {
          const topFood = (seg.recognition_results || [])[0];
          const perItem = nutriData.nutritional_info_per_item?.find(
            (item) => item.food_item_position === idx + 1
          );
          return {
            name: topFood?.name ?? `Продукт ${idx + 1}`,
            probability: topFood?.prob ?? 0,
            serving_size: perItem?.serving_size ?? 100,
            nutritional_info: {
              calories: Math.round(perItem?.nutritional_info?.calories ?? 0),
              protein: Math.round(perItem?.nutritional_info?.totalNutrients?.PROCNT?.quantity ?? 0),
              fat: Math.round(perItem?.nutritional_info?.totalNutrients?.FAT?.quantity ?? 0),
              carbohydrates: Math.round(perItem?.nutritional_info?.totalNutrients?.CHOCDF?.quantity ?? 0),
            },
          };
        });

        const totals = {
          calories: Math.round(nutriData.nutritional_info?.calories ?? 0),
          protein: Math.round(nutriData.nutritional_info?.totalNutrients?.PROCNT?.quantity ?? 0),
          fat: Math.round(nutriData.nutritional_info?.totalNutrients?.FAT?.quantity ?? 0),
          carbohydrates: Math.round(nutriData.nutritional_info?.totalNutrients?.CHOCDF?.quantity ?? 0),
        };

        nutritionData = { foods, totals };
      } catch (apiErr) {
        console.error('LogMeal API error, falling back to demo data:', apiErr);
        nutritionData = getMockNutritionData();
      }
    } else {
      // No API key — use demo data
      nutritionData = getMockNutritionData();
    }

    // ── Generate smart fitness recommendations ────────────────────────────────
    let aiRecommendation: string | null = null;

    if (process.env.ANTHROPIC_API_KEY) {
      try {
        const foodList = nutritionData.foods.map((f) => f.name).join(', ');
        const { calories, protein, fat, carbohydrates } = nutritionData.totals;

        const prompt = `Аналіз харчування для відвідувача фітнес-центру:
Виявлені продукти: ${foodList}
Калорії: ${calories} ккал, Білки: ${protein}г, Жири: ${fat}г, Вуглеводи: ${carbohydrates}г

Дай короткі (3-4 пункти) персональні рекомендації щодо:
1. Чи підходить цей прийом для схуднення / набору маси / підтримки форми
2. Чого не вистачає або забагато
3. Що краще з'їсти до/після тренування
Відповідай українською, стисло та по суті.`;

        const aiRes = await anthropic.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 512,
          messages: [{ role: 'user', content: prompt }],
        });

        const textBlock = aiRes.content.find((b) => b.type === 'text');
        aiRecommendation = textBlock && 'text' in textBlock ? textBlock.text : null;
      } catch (aiErr) {
        console.error('Anthropic error:', aiErr);
      }
    }

    // ── Simple rule-based recommendations as fallback ─────────────────────────
    const simpleRecs = generateSimpleRecommendations(nutritionData.totals);

    res.json({
      ...nutritionData,
      recommendations: aiRecommendation
        ? { ai: aiRecommendation, simple: simpleRecs }
        : { simple: simpleRecs },
    });
  } catch (err) {
    console.error('Nutrition analysis error:', err);
    res.status(500).json({ error: 'Не вдалося проаналізувати фото' });
  }
};
