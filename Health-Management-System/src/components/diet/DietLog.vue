
<template>
  <div class="diet-log">
    <div class="page-header">
      <h1>🍽️ 膳食日志</h1>
      <button @click="openAddModal" class="add-btn">+ 记录餐食</button>
    </div>

    <!-- 日期选择 -->
    <div class="date-selector">
      <button @click="prevDay">◀ 前一天</button>
      <input type="date" v-model="selectedDate" />
      <button @click="nextDay">后一天 ▶</button>
      <button @click="goToday" class="today-btn">今天</button>
    </div>

    <!-- 每日汇总 -->
    <div class="daily-summary">
      <div class="summary-item">
        <span class="label">总热量</span>
        <span class="value">{{ dailyCalories }} 千卡</span>
      </div>
      <div class="summary-item">
        <span class="label">餐食数量</span>
        <span class="value">{{ todayMeals.length }} 项</span>
      </div>
    </div>

    <!-- 按餐次分组显示 -->
    <div v-for="mealType in mealTypes" :key="mealType.value" class="meal-section">
      <div class="meal-section-header">
        <span class="meal-icon">{{ mealType.icon }}</span>
        <h3>{{ mealType.label }}</h3>
        <span class="meal-count">{{ getMealsByType(mealType.value).length }} 项</span>
      </div>
      
      <div v-if="getMealsByType(mealType.value).length > 0" class="meal-list">
        <div v-for="meal in getMealsByType(mealType.value)" :key="meal.id" class="meal-item">
          <div class="meal-info">
            <span class="food-name">{{ meal.foodName }}</span>
            <span class="food-portion">{{ meal.portion }}</span>
            <span class="food-category" :style="{ background: getCategoryColor(meal.category) }">
              {{ getCategoryLabel(meal.category) }}
            </span>
            <span class="food-calories">{{ meal.calories }} 千卡</span>
          </div>
          <div v-if="meal.feeling" class="meal-feeling">💭 {{ meal.feeling }}</div>
          <div class="meal-actions">
            <button @click="editMeal(meal)" class="edit-btn">✏️</button>
            <button @click="deleteMeal(meal.id)" class="delete-btn">🗑️</button>
          </div>
        </div>
      </div>
      <div v-else class="empty-meal">暂无记录</div>
    </div>

    <!-- 添加/编辑弹窗 -->
    <div v-if="showModal" class="modal-mask" @click.self="closeModal">
      <div class="modal-container">
        <h2>{{ editMode ? '✏️ 编辑餐食' : '➕ 添加餐食' }}</h2>
        
        <div class="form-group">
          <label>餐次</label>
          <div class="meal-type-selector">
            <button 
              v-for="type in mealTypes" 
              :key="type.value"
              @click="formData.mealType = type.value"
              :class="{ active: formData.mealType === type.value }"
              class="type-btn"
            >
              {{ type.icon }} {{ type.label }}
            </button>
          </div>
        </div>

        <div class="form-group food-name-group">
          <label>食物名称</label>
          <input
            v-model="foodKeyword"
            placeholder="输入食物名称关键词..."
            @focus="showSuggestions = true"
            @input="onFoodInput"
            @blur="onFoodBlur"
            autocomplete="off"
          />
          <!-- 联想下拉 -->
          <div v-if="showSuggestions && foodSuggestions.length > 0" class="suggestions">
            <div
              v-for="item in foodSuggestions"
              :key="item.name"
              class="suggestion-item"
              @mousedown.prevent="selectFood(item)"
            >
              <span class="sug-name">{{ item.name }}</span>
              <span class="sug-info">{{ item.portion }} · {{ item.calories }}千卡</span>
            </div>
          </div>
        </div>

        <!-- 已选食物信息 + 分量选择 -->
        <div v-if="selectedFood" class="selected-food-box">
          <div class="selected-food-info">
            <span class="selected-label">已选：</span>
            <span class="selected-name">{{ selectedFood.name }}</span>
            <span class="selected-tag" :style="{ background: getCategoryColor(selectedFood.category) }">
              {{ getCategoryLabel(selectedFood.category) }}
            </span>
          </div>
          <div v-if="selectedFood.portionOptions && selectedFood.portionOptions.length" class="portion-options">
            <span class="portion-label">参考分量：</span>
            <button
              v-for="(opt, idx) in selectedFood.portionOptions"
              :key="idx"
              class="portion-chip"
              :class="{ active: formData.portionText === opt.label }"
              @click="choosePortion(opt)"
            >
              {{ opt.label }}
            </button>
          </div>

          <div v-else class="unknown-food-hint">
            💡 未收录食物，默认按 1 千卡/g 估算，可在下方手动修改克重。
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>分量 (克)</label>
            <input
              v-model.number="formData.portion"
              type="number"
              placeholder="100"
              @input="recalcCalories"
            />
          </div>
          <div class="form-group">
            <label>热量 (千卡)</label>
            <input v-model.number="formData.calories" type="number" placeholder="自动计算" />
          </div>
        </div>

        <div class="form-group">
          <label>食物种类</label>
          <div class="category-selector">
            <button 
              v-for="cat in foodCategories" 
              :key="cat.value"
              @click="formData.category = cat.value"
              :class="{ active: formData.category === cat.value }"
              class="cat-btn"
              :style="{ borderColor: cat.color }"
            >
              {{ cat.icon }} {{ cat.label }}
            </button>
          </div>
        </div>

        <div class="form-group">
          <label>餐后感受</label>
          <textarea v-model="formData.feeling" placeholder="记录用餐后的感受，如：很满足、有点撑..." rows="2"></textarea>
        </div>
        <div class="modal-actions">
          <button @click="saveMeal" class="save-btn">💾 保存</button>
          <button @click="closeModal" class="cancel-btn">取消</button>
        </div>
        
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { FOOD_CATEGORIES, FOOD_DATABASE, findFoodInfo } from '../../data/foodDatabase'

