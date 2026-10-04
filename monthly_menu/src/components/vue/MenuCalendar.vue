<template>
  <div class="calendar">
    <!-- 日历头部 -->
    <div class="calendar-header">
      <button @click="prevMonth" class="nav-btn">
        <span>◀</span>
      </button>
      <div class="current-date">
        <h2>{{ currentYear }}年 {{ currentMonth }}月</h2>
      </div>
      <button @click="nextMonth" class="nav-btn">
        <span>▶</span>
      </button>
    </div>

    <!-- 星期标题 -->
    <div class="weekdays">
      <div v-for="day in weekDays" :key="day" class="weekday">
        {{ day }}
      </div>
    </div>

    <!-- 日历网格 -->
    <div class="calendar-grid">
      <div
        v-for="(day, index) in calendarDays"
        :key="index"
        class="calendar-day"
        :class="{
          'other-month': !day.isCurrentMonth,
          'today': day.isToday,
          'has-meal': day.hasMeal,
          'has-star': getStarredMealForDate(day.date)
        }"
        @click="selectDay(day)"
      >
        <span class="day-number">{{ day.day }}</span>
        <div v-if="day.hasMeal" class="meal-indicator">
           <!-- 显示星标餐食，如果没有则显示第一个餐食 -->
          <div v-if="getStarredMealForDate(day.date)" class="starred-meal">
            <span class="star-icon">⭐</span>
            <span class="meal-preview">{{ getStarredMealForDate(day.date).mealName?.slice(0, 8) }}{{ getStarredMealForDate(day.date).mealName?.length > 8 ? '...' : '' }}</span>
          </div>
          <div v-else class="default-meal">
            <span class="meal-dot"></span>
            <span class="meal-preview">{{ day.mealPreview }}</span>
          </div>
        </div>
        
        <!-- 悬停提示 -->
        <div v-if="day.hasMeal && day.meals && day.meals.length" class="meal-tooltip">
          <div class="tooltip-title">{{ day.date }}</div>
          <div 
            v-for="meal in day.meals" 
            :key="meal.type"
            class="tooltip-meal"
            v-if="meal && meal.name"
          >
            <span class="tooltip-type">{{ meal.type || '餐食' }}</span>
            <span class="tooltip-name">{{ meal.name }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 选中的日期详情 -->
    <div v-if="showSelectedDayModal" class="modal-mask" @click.self="closeSelectedDayModal">
      <div class="modal-container">
        <div class="modal-header">
          <h3>{{ selectedDay?.date }} 的六餐</h3>
          <button @click="closeSelectedDayModal" class="close-icon">✕</button>
        </div>
        
        <div v-if="selectedDayMeals.length > 0" class="meals-list">
          <div 
            v-for="(meal, idx) in selectedDayMeals" 
            :key="idx"
            class="meal-card"
            :class="getMealClass(meal.type)"
          >
            <div class="meal-time">{{ meal.type }}</div>
            <div class="meal-name">{{ meal.name || '未记录' }}</div>
            <button 
              v-if="meal.name"
              @click="toggleStar(meal, selectedDay.date)"
              class="star-btn"
              :class="{ active: starredMeals[`${selectedDay.date}_${meal.type}`] }"
            >
              {{ starredMeals[`${selectedDay.date}_${meal.type}`] ? '⭐' : '☆' }}
            </button>
          </div>
        </div>
        <div v-else class="empty-meals">
          <p>还没有记录今天的餐食，点击下方按钮添加吧~</p>
        </div>
        
        <div class="modal-actions">
          <button @click="openAddMealForDay" class="add-meal-btn">
            + 添加/编辑餐食
          </button>
          <button @click="closeSelectedDayModal" class="cancel-btn">保存</button>
        </div>
      </div>
    </div>

    <!-- 添加/编辑餐食弹窗 -->
    <div v-if="showMealModal" class="modal-mask" @click.self="closeMealModal">
      <div class="modal-container">
        <h2>{{ editDate }} 的六餐</h2>
        <div class="meals-edit-form">
          <div 
            v-for="(meal, idx) in editingMeals" 
            :key="idx"
            class="meal-edit-row"
          >
            <label class="meal-type-label">{{ meal.type }}</label>
            <input 
              v-model="meal.name" 
              :placeholder="`输入${meal.type}内容`"
              class="meal-edit-input"
            />
          </div>
        </div>
        <div class="modal-actions">
          <button @click="saveDayMeals" class="save-btn">💾 保存</button>
          <button @click="closeMealModal" class="cancel-btn">取消</button>
        </div>
      </div>
    </div>
  </div>

</template>

<script setup>
import { ref, computed , onMounted} from 'vue'

const props = defineProps({
  menus: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update-menus'])

// 星期标题
const weekDays = ['日', '一', '二', '三', '四', '五', '六']

// 当前显示的日期
const currentDate = ref(new Date())
const currentYear = computed(() => currentDate.value.getFullYear())
const currentMonth = computed(() => currentDate.value.getMonth() + 1)

// 选中的日期
const selectedDay = ref(null)
const showSelectedDayModal = ref(false)
const showMealModal = ref(false)
const editDate = ref('')
const editingMeals = ref([])

// 获取某月天数
function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate()
}

// 获取某月第一天是星期几
function getFirstDayIndex(year, month) {
  return new Date(year, month - 1, 1).getDay()
}

// 获取当天日期的餐食预览
function getMealPreview(dateStr, meals) {
  const mealNames = meals.filter(m => m.name).map(m => m.name)
  if (mealNames.length === 0) return ''
  return mealNames[0].slice(0, 8) + (mealNames[0].length > 8 ? '...' : '')
}

// 获取某天的餐食数据
function getMealsForDate(dateStr) {
  const menu = props.menus.find(m => m.date === dateStr)
  if (menu) {
    return menu.meals
  }
  return [
    { type: '🌅 早餐', name: '' },
    { type: '☀️ 上午加餐', name: '' },
    { type: '🍱 午餐', name: '' },
    { type: '🍵 下午加餐', name: '' },
    { type: '🌙 晚餐', name: '' },
    { type: '🌃 夜宵', name: '' },
  ]
}

// 构建日历网格
const calendarDays = computed(() => {
  const year = currentYear.value
  const month = currentMonth.value
  const daysInMonth = getDaysInMonth(year, month)
  const firstDayIndex = getFirstDayIndex(year, month)
  const today = new Date()
  const todayStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`
  
  const days = []
  
  // 添加上月天数
  const prevMonthDays = getDaysInMonth(year, month - 1)
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i
    const dateStr = `${year}.${String(month - 1).padStart(2, '0')}.${String(dayNum).padStart(2, '0')}`
    const menu = props.menus.find(m => m.date === dateStr)
    days.push({
      day: dayNum,
      date: dateStr,
      isCurrentMonth: false,
      isToday: false,
      // 只有当存在至少一项有名称的餐食时才算有餐食
      hasMeal: !!(menu && menu.meals && menu.meals.some(m => m.name)),
      mealPreview: menu && menu.meals && menu.meals.some(m => m.name) ? getMealPreview(dateStr, menu.meals) : '',
      meals: menu ? menu.meals : []
    })
  }
  
  // 添加当月天数
  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${year}.${String(month).padStart(2, '0')}.${String(i).padStart(2, '0')}`
    const isToday = dateStr === todayStr
    const menu = props.menus.find(m => m.date === dateStr)
    days.push({
      day: i,
      date: dateStr,
      isCurrentMonth: true,
      isToday: isToday,
      hasMeal: !!(menu && menu.meals && menu.meals.some(m => m.name)),
      mealPreview: menu && menu.meals && menu.meals.some(m => m.name) ? getMealPreview(dateStr, menu.meals) : '',
      meals: menu ? menu.meals : []
    })
  }
  
  // 添加下月天数（补齐6行）
  const remaining = 42 - days.length
  for (let i = 1; i <= remaining; i++) {
    const dateStr = `${year}.${String(month + 1).padStart(2, '0')}.${String(i).padStart(2, '0')}`
    const menu = props.menus.find(m => m.date === dateStr)
    days.push({
      day: i,
      date: dateStr,
      isCurrentMonth: false,
      isToday: false,
      hasMeal: !!(menu && menu.meals && menu.meals.some(m => m.name)),
      mealPreview: menu && menu.meals && menu.meals.some(m => m.name) ? getMealPreview(dateStr, menu.meals) : '',
      meals: menu ? menu.meals : []
    })
  }
  
  return days
})

// 选中的日期的餐食
const selectedDayMeals = computed(() => {
  if (!selectedDay.value) return []
  return selectedDay.value.meals || []
})

// 选择日期
function selectDay(day) {
  selectedDay.value = day
  showSelectedDayModal.value = true
}

// 关闭选中的日期弹窗
function closeSelectedDayModal() {
  showSelectedDayModal.value = false
  selectedDay.value = null
}

// 打开添加餐食弹窗
function openAddMealForDay() {
  if (!selectedDay.value) return
  
  editDate.value = selectedDay.value.date
  
  // 获取当天的餐食数据
  const meals = getMealsForDate(editDate.value)
  editingMeals.value = JSON.parse(JSON.stringify(meals))
  showMealModal.value = true
  showSelectedDayModal.value = false
}

// 关闭弹窗
function closeMealModal() {
  showMealModal.value = false
  editingMeals.value = []
  showSelectedDayModal.value = true
}

// 保存某天的餐食
function saveDayMeals() {
  const existingIndex = props.menus.findIndex(m => m.date === editDate.value)
  
  const newMenu = {
    id: existingIndex !== -1 ? props.menus[existingIndex].id : Date.now().toString(),
    date: editDate.value,
    meals: JSON.parse(JSON.stringify(editingMeals.value))
  }
  
  let updatedMenus
  // 如果所有餐食都为空，则视为删除该日期的菜单
  const hasAnyMeal = newMenu.meals && newMenu.meals.some(m => m.name)
  if (existingIndex !== -1) {
    updatedMenus = [...props.menus]
    if (hasAnyMeal) {
      updatedMenus[existingIndex] = newMenu
    } else {
      // 移除该项
      updatedMenus.splice(existingIndex, 1)
    }
  } else {
    updatedMenus = hasAnyMeal ? [...props.menus, newMenu] : [...props.menus]
  }
  
  emit('update-menus', updatedMenus)

  // 关闭编辑弹窗
  showMealModal.value = false
  // 本地立即更新已选中日期的数据，避免等待父组件 props 回传导致模态内容不刷新
  if (selectedDay.value) {
    // 如果保存后没有任何餐食，则将选中日期设置为无餐食状态
    if (!hasAnyMeal) {
      selectedDay.value.meals = []
      selectedDay.value.hasMeal = false
      selectedDay.value.mealPreview = ''
    } else {
      selectedDay.value.meals = JSON.parse(JSON.stringify(newMenu.meals))
      selectedDay.value.hasMeal = true
      selectedDay.value.mealPreview = getMealPreview(newMenu.date, newMenu.meals)
    }
  }
  editingMeals.value = []
  
  // 刷新选中的日期显示
  const updatedDay = calendarDays.value.find(d => d.date === editDate.value)
  if (updatedDay) {
    selectedDay.value = updatedDay
  }

  // 重新打开日期详情弹窗
  showSelectedDayModal.value = true
}

// 上月/下月
function prevMonth() {
  currentDate.value = new Date(currentYear.value, currentMonth.value - 2, 1)
}

function nextMonth() {
  currentDate.value = new Date(currentYear.value, currentMonth.value, 1)
}

// 获取餐食卡片样式
function getMealClass(type) {
  if (type.includes('早餐')) return 'meal-breakfast'
  if (type.includes('午餐')) return 'meal-lunch'
  if (type.includes('晚餐')) return 'meal-dinner'
  if (type.includes('上午')) return 'meal-morning'
  if (type.includes('下午')) return 'meal-afternoon'
  if (type.includes('夜宵')) return 'meal-night'
  return ''
}

// 星标功能
const starredMeals = ref({})  // 存储每个日期星标的餐食类型

// 加载星标数据
function loadStarredMeals() {
  const stored = localStorage.getItem('starred-meals')
  if (stored) {
    starredMeals.value = JSON.parse(stored)
  }
}

// 保存星标数据
function saveStarredMeals() {
  localStorage.setItem('starred-meals', JSON.stringify(starredMeals.value))
}

// 切换星标
function toggleStar(meal, dateStr) {
  const key = `${dateStr}_${meal.type}`
  if (starredMeals.value[key]) {
    delete starredMeals.value[key]
  } else {
    // 同一个日期只能有一个星标
    Object.keys(starredMeals.value).forEach(k => {
      if (k.startsWith(dateStr)) {
        delete starredMeals.value[k]
      }
    })
    starredMeals.value[key] = {
      date: dateStr,
      mealType: meal.type,
      mealName: meal.name
    }
  }
  saveStarredMeals()
}

// 获取某天星标的餐食
function getStarredMealForDate(dateStr) {
  const key = Object.keys(starredMeals.value).find(k => k.startsWith(dateStr))
  return key ? starredMeals.value[key] : null
}

onMounted(() => {
  loadStarredMeals()
})
</script>

<style scoped>
.calendar {
  background: white;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

/* 日历头部 */
.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding: 0 16px;
}

.current-date h2 {
  margin: 0;
  font-size: 24px;
  color: #1a1a2e;
  font-weight: 600;
}

.nav-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: none;
  background: #f0f0f0;
  cursor: pointer;
  font-size: 18px;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-btn:hover {
  background: #e0e0e0;
  transform: scale(1.05);
}

/* 星期标题 */
.weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
  margin-bottom: 6px;
  padding: 0 8px;
}

