import { ref } from 'vue'

const STORAGE_KEY = 'health-users'
const SESSION_KEY = 'health-current-user'

/* ---------------- 底层工具函数（先定义） ---------------- */
function loadUsers() {
  const raw = localStorage.getItem(STORAGE_KEY)
  return raw ? JSON.parse(raw) : []
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users))
}

export function getCurrentUser() {
  const raw = localStorage.getItem(SESSION_KEY)
  return raw ? JSON.parse(raw) : null
}

/* ---------------- 注册 ---------------- */
export function register(username, password) {
  if (!username || !password) {
    return { success: false, message: '用户名和密码不能为空' }
  }
  if (username.length < 2) {
    return { success: false, message: '用户名至少 2 个字符' }
  }
  if (password.length < 4) {
    return { success: false, message: '密码至少 4 位' }
  }

  const users = loadUsers()
  if (users.some(u => u.username === username)) {
    return { success: false, message: '该用户名已被注册' }
  }

  users.push({ username, password, createdAt: Date.now() })
  saveUsers(users)
  return { success: true, message: '注册成功，请登录' }
}

/* ---------------- 登录 ---------------- */
export function login(username, password) {
  if (!username || !password) {
    return { success: false, message: '请输入用户名和密码' }
  }

  const users = loadUsers()
  const user = users.find(u => u.username === username)

  if (!user) {
    return { success: false, message: '用户不存在，请先注册' }
  }
  if (user.password !== password) {
    return { success: false, message: '密码错误，请重试' }
  }

  localStorage.setItem(SESSION_KEY, JSON.stringify({
    username: user.username,
    loginAt: Date.now()
  }))

  return { success: true, message: '登录成功', user: { username: user.username } }
}

/* ---------------- 退出 ---------------- */
export function logout() {
  localStorage.removeItem(SESSION_KEY)
}

/* ---------------- 响应式 currentUser（模块顶层，所有组件共享） ---------------- */
const currentUser = ref(getCurrentUser())

/* ---------------- 组合式 API ---------------- */
export function useAuth() {
  function doLogin(username, password) {
    const res = login(username, password)
    if (res.success) {
      currentUser.value = getCurrentUser()
    }
    return res
  }

  function doLogout() {
    logout()
    currentUser.value = null
  }

  return { currentUser, doLogin, doLogout }
}