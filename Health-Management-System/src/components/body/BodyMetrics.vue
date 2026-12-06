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
          <input type="month" v-model="localProfile.birthDate" :max="currentMonth" min="1900-01" @blur="save('birthDate')" />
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
          <input type="number" v-model.number="localProfile.height" @change="save('height')" />
        </div>
        <div class="form-item">
          <label>体重 (kg)</label>
          <input type="number" v-model.number="localProfile.weight" step="0.1" @change="save('weight')" />
        </div>
        <div class="form-item">
          <label>体脂 (%)</label>
          <input type="number" v-model.number="localProfile.bodyFat" step="0.1" @change="save('bodyFat')" />
        </div>
        <div class="form-item">
          <label>腰围 (cm)</label>
          <input type="number" v-model.number="localProfile.waist" step="0.1" @change="save('waist')" />
        </div>
        <div class="form-item">
          <label>收缩压 (mmHg)</label>
          <input type="number" v-model.number="localProfile.bloodPressure.systolic" @change="save('systolic')" />
        </div>
        <div class="form-item">
          <label>舒张压 (mmHg)</label>
          <input type="number" v-model.number="localProfile.bloodPressure.diastolic" @change="save('diastolic')" />
        </div>
        <div class="form-item">
          <label>静息心率 (bpm)</label>
          <input type="number" v-model.number="localProfile.restingHeartRate" @change="save('heartRate')" />
        </div>
        <div class="form-item">
          <label class="label-with-tooltip">
            活动水平
            <!-- ✅ 悬浮提示图标 -->
            <span class="tooltip-container">
              <span class="tooltip-icon">❓</span>
              <div class="tooltip-content">
                <div><strong>· 久坐：</strong>几乎不运动（每周<30分钟），日常起居为主，如上班族（办公室久坐）。</div>
                <div><strong>· 轻度活动：</strong>每周运动1-3天（每次约30分钟散步/家务/慢骑自行车）。</div>
                <div><strong>· 中度活动：</strong>每周运动3-5天（每次30-60分钟快走/慢跑），如中学生（上学+体育课）。</div>
                <div><strong>· 高度活动：</strong>每周运动6-7天（每次60分钟以上高强度），如健身人群或体力劳动工作者。</div>
                <div><strong>· 极高活动：</strong>每天高强度训练（如专业运动员/重体力劳动者）。</div>
              </div>
            </span>
          </label>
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

const DB_TO_FRONT_ACTIVITY = {
  '久坐，低活动': 'sedentary',
  '极低活动，慢走': 'sedentary',
  '轻度活动（日常散步）': 'light',
  '轻度活动（家务）': 'light',
  '轻度活动': 'light', // 兼容老数据
  '中度活动（上学+体育课）': 'moderate',
  '中度活动': 'moderate', // 兼容老数据
  '高度活动（健身）': 'active',
  '高度活动': 'active', // 兼容老数据
  '极高活动': 'veryActive'
}

const FRONT_TO_DB_ACTIVITY = {
  sedentary: '久坐，低活动',
  light: '轻度活动（日常散步）',
  moderate: '中度活动（上学+体育课）',
  active: '高度活动（健身）',
  veryActive: '极高活动'
}

const currentMonth = computed(() => {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
})

const props = defineProps({
  profile: { type: Object, required: true }
})
const emit = defineEmits(['update'])

const localProfile = ref(formatProfile(props.profile))

watch(() => props.profile, (newVal) => {
  localProfile.value = formatProfile(newVal)
}, { deep: true })

// 新增工具函数，强制把 birthDate 截断为 YYYY-MM
function formatProfile(data) {
  const copy = JSON.parse(JSON.stringify(data || {}))
  if (copy.birthDate) {
    copy.birthDate = copy.birthDate.slice(0, 7)
  }

  if (copy.activityLevel && DB_TO_FRONT_ACTIVITY[copy.activityLevel]) {
    copy.activityLevel = DB_TO_FRONT_ACTIVITY[copy.activityLevel]
  }
  
  // 处理一下性别
  if (copy.gender === '男') copy.gender = 'male'
  if (copy.gender === '女') copy.gender = 'female'
  
  if (!copy.bloodPressure) {
    copy.bloodPressure = { systolic: null, diastolic: null }
  }

  return copy
}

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

