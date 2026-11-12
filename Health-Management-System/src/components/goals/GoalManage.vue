<template>
  <div class="goal-manage">
    <h1>🎯 目标管理</h1>

    <!-- 体重目标 -->
    <div class="goal-card">
      <h2>体重目标</h2>
      <div class="form-row">
        <div class="form-group">
          <label>当前体重 (kg)</label>
          <input type="number" :value="profile.weight" disabled />
        </div>
        <div class="form-group">
          <label>目标体重 (kg)</label>
          <input 
            type="number" 
            v-model.number="localGoals.weightGoal.target" 
            step="0.1"
            @change="save"
          />
        </div>
        <div class="form-group">
          <label>目标日期</label>
          <input type="date" v-model="localGoals.weightGoal.deadline" @change="save" />
        </div>
      </div>
      <div v-if="localGoals.weightGoal.target" class="progress-info">
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: weightProgress + '%' }"></div>
        </div>
        <div class="progress-text">
          {{ weightProgressText }}
        </div>
      </div>
    </div>

    <!-- 热量目标 -->
    <div class="goal-card">
      <h2>每日热量目标</h2>
      <div class="form-row">
        <div class="form-group">
          <label>目标类型</label>
          <select v-model="localGoals.calorieGoal.type" @change="save">
            <option value="lose">减脂</option>
            <option value="maintain">维持</option>
            <option value="musclegain">增肌</option>
            <option value="weightgain">增重</option>
          </select>
        </div>
        <div class="form-group">
          <label>每日目标热量 (千卡)</label>
          <input 
            type="number" 
            v-model.number="localGoals.calorieGoal.target" 
            @change="save"
          />
        </div>
      </div>
    </div>

    <!-- 运动目标 -->
    <div class="goal-card">
      <h2>每周运动目标</h2>
      <div class="form-group">
        <label>每周运动时长 (分钟)</label>
        <input 
          type="number" 
          v-model.number="localGoals.exerciseGoal.weeklyMinutes" 
          @change="save"
        />
      </div>
      <div class="progress-info">
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: exerciseProgress + '%' }"></div>
        </div>
        <div class="progress-text">
          本周已完成 {{ weekMinutes }} / {{ localGoals.exerciseGoal.weeklyMinutes }} 分钟
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  goals: { type: Object, required: true },
  profile: { type: Object, default: () => ({}) },
  exercises: { type: Array, default: () => [] }
})
const emit = defineEmits(['update'])

const localGoals = ref({
  weightGoal: { target: null, deadline: '' },
  calorieGoal: { target: 1800, type: 'maintain' },
  exerciseGoal: { weeklyMinutes: 150 },
  ...JSON.parse(JSON.stringify(props.goals))
})

watch(() => props.goals, (newVal) => {
  localGoals.value = { ...localGoals.value, ...JSON.parse(JSON.stringify(newVal)) }
}, { deep: true })

// 体重进度
const weightProgress = computed(() => {
  const current = props.profile.weight || 0
  const target = localGoals.value.weightGoal.target || 0
  if (!current || !target) return 0
  const start = 70
  const total = Math.abs(start - target)
  const done = Math.abs(start - current)
  return Math.min(Math.round(done / total * 100), 100)
})

const weightProgressText = computed(() => {
  const current = props.profile.weight || 0
  const target = localGoals.value.weightGoal.target || 0
  const diff = current - target
  if (Math.abs(diff) < 0.5) return '🎉 已达到目标体重！'
  return diff > 0 ? `还需减 ${diff.toFixed(1)} kg` : `还需增 ${Math.abs(diff).toFixed(1)} kg`
})

// 运动进度
const weekMinutes = computed(() => {
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  return props.exercises
    .filter(e => new Date(e.date) >= weekAgo)
    .reduce((s, e) => s + (e.duration || 0), 0)
})

const exerciseProgress = computed(() => {
  return Math.min((weekMinutes.value / (localGoals.value.exerciseGoal.weeklyMinutes || 1)) * 100, 100)
})

function save() {
  emit('update', { ...localGoals.value })
}
</script>

<style scoped>
.goal-manage {
  max-width: 800px;
  margin: 2rem auto;
  padding: 2rem;
}

h1 {
  color: #1a2e1d;
  margin-bottom: 2rem;
}

.goal-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.goal-card h2 {
  margin-top: 0;
  color: #333;
  font-size: 18px;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  color: #666;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  box-sizing: border-box;
}

.progress-info {
  margin-top: 16px;
}

.progress-bar {
  height: 12px;
  background: #f0f0f0;
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 8px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #667eea, #764ba2);
  transition: width 0.5s;
}

.progress-text {
  font-size: 13px;
  color: #666;
}
</style>