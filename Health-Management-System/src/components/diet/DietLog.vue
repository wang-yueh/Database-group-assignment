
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

        <!-- 食物名称头部 -->
        <div class="food-header">
          <label>食物列表</label>
          <button type="button" class="add-food-btn" @click="addNewFoodItem">➕ 添加食物</button>
        </div>

        <!-- 循环渲染食物列表 -->
        <div 
          v-for="(item, index) in formData.foodItems" 
          :key="index"
          class="food-item-card"
          :class="{ active: currentFoodIndex === index }"
          :ref="el => setFoodItemRef(el, index)"
          @click="currentFoodIndex = index"
        >
          <div class="food-item-title">
            食物 {{ index + 1 }}
            <button 
              v-if="formData.foodItems.length > 1" 
              class="remove-btn" 
              @click.stop="removeFoodItem(index)"
            >✕</button>
          </div>
          
          <!-- 食物名称输入 + 联想 -->
          <div class="form-group food-name-group">
            <input
              v-model="item.foodName"
              placeholder="输入食物名称..."
              @focus="handleFocus(index)"
              @input="onFoodInput($event, index)"
              @blur="onFoodBlur"
              autocomplete="off"
            />
            <!-- 联想下拉（只在当前激活的行显示） -->
            <div v-if="showSuggestions && foodSuggestions.length > 0 && currentFoodIndex === index" class="suggestions">
              <div
                v-for="food in foodSuggestions"
                :key="food.name"
                class="suggestion-item"
                @mousedown.prevent="selectFood(food, index)"
              >
                <span class="sug-name">{{ food.name }}</span>
                <span class="sug-info">{{ food.portion }} · {{ food.calories }}千卡</span>
              </div>
            </div>
          </div>

          <!-- 已选食物提示 -->
          <div v-if="selectedFoods[index]" class="selected-food-box">
            <div class="selected-food-info">
              <span class="selected-label">已选：</span>
              <span class="selected-name">{{ selectedFoods[index].name }}</span>
              <span class="selected-tag" :style="{ background: getCategoryColor(selectedFoods[index].category) }">
                {{ getCategoryLabel(selectedFoods[index].category) }}
              </span>
            </div>
            
            <!-- 有参考分量的按钮 -->
            <div v-if="selectedFoods[index].portionOptions && selectedFoods[index].portionOptions.length" class="portion-options">
              <button
                v-for="(opt, idx) in selectedFoods[index].portionOptions"
                :key="idx"
                class="portion-chip"
                :class="{ active: item.portionText === opt.label }"
                @click="choosePortion(opt, index)"
              >
                {{ opt.label }}
              </button>
            </div>
            
            <!-- ✅ 只有未收录食物才显示 1千卡/g 提示 -->
            <div v-else-if="!selectedFoods[index].isKnown" class="unknown-food-hint">
              💡 未收录食物，默认按 1 千卡/g 估算，可在下方手动修改克重。
            </div>
            
            <!-- ✅ 如果是已收录的食物，但没有解析出克重（比如 1中杯） -->
            <div v-else class="known-food-hint">
              ℹ️ 该食物暂未提供标准克重选项，可直接手动输入克重。
            </div>
          </div>

          <!-- 分量和热量 -->
          <div class="form-row">
            <div class="form-group">
              <label>分量 (克)</label>
              <input
                v-model.number="item.portion"
                type="number"
                placeholder="100"
                @input="recalcCalories(index)"
              />
            </div>
            <div class="form-group">
              <label>热量 (千卡)</label>
              <input v-model.number="item.calories" type="number" />
            </div>
          </div>
        </div>

        <!-- 食物种类 -->
        <div class="form-group" v-if="formData.foodItems.length > 0">
          <label>当前食物种类</label>
          <div class="category-selector">
            <button 
              v-for="cat in foodCategories" 
              :key="cat.value"
              @click="formData.foodItems[currentFoodIndex].category = cat.value"
              :class="{ active: formData.foodItems[currentFoodIndex].category === cat.value }"
              class="cat-btn"
              :style="{ 
                borderColor: cat.color,
                background: formData.foodItems[currentFoodIndex].category === cat.value ? cat.color : 'white',
                color: formData.foodItems[currentFoodIndex].category === cat.value ? '#fff' : '#333'
              }"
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
import { ref, computed, nextTick } from 'vue'
import { FOOD_CATEGORIES, FOOD_DATABASE, findFoodInfo } from '../../data/foodDatabase'
import { addDietApi, deleteDietApi } from '../../api';
import { useAuth } from '../../composables/useAuth';
import { useStorage } from '../../composables/useStorage';

