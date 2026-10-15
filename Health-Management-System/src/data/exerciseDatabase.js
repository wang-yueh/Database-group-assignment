export const EXERCISE_TYPES = [
  { value: 'running', label: '跑步', icon: '🏃', met: 8.0 },
  { value: 'rope', label: '跳绳', icon: '🪢', met: 10.0 },
  { value: 'strength', label: '力量训练', icon: '🏋️', met: 6.0 },
  { value: 'walking', label: '步行', icon: '🚶', met: 3.5 },
  { value: 'cycling', label: '骑行', icon: '🚴', met: 7.5 },
  { value: 'swimming', label: '游泳', icon: '🏊', met: 8.0 },
  { value: 'yoga', label: '瑜伽', icon: '🧘', met: 3.0 },
  { value: 'badminton', label: '球类运动', icon: '🏸', met: 5.0 },
  { value: 'skiing', label: '滑雪', icon: '⛷️', met: 7.0 },
  { value: 'hiking', label: '徒步', icon: '🥾', met: 4.0 },
  { value: 'other', label: '其他', icon: '❓', met: 3.0 },
]

export const INTENSITY_LEVELS = [
  { value: 'low', label: '低强度', factor: 0.8 },
  { value: 'medium', label: '中等强度', factor: 1.0 },
  { value: 'high', label: '高强度', factor: 1.3 }
]

// 计算消耗热量: 消耗 = MET × 体重(kg) × 时长(h) × 强度系数
export function calculateCaloriesBurned(exerciseType, duration, intensity, weight) {
  const type = EXERCISE_TYPES.find(t => t.value === exerciseType)
  const level = INTENSITY_LEVELS.find(l => l.value === intensity)
  if (!type || !level || !weight) return 0
  
  const hours = duration / 60
  return Math.round(type.met * weight * hours * level.factor)
}