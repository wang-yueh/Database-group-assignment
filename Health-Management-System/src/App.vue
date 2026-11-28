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
    <DietLog v-else-if="currentView === 'diet'" :meals="dietLogs" @update="handleUpdateDiet" />
    
    <!-- 身体指标 -->
    <BodyMetrics v-else-if="currentView === 'body'" :profile="profile" @update="handleUpdateProfile" />
    
    <!-- 运动活动 -->
    <ExerciseLog v-else-if="currentView === 'exercise'" :profile="profile" :exercises="exercises" @add="handleAddExercise" @delete="handleDeleteExercise" />
    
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
  INTENSITY_TO_DB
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
import { updateUserApi, addExerciseApi, deleteExerciseApi, updateGoalsApi } from './api'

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
    await updateUserApi(currentUser.value.user_id, {
      birth_ym: birthYm,
      gender: GENDER_TO_DB[newData.gender] || newData.gender,
      height_cm: newData.height ?? null,
      weight_kg: newData.weight ?? null,
      body_fat_pct: newData.bodyFat ?? null,
      waist_cm: newData.waist ?? null,
      systolic_bp: newData.bloodPressure?.systolic ?? null,
      diastolic_bp: newData.bloodPressure?.diastolic ?? null,
      resting_hr: newData.restingHeartRate ?? null,
      activity_level: ACTIVITY_LEVEL_TO_DB[newData.activityLevel] || newData.activityLevel || null
    })
    await loadAllData()
  } catch (e) {
    console.error('保存身体指标失败:', e)
    alert('保存身体指标失败')
  }
}

async function handleAddExercise(exercise) {
  try {
    await addExerciseApi({
      user_id: currentUser.value.user_id,
      record_date: exercise.date,
      exercise_type: EXERCISE_TYPE_TO_DB[exercise.type] || exercise.type,
      duration_min: exercise.duration,
      intensity: INTENSITY_TO_DB[exercise.intensity] || exercise.intensity,
      calories_burned: exercise.calories
    })
    await loadAllData()
  } catch (e) {
    console.error('保存运动记录失败:', e)
    alert('保存运动记录失败')
  }
}

async function handleDeleteExercise(id) {
  try {
    await deleteExerciseApi(id)
    await loadAllData()
  } catch (e) {
    console.error('删除运动记录失败:', e)
    alert('删除运动记录失败')
  }
}

async function handleUpdateGoals(newData) {
  try {
    await updateGoalsApi(currentUser.value.user_id, {
      current_weight_kg: profile.value.weight ?? null,
      target_weight_kg: newData.weightGoal?.target ?? null,
      target_date: newData.weightGoal?.deadline || null,
      goal_type: GOAL_TYPE_TO_DB[newData.calorieGoal?.type] || newData.calorieGoal?.type || null,
      daily_target_kcal: newData.calorieGoal?.target ?? null,
      weekly_exercise_min: newData.exerciseGoal?.weeklyMinutes ?? null
    })
    await loadAllData()
  } catch (e) {
    console.error('保存目标失败:', e)
    alert('保存目标失败')
  }
}
</script>