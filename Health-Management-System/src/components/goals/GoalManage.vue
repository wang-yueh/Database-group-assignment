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
          <select v-model="localGoals.calorieGoal.type" @change="handleTypeChange">
            <option value="减脂">减脂</option>
            <option value="维持">维持</option>
            <option value="增肌">增肌</option>
            <option value="增重">增重</option>
          </select>
        </div>

        <div class="form-group">
          <label>每日目标热量 (千卡)</label>
          <!-- 判断身高或体重是否缺失 -->
          <div v-if="!profile.weight || !profile.height" class="missing-info-tip">
            ⚠️ 请先在【身体指标】中补全身高与体重信息
          </div>
          <!-- 数据齐全时才显示输入框 -->
          <input 
            v-else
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
import { ref, computed, watch, onMounted } from 'vue'
import { calculateBMR, calculateTDEE } from '../../utils/nutrition'

const props = defineProps({
  goals: { type: Object, required: true },
  profile: { type: Object, default: () => ({}) },
  exercises: { type: Array, default: () => [] }
})
const emit = defineEmits(['update'])

// 目标类型格式化函数
function formatGoalType(type) {
  const map = {
    lose: '减脂', maintain: '维持', gain: '增肌', heavyGain: '增重'
  }
  if (['减脂', '维持', '增肌', '增重'].includes(type)) return type
  return map[type] || '维持'
}

// 初始化本地数据
const localGoals = ref({
  weightGoal: { target: null, deadline: '' },
  calorieGoal: { target: 1800, type: '维持' },
  exerciseGoal: { weeklyMinutes: 150 }
})

// 监听父组件数据变化，同步并格式化
watch(() => props.goals, (newVal) => {
  if (!newVal) return
  localGoals.value = {
    weightGoal: { target: null, deadline: '', ...(newVal.weightGoal || {}) },
    calorieGoal: { target: 1800, type: '维持', ...(newVal.calorieGoal || {}) },
    exerciseGoal: { weeklyMinutes: 150, ...(newVal.exerciseGoal || {}) }
  }
  const validTypes = ['减脂', '维持', '增肌', '增重']
  if (!validTypes.includes(localGoals.value.calorieGoal.type)) {
    localGoals.value.calorieGoal.type = '维持'
  }
}, { deep: true, immediate: true })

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
  return Math.round(props.exercises
    .filter(e => new Date(e.date) >= weekAgo)
    .reduce((s, e) => s + (Number(e.duration) || 0), 0))
})

const exerciseProgress = computed(() => {
  const target = Number(localGoals.value.exerciseGoal.weeklyMinutes) || 0
  if (target === 0) return 0
  return Math.min((Number(weekMinutes.value) / target) * 100, 100)
})

// 保存函数
function save() {
  const dataToSave = JSON.parse(JSON.stringify(localGoals.value))
  emit('update', dataToSave)
}

// 根据目标类型计算推荐热量
function getRecommendedCalories(goalType) {
  const p = props.profile
  if (!p.weight || !p.height || !p.birthDate) return 1800

  const age = new Date().getFullYear() - new Date(p.birthDate).getFullYear()
  const bmr = calculateBMR(p.gender, p.weight, p.height, age)
  const tdee = calculateTDEE(bmr, p.activityLevel || 'light')

  if (goalType === '减脂') return Math.max(1200, tdee - 500)
  if (goalType === '增肌') return tdee + 300
  if (goalType === '增重') return tdee + 500
  return tdee
}

function handleTypeChange() {
  const newType = localGoals.value.calorieGoal.type
  if (!props.profile.weight || !props.profile.height) {
    save() 
    return
  }
  localGoals.value.calorieGoal.target = getRecommendedCalories(newType)
  save()
}

onMounted(() => {
  if (localGoals.value.calorieGoal && !localGoals.value.calorieGoal.type) {
    localGoals.value.calorieGoal.type = '维持'
  }
})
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

.missing-info-tip {
  padding: 10px 12px;
  background-color: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: 6px;
  color: #cf1322;
  font-size: 13px;
  line-height: 1.5;
}
</style>