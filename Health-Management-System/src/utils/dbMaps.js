import { EXERCISE_TYPES } from '../data/exerciseDatabase'

// 前端使用的英文 key 与数据库中实际存储的中文值之间的双向映射

function invert(map) {
  return Object.fromEntries(Object.entries(map).map(([key, value]) => [value, key]))
}

// goals.goal_type: enum('减脂','维持','增肌','增重')
export const GOAL_TYPE_TO_DB = { lose: '减脂', maintain: '维持', musclegain: '增肌', weightgain: '增重' }
export const GOAL_TYPE_FROM_DB = invert(GOAL_TYPE_TO_DB)

// users.gender: enum('男','女')
export const GENDER_TO_DB = { male: '男', female: '女' }
export const GENDER_FROM_DB = invert(GENDER_TO_DB)

// diet_records.meal
export const MEAL_TO_DB = {
  breakfast: '早餐',
  morning: '上午加餐',
  lunch: '午餐',
  afternoon: '下午加餐',
  dinner: '晚餐',
  night: '夜宵'
}
export const MEAL_FROM_DB = invert(MEAL_TO_DB)

// diet_records.food_category
export const FOOD_CATEGORY_TO_DB = {
  staple: '主食类',
  vegetable: '蔬菜类',
  protein: '肉蛋类',
  dairy: '奶制品',
  fruit: '水果类',
  nuts: '豆类坚果',
  snack: '零食甜点',
  drink: '饮料饮品',
  other: '无'
}
export const FOOD_CATEGORY_FROM_DB = invert(FOOD_CATEGORY_TO_DB)

// exercise_records.exercise_type：数据库存中文名称
export const EXERCISE_TYPE_TO_DB = Object.fromEntries(
  EXERCISE_TYPES.map(t => [t.value, t.label])
)
export const EXERCISE_TYPE_FROM_DB = invert(EXERCISE_TYPE_TO_DB)

// exercise_records.intensity：数据库存 低/中/高/无
export const INTENSITY_TO_DB = { low: '低', medium: '中', high: '高' }
export const INTENSITY_FROM_DB = invert(INTENSITY_TO_DB)

// users.activity_level：数据库存带说明的中文描述
export const ACTIVITY_LEVEL_TO_DB = {
  sedentary: '久坐，低活动',
  light: '轻度活动',
  moderate: '中度活动',
  active: '高度活动',
  veryActive: '极高活动'
}

export function activityLevelFromDb(value) {
  if (!value) return ''
  if (value.includes('久坐') || value.includes('极低')) return 'sedentary'
  if (value.includes('轻度')) return 'light'
  if (value.includes('中度')) return 'moderate'
  if (value.includes('极高')) return 'veryActive'
  if (value.includes('高度')) return 'active'
  return value
}
