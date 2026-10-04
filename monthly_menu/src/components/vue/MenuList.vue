<template>
  <div class="list-container">
    <h1 class="main-title">餐食列表</h1>

    <div class="controls">
      <div class="search-bar">
        <select v-model="searchType">
          <option value="date">按日期搜索</option>
          <option value="category">按分类搜索</option>
          <option value="name">按名称搜索</option>
        </select>
        <input
          v-model="searchText"
          :placeholder="searchPlaceholder"
          :disabled="searchType === 'category'"
          @keyup.enter="searchMenu"
        />
        <button @click="searchMenu" :disabled="searchType === 'category'">搜索</button>
        <button @click="resetSearch" v-if="searchText">重置</button>
      </div>

      <div v-if="searchType === 'category'" class="category-quick-buttons">
        <button
          v-for="cat in categories"
          :key="cat.value"
          @click="quickSearchByCategory(cat.label)"
          class="quick-cat-btn"
          :class="{ active: searchText === cat.label }"
        >
          {{ cat.icon }} {{ cat.label }}
        </button>
      </div>

      <div class="add-bar">
        <button @click="openAddModal">+ 添加新六餐</button>
      </div>
    </div>

    <div class="menu-list-container">
      <div v-if="filteredMenus.length === 0" class="empty-state">
        📭 暂无数据，点击“添加新六餐”开始记录吧~
      </div>

      <div v-else-if="isCategorySearch" class="category-search-results">
        <div class="search-result-header">
          <span>🔍 搜索结果（共 {{ filteredMenus.length }} 条）</span>
        </div>
        <div
          v-for="item in filteredMenus"
          :key="item.id + item.mealType"
          class="category-result-card"
          @click="openDetail(item)">
          <div class="result-date">📅 {{ item.date }}</div>
          <div class="result-meal">
            <span class="result-meal-time">{{ item.mealType }}</span>
            <span class="result-meal-name">{{ item.mealName }}</span>
          </div>
        </div>
      </div>

      <div v-else class="menu-grid">
        <div
          v-for="menu in filteredMenus"
          :key="menu.id"
          class="menu-card"
          @click="openDetail(menu)">
          <div class="card-header">
            <span class="date">📅 {{ menu.date }}</span>
          </div>
          <div class="card-content">
            <div class="meal-preview">
              <div class="meal-item">
                <span class="meal-label">🌅 早餐</span>
                <span class="meal-value">{{ menu.meals[0].name || '未记录' }}</span>
              </div>
              <div class="meal-item">
                <span class="meal-label">🍱 午餐</span>
                <span class="meal-value">{{ menu.meals[2].name || '未记录' }}</span>
              </div>
              <div class="meal-item">
                <span class="meal-label">🌙 晚餐</span>
                <span class="meal-value">{{ menu.meals[4].name || '未记录' }}</span>
              </div>
            </div>
          </div>
          <div class="card-footer">
            <span class="view-hint">点击查看全部六餐 →</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  menus: {
    type: Array,
    required: true,
    default: () => []
  },
  categories: {
    type: Array,
    required: true,
    default: () => []
  }
})

const emit = defineEmits(['openDetail', 'openAdd'])

const searchType = ref('date')
const searchText = ref('')

const searchPlaceholder = computed(() => {
  if (searchType.value === 'date') return '输入日期如2026.05.05'
  if (searchType.value === 'name') return '输入餐食名称'
  if (searchType.value === 'category') return '请点击下方按钮选择餐食分类'
  return ''
})

const sortedMenus = computed(() => {
  return [...props.menus].sort((a, b) => {
    const dateA = a.date.replace(/\./g, '-')
    const dateB = b.date.replace(/\./g, '-')
    return new Date(dateB) - new Date(dateA)
  })
})

const filteredMenus = computed(() => {
  let result = sortedMenus.value
  if (!searchText.value) return result

  if (searchType.value === 'date') {
    return result.filter(m => m.date.includes(searchText.value))
  }

  if (searchType.value === 'name') {
    return result.filter(m => m.meals.some(meal => meal.name && meal.name.includes(searchText.value)))
  }

  if (searchType.value === 'category') {
    const categoryMap = {
      '主餐': 'main',
      '零食': 'snack',
      '水果': 'fruit',
      '饮品': 'drink',
      '未分类': 'uncategorized'
    }
    const categoryValue = categoryMap[searchText.value] || searchText.value
    const emojiMap = {
      '早餐': '🌅 早餐',
      '上午加餐': '☀️ 上午加餐',
      '午餐': '🍱 午餐',
      '下午加餐': '🍵 下午加餐',
      '晚餐': '🌙 晚餐',
      '夜宵': '🌃 夜宵'
    }

    const matchedMeals = []
    result.forEach(menu => {
      const matched = menu.meals.filter(meal => meal.category === categoryValue && meal.name)
      matched.forEach(meal => {
        let displayType = meal.type
        if (displayType && !displayType.includes('🌅') && !displayType.includes('🍱')) {
          displayType = emojiMap[displayType] || displayType
        }
        matchedMeals.push({
          id: menu.id,
          date: menu.date,
          mealType: displayType,
          mealName: meal.name,
          category: meal.category
        })
      })
    })
    return matchedMeals
  }

  return result
})