const { currentUser } = useAuth();

const props = defineProps({
  meals: { type: Array, default: () => [] }
})
const emit = defineEmits(['update', 'add-multiple'])
const mealTypes = [
  { value: 'breakfast', label: '早上', icon: '🌅' },
  { value: 'morning', label: '上午', icon: '☀️' },
  { value: 'lunch', label: '中午', icon: '🍱' },
  { value: 'afternoon', label: '下午', icon: '🍵' },
  { value: 'dinner', label: '晚上', icon: '🌙' },
  { value: 'night', label: '夜宵', icon: '🌃' }
]
const foodCategories = FOOD_CATEGORIES

const showModal = ref(false)
const editMode = ref(false)
const currentFoodIndex = ref(0)
const selectedFoods = ref({})
const showSuggestions = ref(false)
const foodSuggestions = ref([])

const { dietSelectedDate: selectedDate } = useStorage()

const formData = ref({
  id: '',
  date: selectedDate.value,
  mealType: 'breakfast',
  foodItems: [], // 食物数组
  feeling: ''
})
// 生成一个空的食物项
function getEmptyFoodItem() {
  return {
    foodName: '',
    portion: 0,
    portionText: '',
    calories: 0,
    category: 'other'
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

/* 从数据库存储的分量文本中解析克重，如 "1碗(约250g)" -> 250、"100g" -> 100 */
function parsePortionGrams(portionStr) {
  if (portionStr === null || portionStr === undefined || portionStr === '') return 100
  const text = String(portionStr).trim()
  // 形如 250g / 250 g
  const gramMatch = text.match(/(\d+(?:\.\d+)?)\s*g/i)
  if (gramMatch) return Number(gramMatch[1])
  // 纯数字
  if (/^\d+(?:\.\d+)?$/.test(text)) return Number(text)
  return 100
}

/* 解析份量 */
function parsePortionOptions(portionStr) {
  if (!portionStr) return []
  const options = []
  const text = String(portionStr)
  
  const regex = /([^()]+?)\(约?(\d+)\s*(?:g|ml)\)/gi
  let m
  while ((m = regex.exec(text)) !== null) {
    const label = m[1].trim()
    const grams = Number(m[2]) // 液体按 1ml = 1g 近似计算
    if (grams > 0) options.push({ label, grams })
  }
  
  // 匹配 "100g" 或 "250ml" 这种只有单位的
  if (options.length === 0) {
    const gm = text.match(/(\d+)\s*(?:g|ml)/i)
    if (gm) options.push({ label: text, grams: Number(gm[1]) })
  }
  
  return options
}
/* ---------- 输入时检索食物库 ---------- */
function onFoodInput(event, index) {
  const kw = event.target.value.trim()
  formData.value.foodItems[index].foodName = event.target.value
  showSuggestions.value = index

  if (!kw) {
    foodSuggestions.value = []
    showSuggestions.value = false
    selectedFoods.value[index] = null
    formData.value.foodItems[index].portion = 0
    formData.value.foodItems[index].calories = 0
    formData.value.foodItems[index].category = 'other'
    return
  }
  showSuggestions.value = true
  const matches = Object.entries(FOOD_DATABASE)
    .filter(([name]) => name.includes(kw))
    .slice(0, 100)
    .map(([name, info]) => ({
      name,
      category: info.category,
      calories: info.calories,
      portion: info.portion
    }))
  foodSuggestions.value = matches

  if (matches.length === 0) {
    // 未知食物兜底
    selectedFoods.value[index] = { 
      name: kw, 
      category: 'other', 
      portionOptions: [],
      isKnown: false  
    }
    formData.value.foodItems[index].category = 'other'
    formData.value.foodItems[index].portion = 100
    formData.value.foodItems[index].calories = 100
  } else {
    if (selectedFoods.value[index] && !matches.some(m => m.name === selectedFoods.value[index].name)) {
      selectedFoods.value[index] = null
    }
  }
}
// 处理输入框获得焦点
function handleFocus(index) {
  currentFoodIndex.value = index
  foodSuggestions.value = []
  showSuggestions.value = false
}

function onFoodBlur() {
  // 延迟关闭，让点击事件能触发
  setTimeout(() => { showSuggestions.value = false }, 150)
}
/* ---------- 选中某个食物 ---------- */
function selectFood(item, index) {
  formData.value.foodItems[index].foodName = item.name
  showSuggestions.value = false
  
  const options = parsePortionOptions(item.portion)
  selectedFoods.value[index] = {
    name: item.name,
    category: item.category,
    calories: item.calories,
    portion: item.portion,
    portionOptions: options, // 可能为空数组
    isKnown: true         
  }
  
  formData.value.foodItems[index].category = item.category
  const firstOpt = options[0]
  if (firstOpt) {
    formData.value.foodItems[index].portion = firstOpt.grams
    formData.value.foodItems[index].portionText = firstOpt.label
    formData.value.foodItems[index].calories = item.calories
  } else {
    // ✅ 如果库里有这个食物，但没写克重，默认给 100g，并按它的总热量算
    formData.value.foodItems[index].portion = 100
    formData.value.foodItems[index].portionText = ''
    formData.value.foodItems[index].calories = item.calories
  }
}

/* ---------- 选择参考分量 ---------- */
function choosePortion(opt, index) {
  formData.value.foodItems[index].portion = opt.grams
  formData.value.foodItems[index].portionText = opt.label
  
  if (selectedFoods.value[index]) {
    const baseGrams = selectedFoods.value[index].portionOptions[0]?.grams || 100
    const baseCal = selectedFoods.value[index].calories
    formData.value.foodItems[index].calories = Math.round(baseCal * opt.grams / baseGrams)
  }
}
/* ---------- 手动改克重时重新计算 ---------- */
function recalcCalories(index) {
  const item = formData.value.foodItems[index]
  const sf = selectedFoods.value[index]

  if (sf) {
    if (sf.portionOptions && sf.portionOptions.length > 0) {
      const baseGrams = sf.portionOptions[0].grams || 100
      const baseCal = sf.calories
      item.calories = Math.round(baseCal * item.portion / baseGrams)
    } else {
      item.calories = Math.round(Number(item.portion || 0) * 1.0)
    }
  } else {
    // 未收录食物：按 1千卡/g 算
    item.calories = Math.round(Number(item.portion || 0) * 1.0)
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
  formData.value = {
    id: '',
    date: selectedDate.value,
    mealType: 'breakfast',
    foodItems: [getEmptyFoodItem()],
    feeling: ''
  }
  currentFoodIndex.value = 0
  selectedFoods.value = {}
  showSuggestions.value = false
  showModal.value = true
}

const foodItemRefs = ref([])
function setFoodItemRef(el, index) {
  if (el) {
    foodItemRefs.value[index] = el
  }
}
// 点击添加新食物
function addNewFoodItem() {
  formData.value.foodItems.push(getEmptyFoodItem())
  const newIndex = formData.value.foodItems.length - 1
  currentFoodIndex.value = newIndex // 自动切到新加的那行
  
  nextTick(() => {
    const el = foodItemRefs.value[newIndex]
    if (el) {
      el.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center' // 让新元素滚动到弹窗可视区域的正中间
      })
    }
  })
}

// 删除食物
function removeFoodItem(index) {
  formData.value.foodItems.splice(index, 1)
  if (currentFoodIndex.value >= formData.value.foodItems.length) {
    currentFoodIndex.value = formData.value.foodItems.length - 1
  }
}

function editMeal(meal) {
  editMode.value = true
  const portion = parsePortionGrams(meal.portion)
  
  const info = findFoodInfo(meal.foodName)
  selectedFoods.value = {}

  let portionText = ''
  if (info) {
    const portionOptions = parsePortionOptions(info.portion)
    selectedFoods.value[0] = {
      name: meal.foodName,
      category: info.category,
      calories: info.calories,
      portion: info.portion,
      portionOptions
    }
    // ✅ 关键：如果没有解析出克重，就用数据库里的原值作为基准，保证比例正确
    if (portionOptions.length === 0 && portion > 0) {
      selectedFoods.value[0].portionOptions = [{ label: '原份量', grams: portion }]
      selectedFoods.value[0].calories = Number(meal.calories)
    }
    const matched = portionOptions.find(o => o.grams === portion)
    if (matched) portionText = matched.label
  }

  formData.value = {
    id: meal.id,
    date: meal.date,
    mealType: meal.mealType,
    foodItems: [{
      foodName: meal.foodName,
      portion: portion,
      portionText: portionText,
      calories: Number(meal.calories), 
      category: meal.category || info?.category || 'other'
    }],
    feeling: meal.feeling
  }
  currentFoodIndex.value = 0
  showSuggestions.value = false
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  showSuggestions.value = false
  foodSuggestions.value = []
  selectedFoods.value = {}
  currentFoodIndex.value = 0
}

async function saveMeal() {
  if (formData.value.foodItems.length === 0) {
    alert('请至少添加一种食物')
    return
  }
  
  // 校验是否所有食物都填了名字
  for (const item of formData.value.foodItems) {
    if (!item.foodName) {
      alert('请填写所有食物的名称')
      return
    }
  }

  try {
    const recordsToSave = formData.value.foodItems.map((item, index) => ({
      // 编辑模式下第一条记录带上原记录 id，保存时覆盖原记录
      id: editMode.value && index === 0 ? formData.value.id : '',
      date: formData.value.date,
      mealType: formData.value.mealType,
      foodName: item.foodName,
      portion: item.portion + 'g',
      calories: item.calories,
      category: item.category,
      feeling: formData.value.feeling
    }))
    
    emit('add-multiple', recordsToSave) 
    closeModal()
  } catch (e) {
    console.error(e)
  }
}

async function deleteMeal(id) {
  if (!confirm('确定删除这条记录吗？')) return;
  try {
    await deleteDietApi(id);
    
    emit('update');
  } catch (e) {
    console.error('删除失败:', e);
    alert('删除失败，请重试');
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
  font-size: 14px;
  color: #455e52;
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

.food-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.add-food-btn {
  background: #e7f8e7;
  color: #164a1e;
  border: 1px solid #164a1e;
  padding: 4px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
}
.add-food-btn:hover {
  background: #164a1e;
  color: white;
}

.food-item-card {
  border: 1px solid #eee;
  padding: 16px;
  border-radius: 12px;
  margin-bottom: 16px;
  background: #fafafa;
  transition: all 0.2s;
  cursor: pointer;
}

.food-item-card.active {
  border-color: #164a1e;
  box-shadow: 0 0 0 2px rgba(22, 74, 30, 0.1);
  background: white;
}

.food-item-title {
  display: flex;
  justify-content: space-between;
  font-weight: bold;
  color: #666;
  font-size: 13px;
  margin-bottom: 12px;
}

.remove-btn {
  background: none;
  border: none;
  color: #ff4d4f;
  cursor: pointer;
  font-size: 14px;
}

.known-food-hint {
  font-size: 12px;
  color: #4a90e2;
  background: #e8f4f8;
  padding: 8px 12px;
  border-radius: 8px;
  margin-top: 8px;
}
</style>
