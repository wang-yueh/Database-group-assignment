<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-header">
        <h1>💪 健康管理系统</h1>
        <p>登录以继续</p>
      </div>

      <!-- 登录表单 -->
      <form v-if="mode === 'login'" @submit.prevent="handleLogin">
        <div class="form-group">
          <label>用户名</label>
          <input
            v-model.trim="loginForm.username"
            type="text"
            placeholder="请输入用户名"
            autocomplete="username"
          />
        </div>
        <div class="form-group">
          <label>密码</label>
          <input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            autocomplete="current-password"
          />
        </div>

        <div v-if="message" class="msg" :class="msgType">{{ message }}</div>

        <button type="submit" class="primary-btn">登录</button>

        <div class="switch-tip">
          还没有账号？
          <a href="#" @click.prevent="goRegister">立即注册</a>
        </div>
      </form>

      <!-- 注册表单 -->
      <form v-else @submit.prevent="handleRegister">
        <div class="form-group">
          <label>用户名</label>
          <input
            v-model.trim="registerForm.username"
            type="text"
            placeholder="设置用户名（至少 2 位）"
            autocomplete="username"
          />
        </div>
        <div class="form-group">
          <label>密码</label>
          <input
            v-model="registerForm.password"
            type="password"
            placeholder="设置密码（至少 4 位）"
            autocomplete="new-password"
          />
        </div>
        <div class="form-group">
          <label>确认密码</label>
          <input
            v-model="registerForm.confirm"
            type="password"
            placeholder="再次输入密码"
            autocomplete="new-password"
          />
        </div>

        <div v-if="message" class="msg" :class="msgType">{{ message }}</div>

        <button type="submit" class="primary-btn">注册</button>

        <div class="switch-tip">
          已有账号？
          <a href="#" @click.prevent="goLogin">返回登录</a>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { register, useAuth } from '../../composables/useAuth'

const emit = defineEmits(['login-success'])

const { doLogin } = useAuth()

const mode = ref('login') // 'login' | 'register'
const message = ref('')
const msgType = ref('error')

const loginForm = reactive({ username: '', password: '' })
const registerForm = reactive({ username: '', password: '', confirm: '' })

function goRegister() {
  mode.value = 'register'
  message.value = ''
}
function goLogin() {
  mode.value = 'login'
  message.value = ''
}

function handleLogin() {
  const res =doLogin(loginForm.username, loginForm.password)
  if (res.success) {
    msgType.value = 'success'
    message.value = '登录成功，正在进入…'
    setTimeout(() => emit('login-success'), 400)
  } else {
    msgType.value = 'error'
    message.value = res.message
  }
}

function handleRegister() {
  if (registerForm.password !== registerForm.confirm) {
    msgType.value = 'error'
    message.value = '两次密码不一致'
    return
  }

  const res = register(registerForm.username, registerForm.password)
  if (res.success) {
    msgType.value = 'success'
    message.value = '注册成功，请登录'
    // 自动切回登录并填入用户名
    loginForm.username = registerForm.username
    loginForm.password = ''
    registerForm.username = ''
    registerForm.password = ''
    registerForm.confirm = ''
    setTimeout(() => { mode.value = 'login' }, 600)
  } else {
    msgType.value = 'error'
    message.value = res.message
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #435089 0%, #22622a 100%);
  padding: 20px;
  box-sizing: border-box;
}

.auth-card {
  width: 100%;
  max-width: 420px;
  background: white;
  border-radius: 20px;
  padding: 40px 32px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.auth-header {
  text-align: center;
  margin-bottom: 28px;
}
.auth-header h1 {
  margin: 0 0 8px 0;
  font-size: 24px;
  color: #164a1e;
}
.auth-header p {
  margin: 0;
  color: #888;
  font-size: 14px;
}

.form-group {
  margin-bottom: 18px;
}
.form-group label {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  color: #555;
  font-weight: 500;
}
.form-group input {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid #ddd;
  border-radius: 10px;
  font-size: 14px;
  box-sizing: border-box;
  transition: border-color 0.3s;
}
.form-group input:focus {
  outline: none;
  border-color: #164a1e;
}

.msg {
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
  margin-bottom: 16px;
}
.msg.error {
  background: #ffe8e8;
  color: #c0392b;
  border-left: 3px solid #e74c3c;
}
.msg.success {
  background: #e7f8e7;
  color: #1e7d3a;
  border-left: 3px solid #27ae60;
}

.primary-btn {
  width: 100%;
  padding: 13px;
  background: linear-gradient(135deg, #38925f 0%, #164a1e 100%);
  color: white;
  border: none;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}
.primary-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(22, 74, 30, 0.35);
}

.switch-tip {
  text-align: center;
  margin-top: 20px;
  font-size: 13px;
  color: #888;
}
.switch-tip a {
  color: #164a1e;
  font-weight: 500;
  text-decoration: none;
}
.switch-tip a:hover {
  text-decoration: underline;
}
</style>