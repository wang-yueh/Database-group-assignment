<template>
  <!-- 未登录：显示登录页 -->
  <LoginPage v-if="!currentUser" @login-success="handleLoginSuccess" />

  <!-- 已登录：显示原有系统 -->
  <template v-else>
    <Nav :current-view="currentView" @switch-view="handleSwitchView" @logout="handleLogout" />

    <!-- 首页仪表盘 -->
    <template v-if="currentView === 'dashboard'">
      <Header @switch-view="handleSwitchView" />
      <Dashboard :profile="profile" :dietLogs="dietLogs" :exercises="exercises" @switch-view="handleSwitchView" />
    </template>
    
    <!-- 膳食日志 -->
    <DietLog v-else-if="currentView === 'diet'" :meals="dietLogs" @add-multiple="handleAddMultipleDiet" @update="handleUpdateDiet"/>
    
    <!-- 身体指标 -->
    <BodyMetrics v-else-if="currentView === 'body'" :profile="profile" @update="handleUpdateProfile" />
    
    <!-- 运动活动 -->
    <ExerciseLog v-else-if="currentView === 'exercise'" :exercises="exercises" :profile="profile" @add="handleAddExercise" @delete="handleDeleteExercise" @switch-view="currentView = $event" />
   
    <!-- 目标管理 -->
    <GoalManage v-else-if="currentView === 'goals'" :goals="goals" :profile="profile" :exercises="exercises" @update="handleUpdateGoals" />
    
    <!-- 营养分析 -->
    <NutritionAnalysis v-else-if="currentView === 'analysis'" :dietLogs="dietLogs" :profile="profile" :exercises="exercises" :goals="goals" />
    
    <Footer />
  </template>
</template>

<script setup>
import { ref } from 'vue'
import { useStorage } from './composables/useStorage'
import {
  GOAL_TYPE_TO_DB,
  GENDER_TO_DB,
  ACTIVITY_LEVEL_TO_DB,
  EXERCISE_TYPE_TO_DB,
  INTENSITY_TO_DB,
  MEAL_TO_DB,
  FOOD_CATEGORY_TO_DB
} from './utils/dbMaps'

import LoginPage from './components/auth/LoginPage.vue'
import { useAuth } from './composables/useAuth'

import Nav from './components/layout/Nav.vue'
import Header from './components/layout/Header.vue'
import Footer from './components/layout/Footer.vue'
import Dashboard from './components/dashboard/Dashboard.vue'
import DietLog from './components/diet/DietLog.vue'
import BodyMetrics from './components/body/BodyMetrics.vue'
import ExerciseLog from './components/exercise/ExerciseLog.vue'
import GoalManage from './components/goals/GoalManage.vue'
import NutritionAnalysis from './components/analysis/NutritionAnalysis.vue'
import { updateUserApi, addExerciseApi, deleteExerciseApi, updateGoalsApi, addDietApi, updateDietApi } from './api'

const { currentUser, doLogout } = useAuth()
// 数据全部来自后端，登录后自动拉取
const { dietLogs, exercises, goals, profile, loadAllData } = useStorage()

// 当前视图
const currentView = ref('dashboard')

// 视图切换
const validViews = ['dashboard', 'diet', 'body', 'exercise', 'goals', 'analysis']

