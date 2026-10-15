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
    <ExerciseLog v-else-if="currentView === 'exercise'" :profile="profile" :exercises="exercises" @update="handleUpdateExercises" />
    
    <!-- 目标管理 -->
    <GoalManage v-else-if="currentView === 'goals'" :goals="goals" :profile="profile" :exercises="exercises" @update="handleUpdateGoals" />
    
    <!-- 营养分析 -->
    <NutritionAnalysis v-else-if="currentView === 'analysis'" :dietLogs="dietLogs" :profile="profile" :exercises="exercises" :goals="goals" />
    
    <Footer />
  </template>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useStorage } from './composables/useStorage'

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

// 当前视图
const currentView = ref('dashboard')

// 全局数据
const dietLogs = useStorage('health-diet-logs', [])
const exercises = useStorage('health-exercises', [])
const goals = useStorage('health-goals', {
  weightGoal: { target: null, deadline: '' },
  calorieGoal: { target: 1800, type: 'maintain' },
  exerciseGoal: { weeklyMinutes: 150 }
})
const profile = useStorage('health-profile', {
  birthDate: '',
  gender: 'male',
  height: 170,
  weight: 65,
  bodyFat: 20,
  waist: 75,
  bloodPressure: { systolic: 120, diastolic: 80 },
  restingHeartRate: 70,
  activityLevel: 'moderate'
})

// 视图切换
const validViews = ['dashboard', 'diet', 'body', 'exercise', 'goals', 'analysis']

const { currentUser, doLogout } = useAuth()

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

// 更新处理
function handleUpdateDiet(newData) {
  dietLogs.value = newData
}
function handleUpdateProfile(newData) {
  profile.value = newData
}
function handleUpdateExercises(newData) {
  exercises.value = newData
}
function handleUpdateGoals(newData) {
  goals.value = newData
}
</script>