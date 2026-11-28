<template>
  <div class="exercise-log">
    <div class="page-header">
      <h1>🏃 运动记录</h1>
      <button @click="openAddModal" class="add-btn">+ 记录运动</button>
    </div>

    <!-- 统计 -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">今日运动</div>
        <div class="stat-value">{{ todayMinutes }} 分钟</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">今日消耗</div>
        <div class="stat-value">{{ todayCalories }} 千卡</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">本周运动</div>
        <div class="stat-value">{{ weekMinutes }} 分钟</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">累计消耗</div>
        <div class="stat-value">{{ totalCalories }} 千卡</div>
      </div>
    </div>

    <!-- 运动列表 -->
    <div class="exercise-list">
      <h2>运动历史</h2>
      <div v-if="sortedExercises.length === 0" class="empty">暂无运动记录</div>
      <div v-for="ex in sortedExercises" :key="ex.id" class="exercise-item">
        <div class="ex-icon">{{ getExerciseIcon(ex.type) }}</div>
        <div class="ex-info">
          <div class="ex-name">{{ getExerciseLabel(ex.type) }}</div>
          <div class="ex-meta">
            {{ ex.date }} · {{ ex.duration }}分钟 · {{ getIntensityLabel(ex.intensity) }}
          </div>
        </div>
        <div class="ex-calories">🔥 {{ ex.calories }} 千卡</div>
        <button @click="deleteExercise(ex.id)" class="delete-btn">🗑️</button>
      </div>
    </div>

    <!-- 添加弹窗 -->
    <div v-if="showModal" class="modal-mask" @click.self="closeModal">
      <div class="modal-container">
        <h2>➕ 记录运动</h2>

        <div class="form-group">
          <label>日期</label>
          <input type="date" v-model="formData.date" />
        </div>

        <div class="form-group">
          <label>运动类型</label>
          <div class="type-selector">
            <button 
              v-for="type in exerciseTypes" 
              :key="type.value"
              @click="formData.type = type.value"
              :class="{ active: formData.type === type.value }"
              class="type-btn"
            >
              {{ type.icon }} {{ type.label }}
            </button>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>时长 (分钟)</label>
            <input type="number" v-model.number="formData.duration" placeholder="30" />
          </div>
          <div class="form-group">
            <label>强度</label>
            <select v-model="formData.intensity">
              <option v-for="lvl in intensityLevels" :key="lvl.value" :value="lvl.value">
                {{ lvl.label }}
              </option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label>预计消耗 (千卡)</label>
          <div class="calories-display">
            {{ calculatedCalories }} 千卡
            <span class="hint">(根据体重自动计算)</span>
          </div>
        </div>

        <div class="modal-actions">
          <button @click="saveExercise" class="save-btn">💾 保存</button>
          <button @click="closeModal" class="cancel-btn">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { EXERCISE_TYPES, INTENSITY_LEVELS, calculateCaloriesBurned } from '../../data/exerciseDatabase'

const props = defineProps({
  exercises: { type: Array, default: () => [] },
  profile: { type: Object, default: () => ({ weight: 65 }) }
})
const emit = defineEmits(['add', 'delete'])

const exerciseTypes = EXERCISE_TYPES
const intensityLevels = INTENSITY_LEVELS

const showModal = ref(false)
const formData = ref(getEmptyForm())

function getEmptyForm() {
  return {
    id: '',
    date: new Date().toISOString().split('T')[0],
    type: 'running',
    duration: 30,
    intensity: 'medium',
    calories: 0
  }
}

const today = new Date().toISOString().split('T')[0]
const todayExercises = computed(() => props.exercises.filter(e => e.date === today))
const todayMinutes = computed(() => todayExercises.value.reduce((s, e) => s + (e.duration || 0), 0))
const todayCalories = computed(() => todayExercises.value.reduce((s, e) => s + (e.calories || 0), 0))
const totalCalories = computed(() => props.exercises.reduce((s, e) => s + (e.calories || 0), 0))

const weekMinutes = computed(() => {
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  return props.exercises
    .filter(e => new Date(e.date) >= weekAgo)
    .reduce((s, e) => s + (e.duration || 0), 0)
})

const sortedExercises = computed(() => {
  return [...props.exercises].sort((a, b) => b.date.localeCompare(a.date))
})

const calculatedCalories = computed(() => {
  return calculateCaloriesBurned(
    formData.value.type,
    formData.value.duration,
    formData.value.intensity,
    props.profile.weight
  )
})

function getExerciseIcon(type) {
  const t = exerciseTypes.find(t => t.value === type)
  return t ? t.icon : '🏃'
}
function getExerciseLabel(type) {
  const t = exerciseTypes.find(t => t.value === type)
  return t ? t.label : type
}
function getIntensityLabel(intensity) {
  const l = intensityLevels.find(l => l.value === intensity)
  return l ? l.label : intensity
}

function openAddModal() {
  formData.value = getEmptyForm()
  showModal.value = true
}
function closeModal() {
  showModal.value = false
}

function saveExercise() {
  emit('add', {
    date: formData.value.date,
    type: formData.value.type,
    duration: formData.value.duration,
    intensity: formData.value.intensity,
    calories: calculatedCalories.value
  })
  closeModal()
}

function deleteExercise(id) {
  if (confirm('确定删除这条记录吗？')) {
    emit('delete', id)
  }
}
</script>

<style scoped>

h1 {
  color:#1a2e1d;
}

.exercise-log {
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

.add-btn {
  padding: 10px 24px;
  background: #164a1e;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 2rem;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.stat-label {
  font-size: 13px;
  color: #999;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #164a1e;
}

.exercise-list {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
}

.exercise-list h2 {
  margin-top: 0;
  color: #333;
}

.exercise-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.ex-icon {
  font-size: 28px;
}

.ex-info {
  flex: 1;
}

.ex-name {
  font-weight: 600;
  color: #333;
}

.ex-meta {
  font-size: 13px;
  color: #999;
  margin-top: 2px;
}

.ex-calories {
  color: #ff6b6b;
  font-weight: 500;
}

.delete-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
}

.empty {
  text-align: center;
  color: #ccc;
  padding: 2rem;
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
  max-width: 500px;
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
.form-group select {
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

.type-selector {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.type-btn {
  padding: 6px 14px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 20px;
  cursor: pointer;
  font-size: 13px;
}

.type-btn.active {
  background: #164a1e;
  color: white;
  border-color: #164a1e;
}

.calories-display {
  padding: 12px;
  background: #f0f9ff;
  border-radius: 8px;
  color: #164a1e;
  font-weight: 500;
}

.hint {
  font-size: 12px;
  color: #999;
  font-weight: normal;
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
</style>