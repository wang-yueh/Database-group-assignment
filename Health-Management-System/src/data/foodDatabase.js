// 食物分类
export const FOOD_CATEGORIES = [
  { value: 'staple', label: '主食', icon: '🍚', color: '#f9d750' },
  { value: 'vegetable', label: '蔬菜', icon: '🥬', color: '#6bcf7f' },
  { value: 'protein', label: '肉蛋水产', icon: '🥩', color: '#ff8c42' },
  { value: 'dairy', label: '奶豆制品', icon: '🥛', color: '#acefef' },
  { value: 'fruit', label: '水果', icon: '🍎', color: '#ff6b6b' },
  { value: 'nuts', label: '坚果油脂', icon: '🥜', color: '#d898e3' }
]

// 常见食物热量表（每100g）
export const FOOD_DATABASE = {
  // 主食
  '米饭': { category: 'staple', calories: 116 },
  '面条': { category: 'staple', calories: 110 },
  '馒头': { category: 'staple', calories: 223 },
  '全麦面包': { category: 'staple', calories: 246 },
  '燕麦': { category: 'staple', calories: 367 },
  '红薯': { category: 'staple', calories: 99 },
  '玉米': { category: 'staple', calories: 112 },
  
  // 蔬菜
  '西兰花': { category: 'vegetable', calories: 33 },
  '菠菜': { category: 'vegetable', calories: 24 },
  '生菜': { category: 'vegetable', calories: 13 },
  '番茄': { category: 'vegetable', calories: 19 },
  '黄瓜': { category: 'vegetable', calories: 15 },
  '胡萝卜': { category: 'vegetable', calories: 39 },
  
  // 肉蛋水产
  '鸡胸肉': { category: 'protein', calories: 133 },
  '牛肉': { category: 'protein', calories: 250 },
  '猪肉': { category: 'protein', calories: 395 },
  '鸡蛋': { category: 'protein', calories: 144 },
  '三文鱼': { category: 'protein', calories: 208 },
  '虾': { category: 'protein', calories: 93 },
  '清蒸鱼': { category: 'protein', calories: 105 },
  
  // 奶豆制品
  '牛奶': { category: 'dairy', calories: 54 },
  '酸奶': { category: 'dairy', calories: 72 },
  '豆浆': { category: 'dairy', calories: 31 },
  '豆腐': { category: 'dairy', calories: 82 },
  
  // 水果
  '苹果': { category: 'fruit', calories: 52 },
  '香蕉': { category: 'fruit', calories: 89 },
  '橙子': { category: 'fruit', calories: 47 },
  '葡萄': { category: 'fruit', calories: 69 },
  '西瓜': { category: 'fruit', calories: 30 },
  
  // 坚果油脂
  '核桃': { category: 'nuts', calories: 654 },
  '杏仁': { category: 'nuts', calories: 579 },
  '花生': { category: 'nuts', calories: 567 },
  '橄榄油': { category: 'nuts', calories: 884 }
}

// 根据食物名称模糊查询热量
export function findFoodInfo(name) {
  if (!name) return null
  
  // 精确匹配
  if (FOOD_DATABASE[name]) return FOOD_DATABASE[name]
  
  // 模糊匹配
  const key = Object.keys(FOOD_DATABASE).find(k => 
    name.includes(k) || k.includes(name)
  )
  return key ? FOOD_DATABASE[key] : null
}