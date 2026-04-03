import { useState, useEffect } from 'react';
import { generateMealPlan, generateStepImage } from './services/geminiService';
import { MealPlan, Dish } from './types';
import { ChefHat, Clock, Utensils, Heart, Info, RefreshCw, Calendar, ChevronRight, ChevronLeft, Image as ImageIcon, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type MealType = 'breakfast' | 'lunch' | 'dinner';

export default function App() {
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<MealType>('breakfast');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [generatingImages, setGeneratingImages] = useState<Record<string, boolean>>({});

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const [autoGenerateImages, setAutoGenerateImages] = useState(true);

  const fetchMealPlan = async (date: Date) => {
    setLoading(true);
    setError(null);
    setMealPlan(null); // Clear previous plan to show skeleton
    try {
      const plan = await generateMealPlan(formatDate(date));
      setMealPlan(plan);
      
      // Auto-generate first step image for the selected meal to feel "fast"
      if (autoGenerateImages) {
        const meal = plan.meals[selectedMeal];
        if (meal.steps.length > 0) {
          handleGenerateImage(meal.name, 0, meal.steps[0].action);
        }
      }
    } catch (err) {
      console.error(err);
      setError('生成菜谱失败，请检查网络或稍后再试。');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMealPlan(currentDate);
  }, [currentDate]);

  // Auto-load images when switching tabs if not already loaded
  useEffect(() => {
    if (mealPlan && autoGenerateImages) {
      const meal = mealPlan.meals[selectedMeal];
      const firstStepWithoutImage = meal.steps.findIndex(s => !s.imageUrl);
      if (firstStepWithoutImage !== -1) {
        handleGenerateImage(meal.name, firstStepWithoutImage, meal.steps[firstStepWithoutImage].action);
      }
    }
  }, [selectedMeal, mealPlan, autoGenerateImages]);

  const SkeletonCard = () => (
    <div className="bg-white rounded-2xl shadow-sm border border-orange-100 overflow-hidden animate-pulse">
      <div className="bg-orange-50/50 px-6 py-4 border-b border-orange-100 flex justify-between items-center">
        <div className="h-6 w-48 bg-orange-200 rounded"></div>
        <div className="h-4 w-16 bg-orange-200 rounded"></div>
      </div>
      <div className="p-6">
        <div className="grid md:grid-cols-2 gap-8 mb-8">
          <div className="space-y-3">
            <div className="h-5 w-24 bg-gray-200 rounded"></div>
            <div className="h-4 w-full bg-gray-100 rounded"></div>
            <div className="h-4 w-3/4 bg-gray-100 rounded"></div>
          </div>
          <div className="space-y-3">
            <div className="h-5 w-24 bg-gray-200 rounded"></div>
            <div className="h-4 w-full bg-gray-100 rounded"></div>
            <div className="h-4 w-3/4 bg-gray-100 rounded"></div>
          </div>
        </div>
        <div className="space-y-6">
          <div className="h-5 w-32 bg-gray-200 rounded"></div>
          {[1, 2, 3].map(i => (
            <div key={i} className="flex gap-4">
              <div className="w-8 h-8 bg-gray-200 rounded-full flex-shrink-0"></div>
              <div className="flex-grow space-y-2">
                <div className="h-4 w-full bg-gray-100 rounded"></div>
                <div className="h-20 w-full bg-orange-50/50 rounded-lg"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const handlePrevDay = () => {
    const prev = new Date(currentDate);
    prev.setDate(prev.getDate() - 1);
    setCurrentDate(prev);
  };

  const handleNextDay = () => {
    const next = new Date(currentDate);
    next.setDate(next.getDate() + 1);
    setCurrentDate(next);
  };

  const handleGenerateImage = async (dishName: string, stepIndex: number, action: string) => {
    const key = `${dishName}-${stepIndex}`;
    setGeneratingImages(prev => ({ ...prev, [key]: true }));
    try {
      const url = await generateStepImage(dishName, action);
      if (mealPlan) {
        const newPlan = { ...mealPlan };
        const meal = newPlan.meals[selectedMeal];
        meal.steps[stepIndex].imageUrl = url;
        setMealPlan(newPlan);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingImages(prev => ({ ...prev, [key]: false }));
    }
  };

  const DishCard = ({ dish, type }: { dish: Dish; type: string }) => (
    <div className="bg-white rounded-2xl shadow-sm border border-orange-100 overflow-hidden">
      <div className="bg-orange-50 px-6 py-4 border-b border-orange-100 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <h3 className="text-xl font-bold text-gray-800">{dish.name}</h3>
        </div>
        <div className="flex items-center gap-1 text-orange-600 text-sm font-medium">
          <Clock size={16} />
          <span>{dish.cookingTime}</span>
        </div>
      </div>

      <div className="p-6">
        <div className="grid md:grid-cols-2 gap-8 mb-8">
          <div>
            <h4 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
              <Utensils size={18} className="text-orange-500" />
              食材清单
            </h4>
            <ul className="space-y-2">
              {dish.ingredients.map((item, i) => (
                <li key={i} className="text-gray-600 flex items-center gap-2 text-sm">
                  <div className="w-1.5 h-1.5 bg-orange-200 rounded-full" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
              <Heart size={18} className="text-orange-500" />
              调料配方
            </h4>
            <ul className="space-y-2">
              {dish.seasonings.map((item, i) => (
                <li key={i} className="text-gray-600 flex items-center gap-2 text-sm">
                  <div className="w-1.5 h-1.5 bg-orange-200 rounded-full" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mb-8">
          <h4 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
            <ChefHat size={18} className="text-orange-500" />
            保姆级步骤
          </h4>
          <div className="space-y-8">
            {dish.steps.map((step, i) => (
              <div key={i} className="flex flex-col gap-4">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center font-bold text-sm">
                    {i + 1}
                  </div>
                  <div className="flex-grow">
                    <p className="text-gray-800 leading-relaxed mb-2">{step.action}</p>
                    <p className="text-sm text-orange-600 italic bg-orange-50 p-3 rounded-lg border border-orange-100 mb-3">
                      👀 此时应该看到：{step.visual}
                    </p>
                    
                    {!step.imageUrl ? (
                      <button
                        onClick={() => handleGenerateImage(dish.name, i, step.action)}
                        disabled={generatingImages[`${dish.name}-${i}`]}
                        className="flex items-center gap-2 text-xs font-bold text-orange-500 hover:bg-orange-50 px-3 py-2 rounded-lg border border-orange-200 transition-all disabled:opacity-50"
                      >
                        {generatingImages[`${dish.name}-${i}`] ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <ImageIcon size={14} />
                        )}
                        生成步骤图
                      </button>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="relative rounded-xl overflow-hidden border border-orange-100 shadow-sm"
                      >
                        <img src={step.imageUrl} alt={step.action} className="w-full h-auto object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-sm text-white text-[10px] px-2 py-1 rounded">
                          AI 生成步骤图
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
          <h4 className="text-sm font-bold text-gray-500 mb-2 uppercase tracking-wider">成品图描述</h4>
          <p className="text-gray-700 text-sm leading-relaxed">{dish.finishedDescription}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-orange-50/30 pb-12 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-orange-100 sticky top-0 z-10 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-orange-500 p-2 rounded-xl">
              <ChefHat className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">初中生营养三餐助手</h1>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-mono">Gemini 3.0 Flash</span>
                <span>•</span>
                <span>智能烹饪指导</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => fetchMealPlan(currentDate)}
            disabled={loading}
            className="p-2 text-gray-500 hover:text-orange-500 hover:bg-orange-50 rounded-full transition-colors disabled:opacity-50"
          >
            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-6">
        {/* Date Navigation */}
        <div className="flex items-center justify-between mb-6 bg-white p-3 rounded-2xl border border-orange-100 shadow-sm">
          <button onClick={handlePrevDay} className="p-2 hover:bg-orange-50 rounded-full text-orange-600 transition-colors">
            <ChevronLeft size={20} />
          </button>
          <div className="flex items-center gap-2 font-bold text-gray-700">
            <Calendar size={18} className="text-orange-500" />
            {formatDate(currentDate)}
            {currentDate.toDateString() === new Date().toDateString() && (
              <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full">今天</span>
            )}
          </div>
          <button onClick={handleNextDay} className="p-2 hover:bg-orange-50 rounded-full text-orange-600 transition-colors">
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Meal Tabs */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex gap-2 p-1 bg-white rounded-xl border border-orange-100 shadow-sm flex-grow">
            {(['breakfast', 'lunch', 'dinner'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setSelectedMeal(type)}
                className={`flex-1 py-3 rounded-lg font-bold text-sm transition-all ${
                  selectedMeal === type
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-200'
                    : 'text-gray-500 hover:bg-orange-50'
                }`}
              >
                {type === 'breakfast' ? '早餐' : type === 'lunch' ? '午餐' : '晚餐'}
              </button>
            ))}
          </div>
          <button 
            onClick={() => setAutoGenerateImages(!autoGenerateImages)}
            className={`px-4 py-2 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              autoGenerateImages 
                ? 'bg-orange-50 border-orange-200 text-orange-600' 
                : 'bg-gray-50 border-gray-200 text-gray-400'
            }`}
          >
            <ImageIcon size={16} />
            {autoGenerateImages ? '自动画图已开启' : '点击手动画图'}
          </button>
        </div>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              <div className="h-32 bg-orange-100 rounded-2xl animate-pulse"></div>
              <SkeletonCard />
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-red-50 border border-red-100 p-6 rounded-2xl text-center"
            >
              <p className="text-red-600 font-medium mb-4">{error}</p>
              <button
                onClick={() => fetchMealPlan(currentDate)}
                className="bg-red-600 text-white px-6 py-2 rounded-full font-bold hover:bg-red-700 transition-colors"
              >
                重试一下
              </button>
            </motion.div>
          ) : mealPlan ? (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {/* Encouragement Card */}
              <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl p-6 text-white mb-8 shadow-lg shadow-orange-200">
                <div className="flex items-start gap-4">
                  <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                    <Heart size={24} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold mb-1">给爸爸的小鼓励</h2>
                    <p className="text-orange-50 leading-relaxed">{mealPlan.encouragement}</p>
                  </div>
                </div>
              </div>

              {/* Selected Meal */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedMeal}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <DishCard 
                    dish={mealPlan.meals[selectedMeal]} 
                    type={selectedMeal === 'breakfast' ? '早餐' : selectedMeal === 'lunch' ? '午餐' : '晚餐'} 
                  />
                </motion.div>
              </AnimatePresence>

              {/* Growth Point */}
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 my-8">
                <div className="flex items-start gap-4">
                  <div className="bg-blue-500 text-white p-2 rounded-lg">
                    <Info size={24} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-blue-900 mb-1">今日长身体关键点</h2>
                    <p className="text-blue-800 leading-relaxed">{mealPlan.growthPoint}</p>
                  </div>
                </div>
              </div>

              <div className="text-center text-gray-400 text-sm pb-8">
                <p>加油，爸爸！每一顿饭都是对孩子最好的陪伴。</p>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </main>
    </div>
  );
}