import { addDietApi, deleteDietApi } from '../../api';
import { useAuth } from '../../composables/useAuth';
import { useStorage } from '../../composables/useStorage';
import { MEAL_TO_DB, FOOD_CATEGORY_TO_DB } from '../../utils/dbMaps';
const { currentUser } = useAuth();

const props = defineProps({
  meals: { type: Array, default: () => [] }
})
const emit = defineEmits(['update'])
const mealTypes = [
  { value: 'breakfast', label: '早上', icon: '🌅' },
  { value: 'morning', label: '上午', icon: '☀️' },
  { value: 'lunch', label: '中午', icon: '🍱' },
  { value: 'afternoon', label: '下午', icon: '🍵' },
  { value: 'dinner', label: '晚上', icon: '🌙' },
  { value: 'night', label: '夜宵', icon: '🌃' }
]
const foodCategories = FOOD_CATEGORIES

const foodKeyword = ref('')
const showSuggestions = ref(false)
const selectedFood = ref(null)  // 选中的食物，含 { name, category, calories, portionOptions }
const foodSuggestions = ref([])

// 选中的日期：使用模块级共享状态，切换导航后保留所选日期，不自动跳回今天
const { dietSelectedDate: selectedDate } = useStorage()

// 弹窗状态
const showModal = ref(false)
const editMode = ref(false)
const formData = ref(getEmptyForm())

function getEmptyForm() {
  return {
    id: '',
    date: selectedDate.value,
    mealType: 'breakfast',
    foodName: '',
    portion: 100,
    portionText: '',
    calories: 0,
    category: 'staple',
    feeling: ''
  }
}

// 当天餐食
const todayMeals = computed(() => {
  return props.meals.filter(m => m.date === selectedDate.value)
})

// 每日总热量
const dailyCalories = computed(() => {
  return todayMeals.value.reduce((sum, m) => sum + (Number(m.calories) || 0), 0)
})

