<template>
  <Nav :current-view="currentView" @switch-view="handleSwitchView" />
  
  <!-- 首页视图 -->
    <!-- 首页视图 -->
  <div v-if="currentView === 'home'">
    <Header @switch-view="handleSwitchView" />
    <div class="home-content">
      <div class="welcome-card">
        <h2>本项目专注于六餐食物管理</h2>
        <p>记录你的每月餐食，健康生活从饮食开始~</p>
        <div class="home-buttons">
          <button @click="currentView = 'list'" class="home-btn">📋 查看餐食列表</button>
          <button @click="currentView = 'calendar'" class="home-btn">📅 查看餐食日历</button>
        </div>
      </div>
    </div>
  </div>

  <!-- 餐食列表视图 -->
  <MenuList
    v-else-if="currentView === 'list'"
    :menus="menus"
    :categories="categories"
    @openDetail="openDetailModal"
    @openAdd="openAddModal"
  />

  <!-- 餐食日历视图 -->
  <div v-else-if="currentView === 'calendar'" class="calendar-container">
    <!-- <h1 class="main-title">餐食日历</h1> -->
    <MenuCalendar 
      :menus="menus"
      @update-menus="handleUpdateMenus"
    />
  </div>

  <!-- 餐食记录视图 -->
  <div v-else-if="currentView === 'records'" class="list-container">
    <h1 class="main-title">餐食记录</h1>
    <MenuRecord :records="recordItems" />
  </div>

  <Footer />

  <!-- 详情弹窗 -->
  <div v-if="showModal" class="modal-mask" @click.self="closeModal">
    <div class="modal-container">
      <div class="modal-header">
        <h2>📖 六餐详情</h2>
        <!-- 添加分类按钮 -->
        <div class="category-buttons">
          <button 
            v-for="cat in categories" 
            :key="cat.value"
            @click="filterByCategory(cat.value)"
            class="category-filter-btn"
            :class="{ active: selectedCategory === cat.value }"
          >
            {{ cat.icon }} {{ cat.label }}
          </button>
        </div>
      </div>
      <div class="modal-date">📅 {{ modalData.date }}</div>
      
      <!-- 餐食列表（带分类下拉） -->
    <div v-for="(meal, idx) in filteredMealsByCategory" :key="idx" class="meal-row">
      <span class="meal-type">{{ meal.type }}：</span>
      <span class="meal-name" :class="{ 'empty-meal': !meal.name }">{{ meal.name || '未填写' }}</span>
      <select 
        v-model="meal.category" 
        class="category-select"
        :disabled="!meal.name"
        @change="saveMealCategory"
      >
        <option value="">未分类</option>
        <option v-for="cat in categories" :key="cat.value" :value="cat.value">
          {{ cat.icon }} {{ cat.label }}
        </option>
      </select>
    </div>
      
      <!-- 分类统计 -->
      <div class="category-stats">
        <span>分类统计：</span>
        <span v-for="cat in categories" :key="cat.value" class="stat-badge">
          {{ cat.icon }} {{ getCategoryCount(cat.value) }}
        </span>
      </div>
      
      <div class="modal-actions">
        <button @click="openEditModal" class="edit-btn">✏️ 修改</button>
        <button @click="deleteMenu(modalData.id)" class="delete-btn">🗑️ 删除</button>
        <button @click="closeModal" class="close-btn">保存</button>
      </div>
    </div>
  </div>

  <!-- 添加/编辑弹窗 -->
  <div v-if="showEditModal" class="modal-mask" @click.self="closeEditModal">
    <div class="modal-container">
      <h2>{{ editMode ? '✏️ 编辑六餐' : '➕ 添加六餐' }}</h2>
      <div class="form-group">
        <label>日期：</label>
        <input v-model="editData.date" placeholder="例如：2026.05.13" />
      </div>
      <div v-for="(meal, idx) in editData.meals" :key="idx" class="meal-row">
        <label class="meal-type">{{ meal.type }}：</label>
        <input 
          v-model="meal.name" 
          :placeholder="`输入${meal.type}内容`" 
          class="meal-input"
        />
      </div>
      <div class="modal-actions">
        <button @click="saveEdit" class="save-btn">💾 保存</button>
        <button @click="closeEditModal" class="cancel-btn">取消</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import Nav from './components/vue/Nav.vue'
import Header from './components/vue/Header.vue'
import MenuList from './components/vue/MenuList.vue'
import MenuCalendar from './components/vue/MenuCalendar.vue'
import MenuRecord from './components/vue/MenuRecord.vue'
import Footer from './components/vue/Footer.vue'

