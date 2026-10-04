<template>
  <header class="header">
    <nav class="nav">
      <div class="logo" @click="switchView('home')">🍽️ 每月食谱</div>
      <ul class="nav-links">
        <li><a href="#" @click.prevent="switchView('home')" :class="{ active: currentView === 'home' }">首页</a></li>
        <li><a href="#" @click.prevent="switchView('list')" :class="{ active: currentView === 'list' }">餐食列表</a></li>
        <li><a href="#" @click.prevent="switchView('calendar')" :class="{ active: currentView === 'calendar' }">餐食日历</a></li>
        <li><a href="#" @click.prevent="switchView('records')" :class="{ active: currentView === 'records' }">餐食记录</a></li>
      </ul>
    </nav>
  </header>
</template>

<script setup>
defineProps({
  currentView: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['switch-view'])

function switchView(view) {
  emit('switch-view', view)
}
</script>

<style scoped>
.header {
  background: rgba(16, 185, 129, 0.14);
  border-bottom: 2px solid rgba(16, 185, 129, 0.85);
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
}

.logo {
  font-size: 1.5rem;
  font-weight: bold;
  color: #16a34a;
  cursor: pointer;
  transition: opacity 0.3s;
}

.logo:hover {
  opacity: 0.8;
}

.nav-links {
  list-style: none;
  display: flex;
  gap: 2rem;
  margin: 0;
  padding: 0;
}

.nav-links li a {
  text-decoration: none;
  color: #555;
  font-weight: 500;
  transition: color 0.3s;
  cursor: pointer;
}

.nav-links li a:hover {
  color: #159a46;
}

.nav-links li a.active {
  color: #169c47;
  border-bottom: 2px solid #16a34a;
}
</style>