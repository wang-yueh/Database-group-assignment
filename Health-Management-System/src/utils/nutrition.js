import { FOOD_CATEGORIES } from '../data/foodDatabase'

// 计算BMI
export function calculateBMI(weight, height) {
  if (!weight || !height) return 0
  const h = height / 100
  return (weight / (h * h)).toFixed(1)
}

// BMI 分类
export function getBMICategory(bmi) {
  if (bmi < 18.5) return { label: '偏瘦', color: '#60a5fa' }
  if (bmi < 24) return { label: '正常', color: '#6bcf7f' }
  if (bmi < 28) return { label: '超重', color: '#ff8c42' }
  return { label: '肥胖', color: '#ef4444' }
}

// 计算基础代谢率 (BMR) - Mifflin-St Jeor 公式
export function calculateBMR(gender, weight, height, age) {
  if (!weight || !height || !age) return 0
  if (gender === 'male') {
    return Math.round(10 * weight + 6.25 * height - 5 * age + 5)
  } else {
    return Math.round(10 * weight + 6.25 * height - 5 * age - 161)
  }
}

// 计算每日总消耗 (TDEE)
export function calculateTDEE(bmr, activityLevel) {
  const factors = {
    sedentary: 1.2,      // 久坐
    light: 1.375,        // 轻度活动
    moderate: 1.55,      // 中度活动
    active: 1.725,       // 高度活动
    veryActive: 1.9      // 极高活动
  }
  return Math.round(bmr * (factors[activityLevel] || 1.2))
}

// 统计每日食物分类占比
export function analyzeDietStructure(meals) {
  const result = {}
  FOOD_CATEGORIES.forEach(cat => {
    result[cat.value] = { ...cat, count: 0, calories: 0 }
  })
  
  meals.forEach(meal => {
    if (meal.category && result[meal.category]) {
      result[meal.category].count++
      result[meal.category].calories += Number(meal.calories) || 0
    }
  })
  
  return Object.values(result)
}

// 计算每日总摄入热量
export function calculateDailyIntake(meals) {
  return meals.reduce((sum, meal) => sum + (Number(meal.calories) || 0), 0)
}

// 生成个性化建议
export function generateSuggestions(profile, goals, todayData) {
  const suggestions = []
  
  // 热量建议
  if (todayData.intake > todayData.target) {
    suggestions.push({
      type: 'warning',
      icon: '⚠️',
      text: `今日摄入热量超出目标 ${todayData.intake - todayData.target} 千卡，建议减少高热量食物`
    })
  } else if (todayData.intake < todayData.target * 0.8) {
    suggestions.push({
      type: 'info',
      icon: '💡',
      text: `今日摄入不足，还需补充约 ${todayData.target - todayData.intake} 千卡`
    })
  } else {
    suggestions.push({
      type: 'success',
      icon: '✅',
      text: '今日热量摄入合理，继续保持！'
    })
  }
  
  // 膳食结构建议
  const structure = analyzeDietStructure(todayData.meals)
  const totalCount = structure.reduce((s, c) => s + c.count, 0)
  if (totalCount > 0) {
    const vegetableRatio = structure.find(c => c.value === 'vegetable').count / totalCount
    const proteinRatio = structure.find(c => c.value === 'protein').count / totalCount
    
    if (vegetableRatio < 0.2) {
      suggestions.push({
        type: 'info',
        icon: '🥬',
        text: '蔬菜摄入偏少，建议每餐增加蔬菜比例'
      })
    }
    if (proteinRatio < 0.15) {
      suggestions.push({
        type: 'info',
        icon: '🥩',
        text: '蛋白质摄入偏少，可增加鱼肉蛋奶'
      })
    }
  }
  
  // 运动建议
  if (todayData.exerciseCalories < 200) {
    suggestions.push({
      type: 'info',
      icon: '🏃',
      text: '今日运动量偏低，建议进行30分钟中等强度运动'
    })
  }
  
  // 目标相关建议
  if (goals.weightGoal) {
    const diff = profile.weight - goals.weightGoal.target
    if (diff > 0) {
      suggestions.push({
        type: 'info',
        icon: '🎯',
        text: `距离目标体重还需减 ${diff.toFixed(1)} kg，保持热量赤字`
      })
    } else if (diff < 0) {
      suggestions.push({
        type: 'info',
        icon: '🎯',
        text: `距离目标体重还需增 ${Math.abs(diff).toFixed(1)} kg，适当增加热量摄入`
      })
    }
  }
  
  return suggestions
}