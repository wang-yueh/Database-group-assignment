<template>
  <div class="dashboard">

    <!-- 今日概览 -->
    <div class="overview-grid">
      <div class="overview-card" @click="$emit('switch-view', 'diet')">
        <div class="card-icon">🍽️</div>
        <div class="card-content">
          <div class="card-label">今日摄入</div>
          <div class="card-value">{{ Number(todayIntake) || 0 }}</div>
          <div class="card-unit">千卡</div>
        </div>
      </div>

      <div class="overview-card" @click="$emit('switch-view', 'exercise')">
        <div class="card-icon">🏃</div>
        <div class="card-content">
          <div class="card-label">今日消耗</div>
          <div class="card-value">{{ Number(todayBurned) || 0 }}</div>
          <div class="card-unit">千卡</div>
        </div>
      </div>

      <div class="overview-card" @click="$emit('switch-view', 'body')">
        <div class="card-icon">⚖️</div>
        <div class="card-content">
          <div class="card-label">当前体重</div>
          <div class="card-value">{{ profile.weight || '--' }}</div>
          <div class="card-unit">kg</div>
        </div>
      </div>

      <div class="overview-card" @click="$emit('switch-view', 'analysis')">
        <div class="card-icon">🎯</div>
        <div class="card-content">
          <div class="card-label">今日净热量</div>
          <div class="card-value" :class="{ surplus: netCalories > 0 }">
            {{ netCalories > 0 ? '+' : '' }}{{ Number(netCalories) || 0 }}
          </div>
          <div class="card-unit">千卡</div>
        </div>
      </div>
    </div>

    <!-- 快捷入口 -->
    <div class="quick-actions">
      <h2>快捷操作</h2>
      <div class="action-grid">
        <button @click="$emit('switch-view', 'diet')" class="action-btn">
          📝 记录餐食
        </button>
        <button @click="$emit('switch-view', 'exercise')" class="action-btn">
          🏃 记录运动
        </button>
        <button @click="$emit('switch-view', 'body')" class="action-btn">
          📊 更新指标
        </button>
        <button @click="$emit('switch-view', 'analysis')" class="action-btn">
          📈 查看分析
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { calculateDailyIntake } from '../../utils/nutrition'

const props = defineProps({
  profile: { type: Object, default: () => ({}) },
  dietLogs: { type: Array, default: () => [] },
  exercises: { type: Array, default: () => [] }
})

defineEmits(['switch-view'])

const today = new Date().toISOString().split('T')[0]

// 今日摄入
const todayIntake = computed(() => {
  const todayMeals = props.dietLogs.filter(m => m.date === today)
  return Math.round(todayMeals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0))
})

// 今日消耗
const todayBurned = computed(() => {
  return Math.round(props.exercises
    .filter(e => e.date === today)
    .reduce((sum, e) => sum + (Number(e.calories) || 0), 0))
})

// 今日净热量
const netCalories = computed(() => {
  return todayIntake.value - todayBurned.value
})
</script>

<style scoped>
.dashboard {
  max-width: 1000px;
  margin: 2rem auto;
  padding: 2rem;
}

.hero {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 20px;
  padding: 3rem;
  text-align: center;
  color: white;
  margin-bottom: 2rem;
}

.hero h1 {
  margin: 0 0 8px 0;
  font-size: 2rem;
}

.hero p {
  margin: 0;
  opacity: 0.9;
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 2rem;
}

.overview-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.overview-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(99, 102, 241, 0.15);
}

.card-icon {
  font-size: 32px;
}

.card-label {
  font-size: 13px;
  color: #999;
}

.card-value {
  font-size: 24px;
  font-weight: bold;
  color: #164a1e;
}

.card-value.surplus {
  color: #ff6b6b;
}

.card-unit {
  font-size: 12px;
  color: #999;
}

.quick-actions {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
  padding-bottom:35px;
}

.quick-actions h2 {
  margin-top: 0;
  margin-bottom:15px;
  color: #235e17;
}

.action-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.action-btn {
  padding: 16px;
  border: 2px solid #e0e7ff;
  background: white;
  border-radius: 12px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s;
  color: #164a1e;
  font-weight: 500;
}

.action-btn:hover {
  background: #164a1e;
  color: white;
  border-color: #164a1e;
}
</style>