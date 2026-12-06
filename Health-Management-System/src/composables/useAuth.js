import { ref } from 'vue'
import { loginApi, registerApi, deleteUserApi } from '../api'

const currentUser = ref(null)

export function useAuth() {
  async function doLogin(userId, password) {
    try {
      const { data } = await loginApi(userId, password)
      if (data.success) {
        currentUser.value = data.user
        return { success: true }
      }
      return { success: false, message: data.message }
    } catch (e) {
      return { success: false, message: e.response?.data?.message || '登录失败' }
    }
  }

  async function doRegister(user_id, password, birth_ym, gender) {
    try {
      const { data } = await registerApi({
        user_id,
        password,
        birth_ym,
        gender
      })
      return data
    } catch (e) {
      return { success: false, message: e.response?.data?.message || '注册失败' }
    }
  }

  function doLogout() {
    currentUser.value = null
  }

  async function doDeleteAccount(userId) {
    try {
      const { data } = await deleteUserApi(userId)
      if (data.success) {
        currentUser.value = null
        return { success: true }
      }
      return { success: false, message: data.message }
    } catch (e) {
      return { success: false, message: e.response?.data?.message || '注销失败' }
    }
  }

  return { currentUser, doLogin, doRegister, doLogout, doDeleteAccount }
}