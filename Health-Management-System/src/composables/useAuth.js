import { ref } from 'vue';
import { loginApi } from '../api';

// 登录会话只保存在内存中，用户数据一律从后端数据库拉取
const currentUser = ref(null);

export function useAuth() {
  async function doLogin(userId, password) {
    try {
      const { data } = await loginApi(userId, password);
      if (data.success) {
        currentUser.value = data.user;
        return { success: true };
      }
      return { success: false, message: data.message };
    } catch (e) {
      return { success: false, message: e.response?.data?.message || '登录失败' };
    }
  }

  function doLogout() {
    currentUser.value = null;
  }

  return { currentUser, doLogin, doLogout };
}