// 当前视图: 'home', 'list', 'calendar', 'records'
const currentView = ref('home')

// 处理导航切换
function handleSwitchView(view) {
  if (view === 'home') {
    currentView.value = 'home'
  } else if (view === 'list') {
    currentView.value = 'list'
  } else if (view === 'calendar') {
    currentView.value = 'calendar'
  } else if (view === 'records') {
    currentView.value = 'records'
  }
  // 滚动到顶部
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 六餐类型定义
function getDefaultMeals() {
  return [
    { type: '🌅 早餐', name: '' },
    { type: '☀️ 上午加餐', name: '' },
    { type: '🍱 午餐', name: '' },
    { type: '🍵 下午加餐', name: '' },
    { type: '🌙 晚餐', name: '' },
    { type: '🌃 夜宵', name: '' },
  ]
}

const STORAGE_KEY = 'monthly-menu-list'

// 列表数据
const menus = ref([])

const recordItems = computed(() => {
  const items = []
  menus.value.forEach(menu => {
    menu.meals.forEach(meal => {
      if (meal.name) {
        items.push({
          date: menu.date.replace(/\./g, '-'),
          category: meal.category || '未分类',
          name: meal.name
        })
      }
    })
  })
  return items
})

// 弹窗相关
const showModal = ref(false)
const showEditModal = ref(false)
const modalData = reactive({ id: '', date: '', meals: [] })
const editData = reactive({ id: '', date: '', meals: getDefaultMeals() })
const editMode = ref(false)

// 读取本地存储
function loadMenus() {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored) {
    menus.value = JSON.parse(stored)
  } else {
    // 添加示例数据
    menus.value = [
      {
        id: '1',
        date: '2026.05.18',
        meals: [
          { type: '🌅 早餐', name: '小米粥、油条' },
          { type: '☀️ 上午加餐', name: '苹果' },
          { type: '🍱 午餐', name: '鸡胸肉沙拉' },
          { type: '🍵 下午加餐', name: '酸奶' },
          { type: '🌙 晚餐', name: '三文鱼配西兰花' },
          { type: '🌃 夜宵', name: '温牛奶' },
        ]
      },
      {
        id: '2',
        date: '2026.05.19',
        meals: [
          { type: '🌅 早餐', name: '全麦面包、鸡蛋' },
          { type: '☀️ 上午加餐', name: '香蕉' },
          { type: '🍱 午餐', name: '牛肉饭' },
          { type: '🍵 下午加餐', name: '坚果' },
          { type: '🌙 晚餐', name: '清蒸鱼' },
          { type: '🌃 夜宵', name: '' },
        ]
      }
    ]
  }
}

// 保存到本地
function saveMenus() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(menus.value))
}

