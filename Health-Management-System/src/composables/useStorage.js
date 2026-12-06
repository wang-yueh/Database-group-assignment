import { ref, watch } from 'vue'
import { useAuth } from './useAuth'
import { getDietApi, getExerciseApi, getGoalsApi, getUserApi } from '../api'
import {
  GOAL_TYPE_FROM_DB,
  GENDER_FROM_DB,
  MEAL_FROM_DB,
  FOOD_CATEGORY_FROM_DB,
  EXERCISE_TYPE_FROM_DB,
  INTENSITY_FROM_DB,
  activityLevelFromDb
} from '../utils/dbMaps'

// 模块级共享状态，所有组件读取同一份后端数据
const dietLogs = ref([])
const exercises = ref([])
const goals = ref({})
const profile = ref({})

// 膳食日志选中的日期：模块级，切换导航后保留，不自动跳回今天
const dietSelectedDate = ref(new Date().toISOString().split('T')[0])

function resetData() {
  dietLogs.value = []
  exercises.value = []
  goals.value = {}
  profile.value = {}
}

async function loadAllData() {
  const { currentUser } = useAuth()
  if (!currentUser.value) {
    resetData()
    return
  }
  const uid = currentUser.value.user_id

  try {
    const [dRes, eRes, gRes, uRes] = await Promise.all([
      getDietApi(uid),
      getExerciseApi(uid),
      getGoalsApi(uid),
      getUserApi(uid)
    ])

    // 映射膳食记录字段（数据库下划线字段 + 中文枚举 → 前端驼峰 + 英文 key）
    dietLogs.value = dRes.data.map(row => ({
      id: row.id,
      date: row.record_date?.split('T')[0],
      mealType: MEAL_FROM_DB[row.meal] || row.meal,
      foodName: row.food_name,
      portion: row.portion,
      calories: row.calories_kcal,
      category: FOOD_CATEGORY_FROM_DB[row.food_category] || row.food_category,
      feeling: row.note
    }))

    // 映射运动记录字段
    exercises.value = eRes.data.map(row => ({
      id: row.id,
      date: row.record_date?.split('T')[0],
      type: EXERCISE_TYPE_FROM_DB[row.exercise_type] || row.exercise_type,
      duration: row.duration_min,
      intensity: INTENSITY_FROM_DB[row.intensity] || row.intensity,
      calories: row.calories_burned
    }))

    // 映射目标字段
    goals.value = gRes.data ? {
      weightGoal: { 
        target: gRes.data.target_weight_kg, 
        deadline: gRes.data.target_date?.split('T')[0] 
      },
      calorieGoal: { 
        target: gRes.data.daily_target_kcal, 
        type: gRes.data.goal_type || '维持' // ✅ 这里如果后端是 null，立刻变为“维持”
      },
      exerciseGoal: { 
        weeklyMinutes: gRes.data.weekly_exercise_min 
      }
    } : {
      // 如果用户完全没目标记录，给一套默认值
      weightGoal: { target: null, deadline: '' },
      calorieGoal: { target: 1800, type: '维持' },
      exerciseGoal: { weeklyMinutes: 150 }
    }

    // 映射身体指标字段
    profile.value = uRes.data ? {
    birthDate: uRes.data.birth_ym ? uRes.data.birth_ym.slice(0, 7) : '', 
    gender: uRes.data.gender,
    height: uRes.data.height_cm,
    weight: uRes.data.weight_kg,
    bodyFat: uRes.data.body_fat_pct,
    waist: uRes.data.waist_cm,
    bloodPressure: { 
      systolic: uRes.data.systolic_bp, 
      diastolic: uRes.data.diastolic_bp 
    },
    restingHeartRate: uRes.data.resting_hr,
    activityLevel: uRes.data.activity_level || 'sedentary',
  } : {}
  } catch (err) {
    console.error('从后端加载数据失败:', err)
  }
}

let watching = false

export function useStorage() {
  const { currentUser } = useAuth()

  // 登录后自动从后端拉取，退出后清空
  if (!watching) {
    watching = true
    watch(currentUser, (u) => {
      if (u) loadAllData()
      else resetData()
    }, { immediate: true })
  }

  return { dietLogs, exercises, goals, profile, dietSelectedDate, loadAllData }
}
