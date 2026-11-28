<template>
  <header class="header">
    <nav class="nav">
      <div class="logo" @click="switchView('dashboard')">✌️ 健康管理</div>
      <ul class="nav-links">
        <li v-for="item in navItems" :key="item.value">
          <a 
            href="#" 
            @click.prevent="switchView(item.value)"
            :class="{ active: currentView === item.value }"
          >{{ item.icon }} {{ item.label }}</a>
        </li>
      </ul>

      <!-- 用户信息 + 退出 -->
      <div class="user-area">
        <span class="username">👤 {{ username }}</span>
        <button class="logout-btn" @click="handleLogout">退出</button>
      </div>

    </nav>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useAuth } from '../../composables/useAuth'
const { currentUser, doLogout } = useAuth()
defineProps({
  currentView: { type: String, default: 'dashboard' }
})

const emit = defineEmits(['switch-view', 'logout'])

const navItems = [
  { value: 'dashboard', label: '首页', icon: '🏠' },
  { value: 'diet', label: '膳食日志', icon: '🍽️' },
  { value: 'exercise', label: '运动活动', icon: '🏃' },
  { value: 'body', label: '身体指标', icon: '📊' },
  { value: 'goals', label: '目标管理', icon: '🎯' },
  { value: 'analysis', label: '营养分析', icon: '📈' }
]
const username = computed(() => currentUser.value?.user_id || '未登录')

function switchView(view) {
  emit('switch-view', view)
}

function handleLogout() {
  if (confirm('确定要退出登录吗？')) {
    doLogout()
    window.location.reload()  
  }
}
</script>

<style scoped>
.header {
  background: white;
  border-bottom: 2px solid #f0f0f0;
  position: sticky;
  top: 0;
  z-index: 100;
}
.nav {
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}
.logo {
  font-size: 1.5rem;
  font-weight: bold;
  color: #164a1e;
  cursor: pointer;
}
.nav-links {
  list-style: none;
  display: flex;
  gap: 1.5rem;
  margin: 0;
  padding: 0;
  flex-wrap: wrap;
}
.nav-links li a {
  text-decoration: none;
  color: #555;
  font-weight: 500;
  transition: color 0.3s;
  cursor: pointer;
  padding-bottom: 4px;
  font-size: 14px;
}
.nav-links li a:hover {
  color: #164a1e;
}
.nav-links li a.active {
  color: #164a1e;
  border-bottom: 2px solid #164a1e;
}
.user-area {
  display: flex;
  align-items: center;
  gap: 12px;
}
.username {
  font-size: 13px;
  color: #666;
}
.logout-btn {
  padding: 6px 16px;
  background: #f0f0f0;
  color: #555;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.3s;
}
.logout-btn:hover {
  background: #e74c3c;
  color: white;
}
</style>