<template>
  <div class="body-metrics">
    <h1>📊 身体指标</h1>

    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-label">BMI</div>
        <div class="metric-value" :style="{ color: bmiCategory.color }">{{ bmi }}</div>
        <div class="metric-category">{{ bmiCategory.label }}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">基础代谢</div>
        <div class="metric-value">{{ bmr }}</div>
        <div class="metric-category">千卡/天</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">每日消耗</div>
        <div class="metric-value">{{ tdee }}</div>
        <div class="metric-category">千卡/天</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">年龄</div>
        <div class="metric-value">{{ age }}</div>
        <div class="metric-category">岁</div>
      </div>
    </div>

    <div class="form-section">
      <h2>基本信息</h2>
      <div class="form-grid">
        <div class="form-item">
          <label>出生年月</label>
          <input type="month" v-model="localProfile.birthDate" @change="save" />
        </div>
        <div class="form-item">
          <label>性别</label>
          <select v-model="localProfile.gender" @change="save">
            <option value="male">男</option>
            <option value="female">女</option>
          </select>
        </div>
        <div class="form-item">
          <label>身高 (cm)</label>
          <input type="number" v-model.number="localProfile.height" @change="save" />
        </div>
        <div class="form-item">
          <label>体重 (kg)</label>
          <input type="number" v-model.number="localProfile.weight" step="0.1" @change="save" />
        </div>
        <div class="form-item">
          <label>体脂 (%)</label>
          <input type="number" v-model.number="localProfile.bodyFat" step="0.1" @change="save" />
        </div>
        <div class="form-item">
          <label>腰围 (cm)</label>
          <input type="number" v-model.number="localProfile.waist" step="0.1" @change="save" />
        </div>
        <div class="form-item">
          <label>收缩压 (mmHg)</label>
          <input type="number" v-model.number="localProfile.bloodPressure.systolic" @change="save" />
        </div>
        <div class="form-item">
          <label>舒张压 (mmHg)</label>
          <input type="number" v-model.number="localProfile.bloodPressure.diastolic" @change="save" />
        </div>
        <div class="form-item">
          <label>静息心率 (bpm)</label>
          <input type="number" v-model.number="localProfile.restingHeartRate" @change="save" />
        </div>
        <div class="form-item">
          <label>活动水平</label>
          <select v-model="localProfile.activityLevel" @change="save">
            <option value="sedentary">久坐</option>
            <option value="light">轻度活动</option>
            <option value="moderate">中度活动</option>
            <option value="active">高度活动</option>
            <option value="veryActive">极高活动</option>
          </select>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { calculateBMI, getBMICategory, calculateBMR, calculateTDEE } from '../../utils/nutrition'

const props = defineProps({
  profile: { type: Object, required: true }
})
const emit = defineEmits(['update'])

const localProfile = ref(JSON.parse(JSON.stringify(props.profile)))

watch(() => props.profile, (newVal) => {
  localProfile.value = JSON.parse(JSON.stringify(newVal))
}, { deep: true })

const bmi = computed(() => calculateBMI(localProfile.value.weight, localProfile.value.height))
const bmiCategory = computed(() => getBMICategory(Number(bmi.value)))

const age = computed(() => {
  if (!localProfile.value.birthDate) return 0
  const birth = new Date(localProfile.value.birthDate)
  const now = new Date()
  return now.getFullYear() - birth.getFullYear()
})

const bmr = computed(() => calculateBMR(
  localProfile.value.gender,
  localProfile.value.weight,
  localProfile.value.height,
  age.value
))

const tdee = computed(() => calculateTDEE(bmr.value, localProfile.value.activityLevel))

function save() {
  emit('update', { ...localProfile.value })
}
</script>

<style scoped>
.body-metrics {
  max-width: 1000px;
  margin: 2rem auto;
  padding: 2rem;
}

h1 {
  color: #1a2e1d;
  margin-bottom: 2rem;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 2rem;
}

.metric-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.metric-label {
  font-size: 13px;
  color: #999;
  margin-bottom: 8px;
}

.metric-value {
  font-size: 28px;
  font-weight: bold;
  color: #164a1e;
}

.metric-category {
  font-size: 12px;
  color: #888;
  margin-top: 4px;
}

.form-section {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.form-section h2 {
  margin-top: 0;
  color: #333;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.form-item label {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  color: #666;
}

.form-item input,
.form-item select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
  box-sizing: border-box;
}
</style>