function save(field) {
  const data = localProfile.value
  let hasError = false

  // 提取血压字段
  const systolic = data.bloodPressure?.systolic
  const diastolic = data.bloodPressure?.diastolic

  switch (field) {
    case 'height':
      if (data.height != null && data.height !== '' && !isNaN(data.height)) {
        const v = Number(data.height)
        if (v <= 0 || v < 50 || v > 250) {
          alert('身高不在正常范围内（50~250cm），请重新输入')
          data.height = null
          hasError = true
        }
      }
      break

    case 'weight':
      if (data.weight != null && data.weight !== '' && !isNaN(data.weight)) {
        const v = Number(data.weight)
        if (v <= 0 || v < 10 || v > 300) {
          alert('体重不在正常范围内（10~300kg），请重新输入')
          data.weight = null
          hasError = true
        }
      }
      break

    case 'bodyFat':
      if (data.bodyFat != null && data.bodyFat !== '' && !isNaN(data.bodyFat)) {
        const v = Number(data.bodyFat)
        if (v <= 0 || v < 1 || v > 70) {
          alert('体脂率不在正常范围内（1~70%），请重新输入')
          data.bodyFat = null
          hasError = true
        }
      }
      break

    case 'waist':
      if (data.waist != null && data.waist !== '' && !isNaN(data.waist)) {
        const v = Number(data.waist)
        if (v <= 0 || v < 30 || v > 200) {
          alert('腰围不在正常范围内（30~200cm），请重新输入')
          data.waist = null
          hasError = true
        }
      }
      break

    case 'systolic':
      if (systolic != null && systolic !== '' && !isNaN(systolic)) {
        const v = Number(systolic)
        if (v <= 0 || v < 50 || v > 250) {
          alert('收缩压不在正常范围内（50~250mmHg），请重新输入')
          data.bloodPressure.systolic = null
          hasError = true
        }
      }
      break

    case 'diastolic':
      if (diastolic != null && diastolic !== '' && !isNaN(diastolic)) {
        const v = Number(diastolic)
        if (v <= 0 || v < 30 || v > 150) {
          alert('舒张压不在正常范围内（30~150mmHg），请重新输入')
          data.bloodPressure.diastolic = null
          hasError = true
        }
      }
      break

    case 'heartRate':
      if (data.restingHeartRate != null && data.restingHeartRate !== '' && !isNaN(data.restingHeartRate)) {
        const v = Number(data.restingHeartRate)
        if (v <= 0 || v < 30 || v > 200) {
          alert('静息心率不在正常范围内（30~200bpm），请重新输入')
          data.restingHeartRate = null
          hasError = true
        }
      }
      break

    case 'birthDate':
      if (data.birthDate !== undefined && data.birthDate !== null && data.birthDate !== '') {
        const regex = /^\d{4}-\d{2}$/
        if (!regex.test(data.birthDate)) {
          alert('出生年月格式不正确，请重新选择')
          data.birthDate = null
          hasError = true
          break
        }

        const year = Number(data.birthDate.split('-')[0])
        const currentYear = new Date().getFullYear()
        
        // 如果年份小于 1900 或者大于今年，直接重置
        if (year < 1900 || year > currentYear) {
          alert('出生年月不在正常范围内（1900年 ~ 今年），请重新输入！')
          data.birthDate = null // 或者设置为你需要的默认值
          hasError = true
        }
      }
      break

    default:
      break
  }

  if (hasError) {
    return
  }

  const dataToSave = { ...data }

  if (dataToSave.activityLevel && FRONT_TO_DB_ACTIVITY[dataToSave.activityLevel]) {
    dataToSave.activityLevel = FRONT_TO_DB_ACTIVITY[dataToSave.activityLevel]
  }

  emit('update', dataToSave)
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

/* 带有提示的 label */
.label-with-tooltip {
  display: flex;
  align-items: center;
  gap: 6px;
  position: relative;
}

/* 提示图标 */
.tooltip-icon {
  cursor: help;
  color: #999;
  font-size: 13px;
  transition: color 0.3s;
}

.tooltip-icon:hover {
  color: #164a1e;
}

/* 悬浮提示容器 */
.tooltip-container {
  position: relative;
  display: inline-flex;
  align-items: center;
}

/* 提示内容面板 */
.tooltip-content {
  position: absolute;
  bottom: 150%; /* 显示在上方 */
  left: 50%;
  transform: translateX(-50%);
  background: #2b4d30; /* 深色背景 */
  color: white;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
  width: max-content;
  max-width: 320px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease-in-out;
  z-index: 100;
  pointer-events: none;
  font-weight: normal;
}

/* 悬浮时显示 */
.tooltip-container:hover .tooltip-content {
  opacity: 1;
  visibility: visible;
  bottom: 120%; /* 稍微上浮，增加动效 */
}

/* 小三角 */
.tooltip-content::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  margin-left: -6px;
  border-width: 6px;
  border-style: solid;
  border-color: #1a2e1d transparent transparent transparent;
}
</style>