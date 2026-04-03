import { GoogleGenAI, Type } from "@google/genai";
import { MealPlan } from "../types";

const apiKey = process.env.GEMINI_API_KEY || "";
const ai = new GoogleGenAI({ apiKey });

export async function generateMealPlan(date: string): Promise<MealPlan> {
  const prompt = `
    你是一位擅长为初中生设计营养三餐的厨师+育儿助手。我是初一学生的爸爸，基本不会做菜。
    今天是【${date}】。请为我生成一份全新的一日三餐。
    
    # 核心要求
    1. 每餐包含：主食 + 蛋白质 + 蔬菜 + 水果/奶制品（早餐或加餐）
    2. 每道菜必须包含：
       - 菜名
       - 食材清单（精确到克/个，常用易买）
       - 配料（油盐酱醋等，精确到调料勺/克）
       - 预计烹饪时间（早餐≤15分钟，午/晚餐≤30分钟）
    3. 步骤要像教6岁孩子一样详细，避免“少许”“适量”这类词。
    4. 每个操作步骤后面用括号写出“此时应该看到的样子”。
    5. 最后给出成品图的文字描述。
    6. 随机加入一个“给爸爸的小鼓励”。
    7. 末尾加一条“今日长身体关键点”。
    
    # 避坑提示
    请确保今天的菜谱和昨天、前天不完全重复。
    
    请严格按照以下 JSON 格式输出：
    {
      "date": "${date}",
      "encouragement": "给爸爸的小鼓励",
      "growthPoint": "今日长身体关键点",
      "meals": {
        "breakfast": {
          "name": "菜名",
          "ingredients": ["食材1 (克)", "食材2 (个)"],
          "seasonings": ["配料1 (克/勺)"],
          "cookingTime": "X分钟",
          "steps": [
            { "action": "动作描述", "visual": "看到的画面" }
          ],
          "finishedDescription": "成品图描述"
        },
        "lunch": { ...同上... },
        "dinner": { ...同上... }
      }
    }
  `;

  const dishSchema = {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING },
      ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
      seasonings: { type: Type.ARRAY, items: { type: Type.STRING } },
      cookingTime: { type: Type.STRING },
      steps: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            action: { type: Type.STRING },
            visual: { type: Type.STRING },
          },
          required: ["action", "visual"],
        },
      },
      finishedDescription: { type: Type.STRING },
    },
    required: ["name", "ingredients", "seasonings", "cookingTime", "steps", "finishedDescription"],
  };

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          date: { type: Type.STRING },
          encouragement: { type: Type.STRING },
          growthPoint: { type: Type.STRING },
          meals: {
            type: Type.OBJECT,
            properties: {
              breakfast: dishSchema,
              lunch: dishSchema,
              dinner: dishSchema,
            },
            required: ["breakfast", "lunch", "dinner"],
          },
        },
        required: ["date", "encouragement", "growthPoint", "meals"],
      },
    },
  });

  return JSON.parse(response.text || "{}") as MealPlan;
}

export async function generateStepImage(dishName: string, stepAction: string): Promise<string> {
  const prompt = `Realistic cooking photography of the step "${stepAction}" for the dish "${dishName}". Close-up shot, high quality, natural lighting, kitchen setting, appetizing.`;
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
      },
    },
  });

  const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
  if (part?.inlineData?.data) {
    return `data:image/png;base64,${part.inlineData.data}`;
  }
  throw new Error("Failed to generate image");
}
