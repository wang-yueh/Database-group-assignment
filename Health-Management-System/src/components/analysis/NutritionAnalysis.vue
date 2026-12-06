<template>
  <div class="nutrition-analysis">
    <h1>📈 营养分析</h1>

    <!-- 日期范围选择 -->
    <div class="range-selector">
      <button 
        v-for="range in ranges" 
        :key="range.value"
        @click="selectedRange = range.value"
        :class="{ active: selectedRange === range.value }"
      >
        {{ range.label }}
      </button>
    </div>

    <!-- 每日热量汇总 -->
    <div class="summary-card">
      <h2>热量平衡</h2>
      <div class="calorie-balance">
        <div class="balance-item intake">
          <div class="balance-label">摄入</div>
          <div class="balance-value">{{ Number(totalIntake) || 0 }}</div>
          <div class="balance-unit">千卡</div>
        </div>
        <div class="balance-symbol">−</div>
        <div class="balance-item burned">
          <div class="balance-label">消耗(基础代谢+运动)</div>
          <div class="balance-value">{{ Number(totalBurned) || 0 }}</div>
          <div class="balance-unit">千卡</div>
        </div>
        <div class="balance-symbol">=</div>
        <div class="balance-item net" :class="{ surplus: netCalories > 0, deficit: netCalories < 0 }">
          <div class="balance-label">净热量</div>
          <div class="balance-value">{{ netCalories > 0 ? '+' : '' }}{{ Number(netCalories) || 0 }}</div>
          <div class="balance-unit">千卡</div>
        </div>
      </div>
    </div>

    <!-- 膳食结构 -->
    <div class="chart-card">
      <h2>膳食结构分布</h2>
      <div class="structure-list">
        <div v-for="cat in dietStructure" :key="cat.value" class="structure-item">
          <div class="structure-header">
            <span class="cat-icon">{{ cat.icon }}</span>
            <span class="cat-label">{{ cat.label }}</span>
            <span class="cat-percentage">{{ cat.percentage }}%</span>
          </div>
          <div class="progress-bar">
            <div 
              class="progress-fill" 
              :style="{ width: cat.percentage + '%', background: cat.color }"
            ></div>
          </div>
          <div class="cat-detail">{{ cat.count }} 项 · {{ cat.calories }} 千卡</div>
        </div>
      </div>
    </div>

    <!-- 简易折线图：热量趋势 -->
    <div v-if="selectedRange !== 1" class="chart-card">
      <h2>热量摄入趋势</h2>
      <div class="simple-line-chart">
        <svg viewBox="0 0 400 150" preserveAspectRatio="none" class="line-svg">
          <polyline 
            :points="linePoints" 
            fill="none" 
            stroke="#164a1e" 
            stroke-width="2"
          />
          <circle 
            v-for="(p, idx) in dataPoints" 
            :key="idx"
            :cx="p.x" 
            :cy="p.y" 
            r="3" 
            fill="#164a1e"
          />
        </svg>
        <div class="chart-labels">
          <span v-for="d in dateLabels" :key="d">{{ d }}</span>
        </div>
      </div>
    </div>

    <!-- 个性化建议 -->
    <div v-if="selectedRange === 1" class="suggestions-card">
      <h2>💡 个性化建议</h2>
      <div v-if="suggestions.length === 0" class="empty">暂无建议</div>
      <div 
        v-for="(s, idx) in suggestions" 
        :key="idx"
        class="suggestion-item"
        :class="s.type"
      >
        <span class="s-icon">{{ s.icon }}</span>
        <span class="s-text">{{ s.text }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { 
  analyzeDietStructure, 
  calculateDailyIntake, 
  generateSuggestions,
  calculateBMR,
  calculateTDEE
} from '../../utils/nutrition'

const props = defineProps({
  dietLogs: { type: Array, default: () => [] },
  exercises: { type: Array, default: () => [] },
  profile: { type: Object, default: () => ({}) },
  goals: { type: Object, default: () => ({}) }
})

const ranges = [
  { value: 1, label: '今日' },
  { value: 7, label: '近7天' },
  { value: 30, label: '近30天' }
]
const selectedRange = ref(1)

// 获取日期范围内的数据
const dateRange = computed(() => {
  const dates = []
  for (let i = 0; i < selectedRange.value; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    dates.unshift(d.toISOString().split('T')[0])
  }
  return dates
})

const rangeMeals = computed(() => {
  return props.dietLogs.filter(m => dateRange.value.includes(m.date))
})

const rangeExercises = computed(() => {
  return props.exercises.filter(e => dateRange.value.includes(e.date))
})

const totalIntake = computed(() => Math.round(rangeMeals.value.reduce((s, m) => s + (Number(m.calories) || 0), 0)))

// 总消耗 = (基础TDEE × 统计天数) + 统计范围内的额外运动消耗
const totalBurned = computed(() => {
  const baseBurned = dailyTDEE.value * selectedRange.value
  const exerciseBurned = rangeExercises.value.reduce((s, e) => s + (Number(e.calories) || 0), 0)
  
  return Math.round(baseBurned + exerciseBurned)
})

const netCalories = computed(() => totalIntake.value - totalBurned.value)

const dailyTDEE = computed(() => {
  const p = props.profile
  if (!p || !p.weight || !p.height || !p.birthDate) return 1800

  const age = new Date().getFullYear() - new Date(p.birthDate).getFullYear()
  const bmr = calculateBMR(p.gender, p.weight, p.height, age)
  return calculateTDEE(bmr, p.activityLevel || 'light')
})

// 膳食结构
const dietStructure = computed(() => {
  const structure = analyzeDietStructure(rangeMeals.value)
  const total = structure.reduce((s, c) => s + (Number(c.count) || 0), 0)
  return structure.map(c => ({
    ...c,
    percentage: total > 0 ? Math.round(c.count / total * 100) : 0
  }))
})

// 折线图数据
const dataPoints = computed(() => {
  const points = []
  const maxCal = Math.max(...dateRange.value.map(d => {
    const dayMeals = props.dietLogs.filter(m => m.date === d)
    return calculateDailyIntake(dayMeals)
  }), 1000)
  
  dateRange.value.forEach((date, idx) => {
    const dayMeals = props.dietLogs.filter(m => m.date === date)
    const cal = Math.round(dayMeals.reduce((s, m) => s + (Number(m.calories) || 0), 0))
    const x = (idx / Math.max(dateRange.value.length - 1, 1)) * 380 + 10
    const y = 140 - (cal / maxCal) * 130
    points.push({ x, y, cal, date })
  })
  return points
})

const linePoints = computed(() => {
  return dataPoints.value.map(p => `${p.x},${p.y}`).join(' ')
})

const dateLabels = computed(() => {
  return dateRange.value.map(d => d.slice(5))
})

// 生成建议
const suggestions = computed(() => {
  const today = new Date().toISOString().split('T')[0]
  const todayMeals = props.dietLogs.filter(m => m.date === today)
  const todayExercises = props.exercises.filter(e => e.date === today)
  
  const age = props.profile.birthDate 
    ? new Date().getFullYear() - new Date(props.profile.birthDate).getFullYear()
    : 30
  
  const bmr = calculateBMR(props.profile.gender, props.profile.weight, props.profile.height, age)
  const tdee = calculateTDEE(bmr, props.profile.activityLevel)
  
  return generateSuggestions(
    props.profile,
    props.goals,
    {
      meals: todayMeals,
      intake: calculateDailyIntake(todayMeals),
      target: tdee,
      exerciseCalories: todayExercises.reduce((s, e) => s + (e.calories || 0), 0)
    }
  )
})
</script>

<style scoped>
.nutrition-analysis {
  max-width: 1000px;
  margin: 2rem auto;
  padding: 2rem;
}

h1 {
  color: #1a2e1d;
  margin-bottom: 2rem;
}

.range-selector {
  display: flex;
  gap: 10px;
  margin-bottom: 2rem;
}

.range-selector button {
  padding: 8px 20px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.3s;
}

.range-selector button.active {
  background: #164a1e;
  color: white;
  border-color: #164a1e;
}

.summary-card,
.chart-card,
.suggestions-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

h2 {
  margin-top: 0;
  margin-bottom: 16px;
  color: #333;
  font-size: 18px;
}

.calorie-balance {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
  padding: 20px;
  background: #fafbfc;
  border-radius: 12px;
}

.balance-item {
  flex: 1;
  text-align: center;
  padding: 16px;
  border-radius: 12px;
  min-width: 120px;
}

.balance-item.intake {
  background: #e8f4f8;
}

.balance-item.burned {
  background: #fff4e6;
}

.balance-item.net.deficit {
  background: #e7f8e7;
}

.balance-item.net.surplus {
  background: #ffe8e8;
}

.balance-label {
  font-size: 13px;
  color: #666;
  margin-bottom: 4px;
}

.balance-value {
  font-size: 24px;
  font-weight: bold;
  color: #333;
}

.balance-unit {
  font-size: 12px;
  color: #999;
}

.balance-symbol {
  font-size: 24px;
  color: #999;
  font-weight: bold;
}

.structure-item {
  margin-bottom: 16px;
}

.structure-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.cat-icon {
  font-size: 18px;
}

.cat-label {
  flex: 1;
  color: #333;
}

.cat-percentage {
  font-weight: bold;
  color: #164a1e;
}

.progress-bar {
  height: 10px;
  background: #f0f0f0;
  border-radius: 10px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  transition: width 0.5s;
}

.cat-detail {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.simple-line-chart {
  width: 100%;
}

.line-svg {
  width: 100%;
  height: 150px;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  background: #fafbfc;
}

.chart-labels {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #999;
  margin-top: 4px;
  padding: 0 10px;
}

.suggestion-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 8px;
  align-items: flex-start;
}

.suggestion-item.success {
  background: #e7f8e7;
}

.suggestion-item.info {
  background: #e8f4f8;
}

.suggestion-item.warning {
  background: #fff4e6;
}

.s-icon {
  font-size: 20px;
}

.s-text {
  flex: 1;
  color: #555;
  line-height: 1.5;
}

.empty {
  text-align: center;
  color: #ccc;
  padding: 2rem;
}
</style>