// 弹窗操作
function openDetailModal(item) {
    // 确保每个餐食都有 category 字段
  let fullItem = item
  
  // 如果是分类搜索结果，需要获取完整的当天数据
  if (item.mealType) {
    const fullMenu = menus.value.find(m => m.id === item.id)
    if (fullMenu) {
      fullItem = fullMenu
    }
  }

  const mealsWithCategory = (item.meals || []).map(meal => ({
    ...meal,
    category: meal.category || ''
  }))
  Object.assign(modalData, JSON.parse(JSON.stringify({
    ...item,
    meals: mealsWithCategory
  })))
  selectedCategory.value = 'all'
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

function openAddModal() {
  editMode.value = false
  editData.id = ''
  editData.date = ''
  editData.meals = getDefaultMeals()
  showEditModal.value = true
}

function openEditModal() {
  editMode.value = true
  editData.id = modalData.id
  editData.date = modalData.date
  editData.meals = JSON.parse(JSON.stringify(modalData.meals))
  showEditModal.value = true
  showModal.value = false
}

function closeEditModal() {
  showEditModal.value = false
}

function saveEdit() {
  if (!editData.date) {
    alert('请输入日期，格式：2026.05.13')
    return
  }
  
  const dateRegex = /^\d{4}\.\d{2}\.\d{2}$/
  if (!dateRegex.test(editData.date)) {
    alert('日期格式错误，请使用 YYYY.MM.DD 格式')
    return
  }
  
  if (editMode.value) {
    const idx = menus.value.findIndex(m => m.id === editData.id)
    if (idx !== -1) {
      menus.value[idx] = { 
        id: editData.id, 
        date: editData.date, 
        meals: JSON.parse(JSON.stringify(editData.meals))
      }
    }
  } else {
    menus.value.push({
      id: Date.now().toString(),
      date: editData.date,
      meals: JSON.parse(JSON.stringify(editData.meals))
    })
  }
  saveMenus()
  showEditModal.value = false
}

function deleteMenu(id) {
  if (confirm('确定要删除这条记录吗？')) {
    menus.value = menus.value.filter(m => m.id !== id)
    saveMenus()
    showModal.value = false
  }
}

// 分类定义
const categories = ref([
  { value: 'main', label: '主餐', icon: '🍽️' },
  { value: 'snack', label: '零食', icon: '🍿' },
  { value: 'fruit', label: '水果', icon: '🍎' },
  { value: 'drink', label: '饮品', icon: '🥤' },
  { value: 'uncategorized', label: '未分类', icon: '❓' }
])

// 选中的分类筛选
const selectedCategory = ref('all')

// 按分类筛选后的餐食
const filteredMealsByCategory = computed(() => {
  if (!modalData.meals) return []
  if (selectedCategory.value === 'all') {
    return modalData.meals
  }
  return modalData.meals.filter(meal => meal.category === selectedCategory.value)
})

// 按分类筛选
function filterByCategory(categoryValue) {
  if (selectedCategory.value === categoryValue) {
    selectedCategory.value = 'all'
  } else {
    selectedCategory.value = categoryValue
  }
}

// 保存餐食分类
function saveMealCategory() {
  // 找到当前查看的菜单并更新
  const index = menus.value.findIndex(m => m.id === modalData.id)
  if (index !== -1) {
    menus.value[index].meals = modalData.meals
    saveMenus()
  }
}

// 获取某分类的数量统计
function getCategoryCount(categoryValue) {
  if (!modalData.meals) return 0
  return modalData.meals.filter(meal => meal.category === categoryValue).length
}

// 处理日历更新
function handleUpdateMenus(updatedMenus) {
  menus.value = updatedMenus
  saveMenus()
}

onMounted(() => {
  loadMenus()
  window.scrollTo({ top: 0, behavior: 'instant' })
})

watch(menus, () => {
  saveMenus()
}, { deep: true })
</script>

<style scoped>
/* 首页样式 */
.home-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 4rem 2rem;
  min-height: 60vh;
}

.welcome-card {
  background: linear-gradient(180deg, rgba(255,255,255,0.9), rgba(255,255,255,0.75));
  border-radius: 20px;
  padding: 3.25rem 2.5rem;
  text-align: center;
  color: #06313a;
  box-shadow: 0 14px 40px rgba(6,49,58,0.08);
  backdrop-filter: blur(6px);
  border: 1px solid rgba(6,49,58,0.06);
}

.welcome-card h2 {
  font-size: 2.25rem;
  margin-bottom: 0.6rem;
  letter-spacing: -0.5px;
}

.welcome-card p {
  font-size: 1.05rem;
  margin-bottom: 1.25rem;
  color: rgba(6,49,58,0.85);
}

.home-buttons {
  display: flex;
  gap: 0.9rem;
  justify-content: center;
}

.home-btn {
  padding: 0.85rem 1.6rem;
  font-size: 1rem;
  background: linear-gradient(90deg, #66b1f2 0%, #b8e083 100%);
  color: #06313a;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: transform 0.18s ease;
  font-weight: 700;
}

.home-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 30px rgba(40,128,160,0.12);
}

/* 列表视图样式 */
.list-container {
  max-width: 1200px;
  margin: 2rem auto;
  padding: 2rem;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 2px 16px rgba(0,0,0,0.05);
}

/* 日历视图样式 */
.calendar-container {
  max-width: 1200px;
  margin: 0.5rem auto;
  padding: 0.5rem;
}

.main-title {
  text-align: center;
  font-size: 2rem;
  margin-bottom: 2rem;
  color: #333;
}

.controls {
  margin-bottom: 2rem;
}

.search-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.search-bar select,
.search-bar input {
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 0.95rem;
}

.search-bar input {
  flex: 1;
  min-width: 200px;
}

.search-bar button {
  padding: 10px 20px;
  background: #42b983;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.3s;
}

.search-bar button:hover {
  background: #359268;
}

.add-bar {
  text-align: right;
  margin-bottom: 1rem;
}

.add-bar button {
  background: #6688ec;
  color: white;
  border: none;
  border-radius: 6px;
  padding: 10px 24px;
  cursor: pointer;
  font-size: 1rem;
  transition: background 0.3s;
}

