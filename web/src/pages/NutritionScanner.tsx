import React, { useState, useRef } from 'react';
import { Upload, Loader, Sparkles, RotateCcw, Camera, Apple, Flame, Zap, Droplets, Brain } from 'lucide-react';
import { Card, Button } from '../components';

interface FoodItem {
  name: string;
  probability: number;
  serving_size: number;
  nutritional_info: {
    calories: number;
    protein: number;
    fat: number;
    carbohydrates: number;
  };
}

interface NutritionResult {
  foods: FoodItem[];
  totals: {
    calories: number;
    protein: number;
    fat: number;
    carbohydrates: number;
  };
  recommendations: {
    ai?: string;
    simple: string[];
  };
  is_demo?: boolean;
}

export default function NutritionScanner() {
  const [image, setImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NutritionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImage(ev.target?.result as string);
    reader.readAsDataURL(file);
    setResult(null);
    setError(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImage(ev.target?.result as string);
    reader.readAsDataURL(file);
    setResult(null);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!imageFile && !image) {
      setError('Спочатку оберіть фото їжі');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      if (imageFile) {
        formData.append('image', imageFile);
      } else {
        // If no file (demo), still send a request (server will return demo data)
        formData.append('demo', 'true');
      }

      const authToken = localStorage.getItem('token') || localStorage.getItem('authToken');
      const response = await fetch('/api/nutrition/analyze', {
        method: 'POST',
        headers: {
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Помилка аналізу. Спробуй ще раз.');
      }

      const data: NutritionResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Помилка з\'єднання з сервером');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setImage(null);
    setImageFile(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDemoAnalyze = async () => {
    setLoading(true);
    setError(null);
    setImage('demo');
    try {
      const authToken = localStorage.getItem('token') || localStorage.getItem('authToken');
      const formData = new FormData();
      const response = await fetch('/api/nutrition/analyze', {
        method: 'POST',
        headers: {
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: formData,
      });
      const data: NutritionResult = await response.json();
      setResult(data);
    } catch {
      setError('Помилка демо-аналізу');
    } finally {
      setLoading(false);
    }
  };

  const macroPercent = (value: number, total: number) =>
    total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg shadow-green-500/30">
              <Apple className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white">
              Smart Nutrition Scanner
            </h1>
            <span className="px-2 py-1 text-xs font-semibold bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-full">
              AI
            </span>
          </div>
          <p className="text-slate-400 ml-14">
            Сфотографуй їжу — AI визначить КБЖУ та дасть фітнес-рекомендації
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload Section */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Camera className="w-5 h-5 text-green-400" />
              Фото їжі
            </h2>

            {/* Drop Zone */}
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => !image && fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-xl transition-all duration-200 cursor-pointer ${
                image
                  ? 'border-green-500/50 bg-green-500/5'
                  : 'border-slate-600 hover:border-green-500/50 hover:bg-green-500/5 bg-slate-800/50'
              }`}
              style={{ minHeight: 240 }}
            >
              {image && image !== 'demo' ? (
                <img
                  src={image}
                  alt="Food preview"
                  className="w-full h-60 object-cover rounded-xl"
                />
              ) : image === 'demo' ? (
                <div className="flex flex-col items-center justify-center h-60 gap-3">
                  <div className="text-6xl">🍗🍚🥦</div>
                  <p className="text-slate-400 text-sm">Демо: курка + рис + броколі</p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-60 gap-3">
                  <Upload className="w-10 h-10 text-slate-500" />
                  <p className="text-slate-400 text-center text-sm">
                    Перетягни фото або натисни, щоб вибрати
                  </p>
                  <p className="text-slate-600 text-xs">JPG, PNG до 10 МБ</p>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />

            {/* Buttons */}
            <div className="mt-4 flex flex-col gap-2">
              {image ? (
                <>
                  <Button
                    onClick={handleAnalyze}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-semibold py-3 rounded-xl transition-all"
                  >
                    {loading ? (
                      <>
                        <Loader className="w-4 h-4 animate-spin" />
                        Аналізую…
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Аналізувати КБЖУ
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handleReset}
                    variant="secondary"
                    className="w-full flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Очистити
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-semibold py-3 rounded-xl transition-all"
                  >
                    <Camera className="w-4 h-4" />
                    Вибрати фото
                  </Button>
                  <Button
                    onClick={handleDemoAnalyze}
                    variant="secondary"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2"
                  >
                    {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    Демо (без фото)
                  </Button>
                </>
              )}
            </div>

            {error && (
              <div className="mt-3 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                {error}
              </div>
            )}
          </Card>

          {/* Results Section */}
          <div className="space-y-4">
            {result ? (
              <>
                {result.is_demo && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 text-sm flex items-center gap-2">
                    <Zap className="w-4 h-4 flex-shrink-0" />
                    Демо-режим. Додай <code className="bg-slate-800 px-1 rounded">LOGMEAL_API_KEY</code> в .env для реального аналізу
                  </div>
                )}

                {/* Totals Card */}
                <Card className="p-5">
                  <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                    <Flame className="w-5 h-5 text-orange-400" />
                    Харчова цінність
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Калорії', value: result.totals.calories, unit: 'ккал', color: 'text-orange-400', bg: 'bg-orange-500/10', icon: '🔥' },
                      { label: 'Білки', value: result.totals.protein, unit: 'г', color: 'text-blue-400', bg: 'bg-blue-500/10', icon: '💪' },
                      { label: 'Жири', value: result.totals.fat, unit: 'г', color: 'text-yellow-400', bg: 'bg-yellow-500/10', icon: '🧈' },
                      { label: 'Вуглеводи', value: result.totals.carbohydrates, unit: 'г', color: 'text-green-400', bg: 'bg-green-500/10', icon: '🌾' },
                    ].map((item) => (
                      <div key={item.label} className={`${item.bg} rounded-xl p-3`}>
                        <div className="text-xl mb-1">{item.icon}</div>
                        <div className={`text-2xl font-bold ${item.color}`}>
                          {item.value}
                          <span className="text-sm font-normal text-slate-400 ml-1">{item.unit}</span>
                        </div>
                        <div className="text-slate-500 text-xs">{item.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Macro bar */}
                  {result.totals.protein + result.totals.fat + result.totals.carbohydrates > 0 && (
                    <div className="mt-4">
                      <div className="flex rounded-full overflow-hidden h-3">
                        <div
                          className="bg-blue-500 transition-all"
                          style={{ width: `${macroPercent(result.totals.protein, result.totals.protein + result.totals.fat + result.totals.carbohydrates)}%` }}
                          title={`Білки ${result.totals.protein}г`}
                        />
                        <div
                          className="bg-yellow-500 transition-all"
                          style={{ width: `${macroPercent(result.totals.fat, result.totals.protein + result.totals.fat + result.totals.carbohydrates)}%` }}
                          title={`Жири ${result.totals.fat}г`}
                        />
                        <div
                          className="bg-green-500 transition-all"
                          style={{ width: `${macroPercent(result.totals.carbohydrates, result.totals.protein + result.totals.fat + result.totals.carbohydrates)}%` }}
                          title={`Вуглеводи ${result.totals.carbohydrates}г`}
                        />
                      </div>
                      <div className="flex gap-4 mt-2 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-blue-500 rounded-full inline-block" />Б</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-yellow-500 rounded-full inline-block" />Ж</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full inline-block" />В</span>
                      </div>
                    </div>
                  )}
                </Card>

                {/* Detected Foods */}
                {result.foods.length > 0 && (
                  <Card className="p-5">
                    <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                      <Apple className="w-5 h-5 text-green-400" />
                      Виявлені продукти
                    </h3>
                    <div className="space-y-2">
                      {result.foods.map((food, i) => (
                        <div key={i} className="flex items-center justify-between p-2 bg-slate-800/50 rounded-lg">
                          <span className="text-slate-200 text-sm font-medium">{food.name}</span>
                          <span className="text-xs text-slate-500 bg-slate-700 px-2 py-0.5 rounded-full">
                            {Math.round(food.probability * 100)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {/* AI Recommendations */}
                <Card className="p-5">
                  <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                    <Brain className="w-5 h-5 text-purple-400" />
                    AI Рекомендації
                  </h3>
                  {result.recommendations.ai ? (
                    <div className="text-slate-300 text-sm whitespace-pre-wrap leading-relaxed">
                      {result.recommendations.ai}
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {result.recommendations.simple.map((rec, i) => (
                        <li key={i} className="text-slate-300 text-sm leading-relaxed">
                          {rec}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </>
            ) : (
              <div className="p-8 flex flex-col items-center justify-center text-center bg-slate-800/40 rounded-2xl border border-slate-700/50" style={{ minHeight: 360 }}>
                <div className="text-6xl mb-4">🥗</div>
                <h3 className="text-white font-semibold text-lg mb-2">Готовий до аналізу</h3>
                <p className="text-slate-400 text-sm">
                  Завантаж фото своєї їжі — AI визначить калорії, білки, жири та вуглеводи, а також дасть рекомендації щодо твоєї фітнес-цілі
                </p>
                <div className="mt-6 grid grid-cols-3 gap-3 text-xs text-slate-500">
                  <div className="flex flex-col items-center gap-1">
                    <Flame className="w-5 h-5 text-orange-400" />
                    Калорії
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <Droplets className="w-5 h-5 text-blue-400" />
                    КБЖУ
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <Brain className="w-5 h-5 text-purple-400" />
                    AI Поради
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
