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

      <!-- 用户信息 + 退出 + 注销 -->
      <div class="user-area">
        <span class="username">👤 {{ username }}</span>
        <button class="logout-btn" @click="handleLogout">退出</button>
        <button class="delete-btn" @click="handleDeleteAccount">注销</button>
      </div>

    </nav>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useAuth } from '../../composables/useAuth'

defineProps({
  currentView: { type: String, default: 'dashboard' }
})

const emit = defineEmits(['switch-view', 'logout'])

const { currentUser, doLogout, doDeleteAccount } = useAuth()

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

async function handleDeleteAccount() {
  const confirm1 = confirm('确定要注销账户吗？此操作将永久删除你的所有数据，且不可恢复！');
  if (!confirm1) return;

  const confirm2 = prompt('请输入 "确认注销" 以继续：');
  if (confirm2 !== '确认注销') {
    alert('输入不正确，已取消注销');
    return;
  }

  const res = await doDeleteAccount(currentUser.value.user_id);
  if (res.success) {
    alert('账户已注销，即将返回登录页');
    window.location.reload(); // 刷新页面，回到登录页
  } else {
    alert('注销失败：' + res.message);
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
  color: #4b4b4b;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.3s;
  margin-left: 5px;
}
.logout-btn:hover {
  background: #30458a;
  color: white;
}

.delete-btn {
  padding: 6px 16px;
  background: #ff4d4f;  /* 红色危险按钮 */
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.3s;
  margin-left: 4px;
}

.delete-btn:hover {
  background: #8f1f28;
}
</style>