.weekday {
  text-align: center;
  padding: 12px;
  font-weight: 600;
  color: #6f457d;
  font-size: 14px;
}

/* 日历网格 */
.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  padding: 4px;
}

.calendar-day {
  min-height: 60px;
  padding: 10px 8px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
  background: #ffffff;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.calendar-day:hover {
  background: #f0f0f0;
  transform: translateY(-2px);
}

.calendar-day.other-month {
  background: #fcfcfc;
  opacity: 0.5;
}

.calendar-day.today {
  background: linear-gradient(135deg, #47508c 0%, #3b7b44 100%);
  color: white;
}

.calendar-day.today .day-number {
  color: rgb(255, 255, 255);
}

.calendar-day.today.has-meal {
  background: linear-gradient(135deg, #214690 0%, #1a6530 100%);
  color: #ffffff;
  border-color: #0c1f4d;
}

.calendar-day.today.has-meal:hover {
  background: linear-gradient(135deg, #0c2354 0%, #148137 100%);
}

.calendar-day.has-meal {
  background: #e8f4f8;
  border: 2px solid #4f88c8;
}

.calendar-day.has-meal:hover {
  background: #d4eaf5;
}

.day-number {
  font-size: 1rem;
  font-weight: 500;
  color: #333;
}

.calendar-day.today .day-number {
  font-weight: bold;
}

.meal-indicator {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  width: 100%;
  justify-content: center;
}

.meal-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #4a90e2;
}

.meal-preview {
  font-size: 10px;
  color: #666;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  white-space: normal;
}

/* 响应式调整：用于分屏或窄屏布局 */
@media (max-width: 800px) {
  .current-date h2 { font-size: 18px; }
  .weekdays { gap: 0.25rem; padding: 0 0.5rem; }
  .calendar-grid { gap: 0.2rem; padding: 0.25rem; }
  .calendar-day { min-height: 48px; padding: 0.25rem; }
  .meal-indicator { gap: 0.5rem; }
  .meal-preview { -webkit-line-clamp: 1; font-size: 0.75rem; }
}

.calendar-day.today .meal-preview {
  color: rgba(128, 33, 33, 0.8);
}

.calendar-day.today.has-meal .meal-preview {
  color: rgba(255, 255, 255, 0.9);
}

.calendar-day.today .meal-dot {
  background: rgb(92, 37, 37);
}

.calendar-day.today.has-meal .meal-dot {
  background: rgba(255, 255, 255, 0.85);
}

/* 选中日期详情 */
.selected-day-detail {
  margin-top: 32px;
  padding: 24px;
  background: #fafbfc;
  border-radius: 16px;
  border: 1px solid #e1e4e8;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 12px;
}

.detail-header h3 {
  margin: 0;
  font-size: 18px;
  color: #1a1a2e;
}

.add-meal-btn {
  padding: 8px 20px;
  background: #4a90e2;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
}

.add-meal-btn:hover {
  background: #357abd;
  transform: translateY(-1px);
}

/* 餐食卡片 */
.meals-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}

.meal-card {
  padding: 12px 16px;
  border-radius: 12px;
  background: white;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: all 0.3s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.meal-card:hover {
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.meal-time {
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
}

.meal-name {
  flex: 1;
  color: #333;
  font-size: 14px;
}

.meal-breakfast .meal-time { background: #f9d750; color: #333; }
.meal-morning .meal-time { background: #8ccaca; color: white; }
.meal-lunch .meal-time { background: #ff8c42; color: #333; }
.meal-afternoon .meal-time { background: #d898e3; color: white; }
.meal-dinner .meal-time { background: #60a5fa; color: #333; }
.meal-night .meal-time { background: #68b674; color: white;}

.empty-meals {
  text-align: center;
  padding: 40px;
  color: #999;
}

/* 弹窗样式 */
.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}

.modal-container {
  background: white;
  border-radius: 20px;
  padding: 28px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  overflow-y: auto;
}

.modal-container h2 {
  margin: 0 0 20px 0;
  color: #1a1a2e;
}

.meals-edit-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-bottom: 24px;
}

.meal-edit-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.meal-type-label {
  min-width: 90px;
  font-weight: 500;
  color: #555;
}

.meal-edit-input {
  flex: 1;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s;
}

.meal-edit-input:focus {
  outline: none;
  border-color: #247b26;
}

.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 2rem;
}

.save-btn, .cancel-btn {
  padding: 10px 24px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
}

.save-btn {
  background: #4a90e2;
  color: white;
}

.save-btn:hover {
  background: #357abd;
}

.cancel-btn {
  background: #d3e9f8;
  color: #4b4b4b;
}

.cancel-btn:hover {
  background: #a5b5d6;
}

/* 悬停提示样式 */
.calendar-day {
  position: relative;
}

.meal-tooltip {
 position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  background: #1a1a2e;
  color: white;
  padding: 12px;
  border-radius: 12px;
  font-size: 12px;
  min-width: 200px;
  max-width: 280px;
  z-index: 100;
  opacity: 0;
  visibility: hidden;
  transition: all 0.3s;
  margin-bottom: 8px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.2);
  pointer-events: none;
}

.meal-tooltip::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border-width: 6px;
  border-style: solid;
  border-color: #1a1a2e transparent transparent transparent;
}

.calendar-day:hover .meal-tooltip {
  opacity: 1;
  visibility: visible;
}

.tooltip-title {
  font-weight: bold;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(255,255,255,0.2);
  text-align: center;
}

.tooltip-meal {
  display: flex;
  gap: 8px;
  margin: 6px 0;
  font-size: 11px;
}

.tooltip-type {
  min-width: 70px;
  color: #ffd93d;
}

.tooltip-name {
  flex: 1;
  color: #eee;
}

/* 弹窗头部关闭按钮 */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.close-icon {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  color: #999;
  transition: color 0.3s;
}

.close-icon:hover {
  color: #333;
}
</style>