// 登录成功后跳转首页
function handleLoginSuccess() {
  currentView.value = 'dashboard'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 退出登录
function handleLogout() {
  doLogout()
  currentView.value = 'dashboard'
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function handleSwitchView(view) {
  if (!validViews.includes(view)) {
    console.warn('无效的视图:', view)
    return
  }
  currentView.value = view
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 更新处理：先写入后端数据库，再重新拉取
async function handleUpdateDiet() {
  await loadAllData()
}

async function handleUpdateProfile(newData) {
  try {
    const birthYm = newData.birthDate
      ? (newData.birthDate.length === 7 ? `${newData.birthDate}-01` : newData.birthDate)
      : null

    const toNull = (val) => (val === '' || val === undefined || val === null) ? null : val

    await updateUserApi(currentUser.value.user_id, {
      birth_ym: birthYm,
      gender: newData.gender === 'male' ? '男' : (newData.gender === 'female' ? '女' : newData.gender),
      height_cm: toNull(newData.height),
      weight_kg: toNull(newData.weight),
      body_fat_pct: toNull(newData.bodyFat),
      waist_cm: toNull(newData.waist),
      systolic_bp: toNull(newData.bloodPressure?.systolic),
      diastolic_bp: toNull(newData.bloodPressure?.diastolic),
      resting_hr: toNull(newData.restingHeartRate),
      activity_level: toNull(newData.activityLevel)
    })
    // 如果成功，重新拉取
    await loadAllData()
  } catch (e) {
    console.error('保存身体指标失败:', e)
    // 如果是空数据引起的后端报错，这里不弹窗提示
    // alert('保存身体指标失败') 
  }
}

async function handleAddExercise(newExercise) {
  try {
    // 字段映射：前端驼峰 -> 后端下划线
    await addExerciseApi({
      user_id: currentUser.value.user_id,
      record_date: newExercise.date,
      exercise_type: EXERCISE_TYPE_TO_DB[newExercise.type] || newExercise.type,
      duration_min: newExercise.duration,
      intensity: INTENSITY_TO_DB[newExercise.intensity] || newExercise.intensity,
      calories_burned: newExercise.calories
    })
    
    // 保存成功后，重新从后端拉取最新的列表
    await loadAllData()
  } catch (e) {
    console.error('保存运动记录失败:', e)
    alert('保存失败，请检查网络')
  }
}

async function handleDeleteExercise(id) {
  try {
    await deleteExerciseApi(id)
    await loadAllData()
  } catch (e) {
    console.error('删除运动记录失败:', e)
    alert('删除失败')
  }
}

async function handleUpdateGoals(newData) {
  try {
    const currentWeight = Number(profile.value?.weight) || 60
    
    let goalType = newData.calorieGoal?.type
    if (!['减脂', '维持', '增肌', '增重'].includes(goalType)) {
      goalType = '维持'
    }

    await updateGoalsApi(currentUser.value.user_id, {
      current_weight_kg: currentWeight,
      target_weight_kg: newData.weightGoal?.target || currentWeight,
      target_date: newData.weightGoal?.deadline || '2026-12-31',
      goal_type: newData.calorieGoal?.type,
      daily_target_kcal: newData.calorieGoal?.target || 1800,
      weekly_exercise_min: newData.exerciseGoal?.weeklyMinutes || 150
    })
    await loadAllData()
  } catch (e) {
    console.error('保存目标失败:', e.response?.data || e)
    alert('保存目标失败: ' + (e.response?.data?.error || e.message))
  }
}

async function handleAddMultipleDiet(records) {
  try {
    // 循环调用你的插入接口
    for (const record of records) {
      const payload = {
        user_id: currentUser.value.user_id,
        record_date: record.date,
        meal: MEAL_TO_DB[record.mealType] || record.mealType,
        food_name: record.foodName,
        portion: record.portion,
        calories_kcal: record.calories,
        food_category: FOOD_CATEGORY_TO_DB[record.category] || record.category,
        note: record.feeling
      }
      // 编辑已有记录时覆盖原记录，否则新增
      if (record.id) {
        await updateDietApi(record.id, payload)
      } else {
        await addDietApi(payload)
      }
    }
    // 全部插入完成后，重新拉取数据刷新页面
    await loadAllData()
  } catch (e) {
    console.error('保存膳食记录失败:', e.response?.data || e)
    alert('保存失败，请重试')
  }
}

// 更新运动列表（如果是整体替换）
function handleUpdateExercises(newExercises) {
  exercises.value = newExercises
}
</script>