const isCategorySearch = computed(() => {
  if (filteredMenus.value.length === 0) return false
  return filteredMenus.value[0].hasOwnProperty('mealType')
})

function searchMenu() {
  // 由计算属性处理搜索结果
}

function resetSearch() {
  searchText.value = ''
}

function quickSearchByCategory(categoryLabel) {
  searchType.value = 'category'
  searchText.value = categoryLabel
}

function openAddModal() {
  emit('openAdd')
}

function openDetail(item) {
  emit('openDetail', item)
}

watch(searchType, () => {
  if (searchType.value !== 'category') {
    searchText.value = ''
  }
})
</script>

<style scoped>
.list-container {
  max-width: 1200px;
  margin: 2rem auto;
  padding: 2rem;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.05);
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

.menu-list-container {
  padding: 1rem 0;
}

.empty-state {
  text-align: center;
  padding: 4rem;
  color: #999;
  font-size: 1.1rem;
}

.menu-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 1.5rem;
}

.menu-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid #f0f0f0;
}

.menu-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(99, 102, 241, 0.15);
  border-color: #586da5;
}

.card-header {
  background: linear-gradient(135deg, #6e7abb 0%, #50884e 100%);
  color: white;
  padding: 1rem;
}

.date {
  font-size: 1.1rem;
  font-weight: bold;
}

.card-content {
  padding: 1rem;
}

.meal-preview {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.meal-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
  border-bottom: 1px dashed #f0f0f0;
}

.meal-label {
  font-weight: bold;
  color: #666;
  font-size: 0.9rem;
}

.meal-value {
  color: #333;
  font-size: 0.9rem;
}

.card-footer {
  padding: 0.75rem 1rem;
  background: #fafafa;
  text-align: right;
  border-top: 1px solid #f0f0f0;
}

.view-hint {
  font-size: 0.85rem;
  color: #6c85d5;
}

.category-search-results {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.search-result-header {
  padding: 12px;
  background: #f0f9ff;
  border-radius: 8px;
  color: #6f71bd;
  font-weight: 500;
}

.category-result-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid #e5e7eb;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.category-result-card:hover {
  background: #f8fafc;
  border-color: #367d46;
  transform: translateX(4px);
}

.result-date {
  font-weight: bold;
  color: #548b3e;
  min-width: 100px;
}

.result-meal {
  flex: 1;
  display: flex;
  gap: 12px;
  align-items: center;
}

.result-meal-time {
  padding: 4px 12px;
  background: #e8f4f8;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 500;
}

.result-meal-name {
  color: #333;
  font-size: 14px;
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

.search-bar button:disabled {
  background: #ccc;
  cursor: not-allowed;
  opacity: 0.6;
}

.search-bar button:disabled:hover {
  background: #ccc;
  transform: none;
}

@media (max-width: 640px) {
  .category-result-card {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>

<style scoped>
.menu-list-container {
  padding: 1rem 0;
}
.empty-state {
  text-align: center;
  padding: 4rem;
  color: #999;
  font-size: 1.1rem;
}
.menu-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 1.5rem;
}
.menu-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid #f0f0f0;
}
.menu-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(99, 102, 241, 0.15);
  border-color: #586da5;
}
.card-header {
  background: linear-gradient(135deg, #6e7abb 0%, #50884e 100%);
  color: white;
  padding: 1rem;
}
.date {
  font-size: 1.1rem;
  font-weight: bold;
}
.card-content {
  padding: 1rem;
}
.meal-preview {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.meal-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
  border-bottom: 1px dashed #f0f0f0;
}
.meal-label {
  font-weight: bold;
  color: #666;
  font-size: 0.9rem;
}
.meal-value {
  color: #333;
  font-size: 0.9rem;
}
.card-footer {
  padding: 0.75rem 1rem;
  background: #fafafa;
  text-align: right;
  border-top: 1px solid #f0f0f0;
}
.view-hint {
  font-size: 0.85rem;
  color: #6c85d5;
}

/* 分类搜索结果样式 */
.category-search-results {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.search-result-header {
  padding: 12px;
  background: #f0f9ff;
  border-radius: 8px;
  color: #6f71bd;
  font-weight: 500;
}

.category-result-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid #e5e7eb;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.category-result-card:hover {
  background: #f8fafc;
  border-color: #367d46;
  transform: translateX(4px);
}

.result-date {
  font-weight: bold;
  color: #548b3e;
  min-width: 100px;
}

.result-meal {
  flex: 1;
  display: flex;
  gap: 12px;
  align-items: center;
}

.result-meal-time {
  padding: 4px 12px;
  background: #e8f4f8;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 500;
}

.result-meal-name {
  color: #333;
  font-size: 14px;
}

.result-hint {
  font-size: 12px;
  color: #999;
}

@media (max-width: 640px) {
  .category-result-card {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .result-hint {
    align-self: flex-end;
  }
}
</style>
