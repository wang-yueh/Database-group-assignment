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
            v-model.trim="loginForm.userId"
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
            v-model.trim="registerForm.userId"
            type="text"
            placeholder="设置用户名（至少 2 位）"
            autocomplete="username"
          />
        </div>
        <div class="form-group">
          <label>性别</label>
          <select v-model="registerForm.gender">
            <option value="">请选择性别</option>
            <option value="男">男</option>
            <option value="女">女</option>
          </select>
        </div>
        <div class="form-group">
          <label>出生年月</label>
          <input type="month" v-model="registerForm.birthYm" />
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

import { useAuth } from '../../composables/useAuth'
import { registerApi } from '../../api'

const emit = defineEmits(['login-success'])
const { doLogin, doLogout } = useAuth()

const mode = ref('login') 
const message = ref('')
const msgType = ref('error')


const loginForm = reactive({ userId: '', password: '' })
const registerForm = reactive({ userId: '', password: '', confirm: '', gender: '', birthYm: '' })

function goRegister() {
  mode.value = 'register'
  message.value = ''
}
function goLogin() {
  mode.value = 'login'
  message.value = ''
}

async function handleLogin() {
  const res = await doLogin(loginForm.userId, loginForm.password)
  if (res.success) {
    msgType.value = 'success'
    message.value = '登录成功，正在进入…'
    setTimeout(() => emit('login-success'), 400)
  } else {
    msgType.value = 'error'
    message.value = res.message
  }
}

async function handleRegister() {
  if (!registerForm.userId || !registerForm.password) {
    msgType.value = 'error'
    message.value = '用户名和密码不能为空'
    return
  }
  if (registerForm.userId.length < 2) {
    msgType.value = 'error'
    message.value = '用户名至少 2 位'
    return
  }
  if (registerForm.password.length < 4) {
    msgType.value = 'error'
    message.value = '密码至少 4 位'
    return
  }
  if (registerForm.password !== registerForm.confirm) {
    msgType.value = 'error'
    message.value = '两次密码不一致'
    return
  }
  if (!registerForm.gender) {
    msgType.value = 'error'
    message.value = '请选择性别'
    return
  }
  if (!registerForm.birthYm) {
    msgType.value = 'error'
    message.value = '请选择出生年月'
    return
  }

  try {
    // birth_ym 为 DATE 类型，month 输入得到 YYYY-MM，补全为月初日期
    const { data } = await registerApi({
      user_id: registerForm.userId,
      password: registerForm.password,
      gender: registerForm.gender,
      birth_ym: registerForm.birthYm.length === 7 ? `${registerForm.birthYm}-01` : registerForm.birthYm
    })
    if (data.success) {
      msgType.value = 'success'
      message.value = '注册成功，正在登录…'
      // 注册成功后自动登录，新用户数据立即可用
      const res = await doLogin(registerForm.userId, registerForm.password)
      if (res.success) {
        setTimeout(() => emit('login-success'), 400)
      } else {
        msgType.value = 'error'
        message.value = res.message
      }
    } else {
      msgType.value = 'error'
      message.value = data.message
    }
  } catch (e) {
    msgType.value = 'error'
    message.value = e.response?.data?.message || '注册失败'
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
.form-group input,
.form-group select {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid #ddd;
  border-radius: 10px;
  font-size: 14px;
  box-sizing: border-box;
  transition: border-color 0.3s;
}
.form-group input:focus,
.form-group select:focus {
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