// 按餐次获取餐食
function getMealsByType(type) {
  return todayMeals.value.filter(m => m.mealType === type)
}

/**
 * 把 "1个(约100g)" / "1碗(250g)" / "100g" 这类字符串
 * 解析成 [{ label: '1个', grams: 100 }, ...]
 */
function parsePortionOptions(portionStr) {
  if (!portionStr) return []
  const options = []
  const text = String(portionStr)
  // 匹配 "1个(约100g)" 或 "1碗(250g)" 这类
  const regex = /([^()]+?)\(约?(\d+)\s*g?\)/g
  let m
  while ((m = regex.exec(text)) !== null) {
    const label = m[1].trim()
    const grams = Number(m[2])
    if (grams > 0) options.push({ label, grams })
  }
  // 匹配 "100g" 这种只有克重的
  if (options.length === 0) {
    const gm = text.match(/(\d+)\s*g/)
    if (gm) options.push({ label: `${gm[1]}g`, grams: Number(gm[1]) })
  }
  return options
}
/* ---------- 输入时检索食物库 ---------- */
function onFoodInput() {
  const kw = foodKeyword.value.trim()
  showSuggestions.value = true

  if (!kw) {
    foodSuggestions.value = []
    selectedFood.value = null
    formData.value.foodName = ''
    formData.value.calories = 0
    formData.value.category = 'staple'
    return
  }

  const matches = Object.entries(FOOD_DATABASE)
    .filter(([name]) => name.includes(kw))
    .map(([name, info]) => ({
      name,
      category: info.category,
      calories: info.calories,
      portion: info.portion,
      // 计算相关度分数
      score: name === kw ? 100 : (name.startsWith(kw) ? 50 : (name.includes(kw) ? 10 : 0))
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 60) 
    .map(item => {
      delete item.score 
      return item
    })

  foodSuggestions.value = matches

  if (matches.length === 0) {
    // 未匹配到
    selectedFood.value = {
      name: kw,
      category: 'other',
      calories: 0,
      portion: '',
      portionOptions: []
    }
    formData.value.foodName = kw
    formData.value.category = 'other'
  } else {
    // 匹配到了，如果当前没选或名称变了，清空选中状态
    if (selectedFood.value && !matches.some(m => m.name === selectedFood.value.name)) {
      selectedFood.value = null
    }
  }
}

function onFoodBlur() {
  // 延迟关闭，让点击事件能触发
  setTimeout(() => { showSuggestions.value = false }, 150)
}
/* ---------- 选中某个食物 ---------- */
function selectFood(item) {
  foodKeyword.value = item.name
  showSuggestions.value = false
  // 保存食物原始信息
  selectedFood.value = {
    name: item.name,
    category: item.category,
    calories: item.calories,  // 每份热量（不是每 100g）
    portion: item.portion,
    portionOptions: parsePortionOptions(item.portion)
  }
  formData.value.category = item.category
  formData.value.foodName = item.name
  // 默认填入第一项分量
  const firstOpt = selectedFood.value.portionOptions[0]
  if (firstOpt) {
    formData.value.portion = firstOpt.grams
    formData.value.calories = item.calories
  } else {
    formData.value.portion = 100
    formData.value.calories = item.calories
  }
}
/* ---------- 选择参考分量 ---------- */
function choosePortion(opt) {
  formData.value.portion = opt.grams
  if (selectedFood.value) {
    // 如果是从库中选的，按比例算
    const baseGrams = selectedFood.value.portionOptions[0]?.grams || 100
    const baseCal = selectedFood.value.calories
    formData.value.calories = Math.round(baseCal * opt.grams / baseGrams)
  } else {
    // 非库中食物：按 1千卡/g 兜底
    formData.value.calories = Math.round(opt.grams * 1.0)
  }
}
/* ---------- 手动改克重时重新计算 ---------- */
function recalcCalories() {
  if (selectedFood.value && selectedFood.value.portionOptions?.length) {
    // 库中食物：按基准份量换算
    const baseGrams = selectedFood.value.portionOptions[0].grams || 100
    const baseCal = selectedFood.value.calories
    formData.value.calories = Math.round(baseCal * formData.value.portion / baseGrams)
  } 
  else {
    // 库外食物：按 1千卡/g 算个默认值
    formData.value.calories = Math.round(formData.value.portion * 1.0)
  }
}
/* ---------- 手动输入食物名时兜底 ---------- */
function autoFillNutrition() {
  if (!formData.value.foodName) return
  const info = findFoodInfo(formData.value.foodName)
  if (info) {
    formData.value.category = info.category
    formData.value.calories = Math.round(info.calories * formData.value.portion / 100)
  }
}

// 获取分类颜色
function getCategoryColor(catValue) {
  const cat = foodCategories.find(c => c.value === catValue)
  return cat ? cat.color : '#eee'
}

function getCategoryLabel(catValue) {
  const cat = foodCategories.find(c => c.value === catValue)
  return cat ? `${cat.icon} ${cat.label}` : ''
}

// 日期切换
function prevDay() {
  const d = new Date(selectedDate.value)
  d.setDate(d.getDate() - 1)
  selectedDate.value = d.toISOString().split('T')[0]
}
function nextDay() {
  const d = new Date(selectedDate.value)
  d.setDate(d.getDate() + 1)
  selectedDate.value = d.toISOString().split('T')[0]
}
function goToday() {
  selectedDate.value = new Date().toISOString().split('T')[0]
}

// 弹窗操作
function openAddModal() {
  editMode.value = false
  formData.value = getEmptyForm()
  foodKeyword.value = ''
  selectedFood.value = null
  showSuggestions.value = false
  foodSuggestions.value = []
  showModal.value = true
}

function editMeal(meal) {
  editMode.value = true
  formData.value = { ...meal }
  foodKeyword.value = meal.foodName || ''
  selectedFood.value = null
  showSuggestions.value = false
  foodSuggestions.value = []
  // 如果该食物在库中，重新载入参考分量
  const info = findFoodInfo(meal.foodName)
  if (info) {
    selectedFood.value = {
      name: meal.foodName,
      category: info.category,
      calories: info.calories,
      portion: info.portion,
      portionOptions: parsePortionOptions(info.portion)
    }
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  foodKeyword.value = ''
  selectedFood.value = null
  showSuggestions.value = false
  foodSuggestions.value = []
}

async function saveMeal() {
  if (!formData.value.foodName) return alert('请输入食物名称');
  if (!formData.value.calories) formData.value.calories = Math.round(formData.value.portion);

  try {
    await addDietApi({
      user_id: currentUser.value.user_id,
      record_date: selectedDate.value,
      meal: MEAL_TO_DB[formData.value.mealType] || formData.value.mealType,
      food_name: formData.value.foodName,
      portion: formData.value.portion + 'g',
      calories_kcal: formData.value.calories,
      food_category: FOOD_CATEGORY_TO_DB[formData.value.category] || formData.value.category,
      note: formData.value.feeling
    });
    
    // 已写入后端数据库，通知父组件重新拉取
    emit('update');

    closeModal();
  } catch (e) {
    alert('保存失败');
  }
}

async function deleteMeal(id) {
  if (!confirm('确定删除吗？')) return;
  try {
    await deleteDietApi(id);
    emit('update');
  } catch (e) {
    alert('删除失败');
  }
}
</script>

<style scoped>
.diet-log {
  max-width: 1000px;
  margin: 2rem auto;
  padding: 2rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.page-header h1 {
  margin: 0;
  color: #1a2e1d;
}

.add-btn {
  padding: 10px 24px;
  background: #164a1e;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
}

.date-selector {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.date-selector button {
  padding: 8px 16px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 6px;
  cursor: pointer;
}

.date-selector input {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
}

.today-btn {
  background: #164a1e !important;
  color: white;
  border-color: #164a1e !important;
}

.daily-summary {
  display: flex;
  gap: 20px;
  padding: 16px 24px;
  background: linear-gradient(135deg, #38925f 0%, #dde389 100%);
  border-radius: 12px;
  color: white;
  margin-bottom: 2rem;
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.summary-item .label {
  font-size: 12px;
  opacity: 0.9;
}

.summary-item .value {
  font-size: 20px;
  font-weight: bold;
}

.meal-section {
  margin-bottom: 2rem;
  background: white;
  border-radius: 12px;
  padding: 1rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.meal-section-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #eee;
  margin-bottom: 12px;
}

.meal-section-header h3 {
  margin: 0;
  flex: 1;
  color: #333;
}

.meal-count {
  font-size: 13px;
  color: #999;
}

.meal-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 8px;
  background: #fafafa;
  margin-bottom: 8px;
}

.meal-info {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.food-name {
  font-weight: 600;
  color: #333;
  min-width: 100px;
}

.food-portion {
  color: #666;
  font-size: 13px;
}

.food-category {
  padding: 2px 10px;
  border-radius: 20px;
  font-size: 12px;
  color: #333;
}

.food-calories {
  color: #ff6b6b;
  font-weight: 500;
  margin-left: auto;
}

.meal-feeling {
  font-size: 13px;
  color: #888;
  font-style: italic;
}

.meal-actions {
  display: flex;
  gap: 8px;
  align-self: flex-end;
}

.meal-actions button {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  padding: 4px;
}

.empty-meal {
  text-align: center;
  color: #ccc;
  padding: 12px;
  font-size: 13px;
}

/* 弹窗 */
.modal-mask {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal-container {
  background: white;
  border-radius: 16px;
  padding: 28px;
  width: 90%;
  max-width: 550px;
  max-height: 85vh;
  overflow-y: auto;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #555;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  box-sizing: border-box;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.meal-type-selector,
.category-selector {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.type-btn,
.cat-btn {
  padding: 6px 14px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 20px;
  cursor: pointer;
  font-size: 13px;
}

.type-btn.active,
.cat-btn.active {
  background: #164a1e;
  color: white;
  border-color: #164a1e;
}

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 24px;
}

.save-btn {
  padding: 10px 24px;
  background: #164a1e;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.cancel-btn {
  padding: 10px 24px;
  background: #e0e0e0;
  color: #666;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.food-name-group {
  position: relative;
}

.suggestions {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 1px solid #ddd;
  border-radius: 10px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  max-height: 260px;
  overflow-y: auto;
  z-index: 50;
  margin-top: 4px;
}

.suggestion-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
  transition: background 0.2s;
}
.suggestion-item:last-child { border-bottom: none; }
.suggestion-item:hover { background: #f0f9f3; }

.sug-name { color: #333; font-size: 14px; }
.sug-info { color: #999; font-size: 12px; }

/* 已选食物信息 */
.selected-food-box {
  background: #f7fbf8;
  border: 1px solid #d6ecdc;
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 16px;
}
.selected-food-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.selected-label { font-size: 13px; color: #888; }
.selected-name { font-weight: 600; color: #164a1e; }
.selected-tag {
  padding: 2px 10px;
  border-radius: 20px;
  font-size: 12px;
  color: #333;
}

.portion-options {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.portion-label { font-size: 12px; color: #888; }

.portion-chip {
  padding: 5px 12px;
  border: 1px solid #d6ecdc;
  background: white;
  border-radius: 16px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  color: #164a1e;
}
.portion-chip:hover { background: #e7f8e7; }
.portion-chip.active {
  background: #164a1e;
  color: white;
  border-color: #164a1e;
}

.unknown-food-hint {
  font-size: 12px;
  color: #e67e22;
  background: #fff7e6;
  padding: 8px 12px;
  border-radius: 8px;
  margin-top: 8px;
}
</style>