.add-bar button:hover {
  background: #4a7ed1;
}

/* 弹窗样式 */
.modal-mask {
  position: fixed;
  z-index: 9999;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(3px);
}

.modal-container {
  background: white;
  border-radius: 16px;
  padding: 2rem;
  min-width: 450px;
  max-width: 90%;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0,0,0,0.3);
}

.modal-container h2 {
  margin-top: 0;
  margin-bottom: 1.5rem;
  color: #333;
}

.modal-date {
  font-size: 1.2rem;
  font-weight: bold;
  color: #6366f1;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid #eee;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: bold;
  color: #555;
}

.meal-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 0.75rem 0;
}

.meal-type {
  min-width: 100px;
  font-weight: bold;
  color: #666;
}

.meal-name {
  color: #333;
}

.meal-input {
  flex: 1;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.modal-actions {
  display: flex;
  gap: 1rem;
  margin-top: 2rem;
  justify-content: flex-end;
}

.modal-actions button {
  padding: 8px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.95rem;
  transition: all 0.3s;
}

.edit-btn, .save-btn {
  background: #42b983;
  color: white;
}

.edit-btn:hover, .save-btn:hover {
  background: #359268;
}

.delete-btn {
  background: #ef4444;
  color: white;
}

.delete-btn:hover {
  background: #dc2626;
}

.close-btn, .cancel-btn {
  background: #3258a3;
  color: white;
}

.close-btn:hover, .cancel-btn:hover {
  background: #2a3f5d;
}

/* 响应式 */
@media (max-width: 768px) {
  .welcome-card {
    padding: 2rem;
  }
  
  .welcome-card h2 {
    font-size: 1.8rem;
  }
  
  .home-buttons {
    flex-direction: column;
  }
  
  .list-container, .calendar-container {
    padding: 1rem;
    margin: 1rem;
  }
}

/* 模态框头部 */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 1rem;
}

/* 分类按钮组 */
.category-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.category-filter-btn {
  padding: 4px 12px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 20px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.3s;
}

.category-filter-btn:hover {
  background: #f0f0f0;
}

.category-filter-btn.active {
  background: #6366f1;
  color: white;
  border-color: #6366f1;
}

/* 分类下拉框 */
.category-select {
  padding: 4px 8px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 12px;
  background: white;
  cursor: pointer;
  margin-left: auto;
}

/* 分类统计 */
.category-stats {
  margin: 16px 0;
  padding: 10px;
  background: #f8f9fa;
  border-radius: 8px;
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  font-size: 13px;
}

.stat-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: white;
  padding: 2px 10px;
  border-radius: 20px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
}

/* 调整餐食行样式 */
.meal-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 0.75rem 0;
  flex-wrap: wrap;
}

/* 未填写的餐食样式 */
.empty-meal {
  color: #ccc;
  font-style: italic;
}

/* 禁用状态的下拉框 */
.category-select:disabled {
  background: #f5f5f5;
  color: #ccc;
  cursor: not-allowed;
  border-color: #eee;
}

.category-quick-buttons {
  display: flex;
  gap: 10px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.quick-cat-btn {
  padding: 6px 16px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 20px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.3s;
}

.quick-cat-btn:hover {
  background: #f0f0f0;
}

.quick-cat-btn.active {
  background: #6366f1;
  color: white;
  border-color: #6366f1;
}

.category-quick-buttons {
  display: flex;
  gap: 10px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.quick-cat-btn {
  padding: 6px 16px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 20px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.3s;
}

.quick-cat-btn:hover {
  background: #f0f0f0;
}

.quick-cat-btn.active {
  background: #6366f1;
  color: white;
  border-color: #6366f1;
}

/* 禁用搜索按钮样式 */
.search-bar button:disabled {
  background: #ccc;
  cursor: not-allowed;
  opacity: 0.6;
}

.search-bar button:disabled:hover {
  background: #ccc;
  transform: none;
}

/* 星标样式 */
.star-btn {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  padding: 4px 8px;
  transition: transform 0.2s;
}

.star-btn:hover {
  transform: scale(1.1);
}

.star-btn.active {
  color: #f5a623;
}

/* 日历上的星标显示 */
.starred-meal {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  width: 100%;
  justify-content: center;
}

.star-icon {
  font-size: 10px;
  color: #f5a623;
}

/* 有星标的日期样式 */
.calendar-day.has-star {
  background: #fff8e7;
  border: 2px solid #f5a623;
}

.calendar-day.has-star:hover {
  background: #fff0d4;
}
</style>