<template>
  <div class="background">
    <div class="login-content">
      <h2 class="item">账号登录</h2>
      <div class="login-card">
        <div class="login-card-content">
          <div class="account">
            <el-input
              prefix-icon="el-icon-s-custom"
              placeholder="请输入账号"
              v-model="userInfo.account"
              clearable
              class="put"
              :class="{ 'input-focus': accountFocused }"
              @focus="accountFocused = true"
              @blur="accountFocused = false"
            ></el-input>
          </div>

          <div class="password">
            <el-input
              prefix-icon="el-icon-lock"
              placeholder="请输入密码"
              v-model="userInfo.password"
              show-password
              class="put"
              :class="{ 'input-focus': passwordFocused }"
              @focus="passwordFocused = true"
              @blur="passwordFocused = false"
            ></el-input>
          </div>

          <div class="captcha-container">
            <el-input
              prefix-icon="el-icon-user"
              placeholder="请输入验证码"
              v-model="userInfo.code"
              class="captcha-input"
              :class="{ 'input-focus': codeFocused }"
              @focus="codeFocused = true"
              @blur="codeFocused = false"
            ></el-input>
            <div 
              class="captcha-img-wrapper"
              @click="getCaptcha"
              :title="captchaLoading ? '正在加载...' : '点击刷新验证码'"
            >
              <img
                v-if="!captchaLoading"
                :src="verifyImgUrl"
                class="captcha-img"
              />
              <i v-else class="el-icon-loading captcha-loading"></i>
            </div>
          </div>

          <div class="remember-password">
            <el-checkbox v-model="rememberPwd" class="checkbox-item">记住密码</el-checkbox>
            <el-checkbox v-model="remember" class="checkbox-item">下次自动登录</el-checkbox>
          </div>
          
          <div class="login-tip">
            <i class="el-icon-info tip-icon"></i>
            强烈建议勾选以上两个选项，下次访问无需重复登录~
          </div>

          <div class="login-button">
            <el-button
              type="primary"
              class="button"
              @click="login"
              @keyup.enter="keyDown"
              :loading="loginLoading"
              :disabled="!canLogin"
            >
              <span v-if="!loginLoading">登录</span>
              <span v-else>登录中...</span>
            </el-button>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 登录成功动画 -->
    <transition name="success-fade">
      <div v-if="showSuccessAnimation" class="success-animation">
        <div class="success-icon">
          <i class="el-icon-circle-check"></i>
        </div>
        <p class="success-text">{{ successMessage }}</p>
      </div>
    </transition>
  </div>
</template>

<script>
import router from '../../router';

export default {
  name: 'Login',
  data() {
    return {
      userInfo: {
        account: "",
        password: "",
        code: "",
      },
      remember: false,
      verifyImgUrl: '',
      rememberPwd: false,
      captchaKey: '',
      // 美化相关的状态
      accountFocused: false,
      passwordFocused: false,
      codeFocused: false,
      // 加载状态
      loginLoading: false,
      captchaLoading: false,
      // 登录成功动画
      showSuccessAnimation: false,
      successMessage: ''
    };
  },
  computed: {
    canLogin() {
      return this.userInfo.account && this.userInfo.password && this.userInfo.code;
    }
  },
  created() {
    this.getExistToken();
  },
  mounted() {
    this.getCaptcha();
    window.addEventListener("keydown", this.keyDown);
  },
  beforeDestroy() {
    window.removeEventListener("keydown", this.keyDown);
  },
  methods: {
    getExistToken() {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          this.$axios.get(`/user/getToken?token=${token}`)
            .then(res => {
              this.setStoreState(res.data);
              router.replace('/manage');
            })
            .catch(() => {
              localStorage.removeItem('token');
            });
        } catch (error) {
          console.error('Token验证失败:', error);
        }
      }
      if (localStorage.getItem('ACCOUNT') && localStorage.getItem('PASSWORD')){
        this.userInfo.account = localStorage.getItem('ACCOUNT');
        this.userInfo.password = localStorage.getItem('PASSWORD');
        this.rememberPwd = true;
      }
    },
    keyDown(e) {
      if (e.key === 'Enter' || e.keyCode === 13) {
        this.login();
      }
    },
    setStoreState(data) {
      this.$store.commit('SET_USER', data);
      localStorage.setItem('user', JSON.stringify(data));
    },
    async login() {
      if (!this.canLogin) {
        this.$message.warning('请填写完整的登录信息');
        return;
      }
      
      this.loginLoading = true;
      
      try {
        const response = await this.$axios.post("/login/", {
          account: this.userInfo.account,
          password: this.userInfo.password,
          code: this.userInfo.code,
          code_key: this.captchaKey,
          remember: this.remember
        });

        if (response.data.status === "error") {
          this.$message.error(response.data.message);
          if (response.data.message.includes('验证码')) {
            await this.getCaptcha();
          }
        } else if (response.data.status === 'success') {
          if (this.rememberPwd){
            localStorage.setItem('ACCOUNT', this.userInfo.account);
            localStorage.setItem('PASSWORD', this.userInfo.password);
          } else {
            localStorage.removeItem('ACCOUNT');
            localStorage.removeItem('PASSWORD');
          }
          const data = response.data.data;
          this.setStoreState(data);
          this.$store.commit('SET_TOKEN', response.data.token);
          localStorage.setItem('token', response.data.token);
          
          // 显示登录成功动画
          this.showSuccessAnimation = true;
          this.successMessage = `欢迎回来，${data.username}！`;
          
          // 显示成功消息
          this.$message.success('登录成功！');
          
          // 延迟跳转，让用户看到成功动画
          setTimeout(() => {
            // 获取登录前的页面路径，从URL参数中获取
            const query = this.$route.query;
            let redirectPath = query.returnUrl || query.redirect;
            
            // 解码路径（在拦截器中用encodeURIComponent编码了）
            if (redirectPath) {
              try {
                redirectPath = decodeURIComponent(redirectPath);
                console.log(redirectPath);
                if (redirectPath === '/' && data.duty == 1){
                  this.showRedirectLoading();
                  router.replace('/manage');
                  return;
                }
              } catch (e) {
                console.error('路径解码失败:', e);
              }
            }

            
            // 如果没获取到跳转路径，根据用户权限跳转到不同页面
            if (!redirectPath) {
              if (data.duty == 1){
                this.showRedirectLoading();
                router.replace('/manage');
              } else if (data.duty == 0){
                this.showRedirectLoading();
                router.replace('/');
              }
            } else {
              // 安全检查：确保跳转路径是站内路径
              // 避免开放重定向风险
              if (this.isValidRedirect(redirectPath)) {
                this.showRedirectLoading();
                router.replace(redirectPath);
              } else {
                // 如果路径不合法，跳转到默认页面
                if (data.duty == 1){
                  this.showRedirectLoading();
                  router.replace('/manage');
                } else if (data.duty == 0){
                  this.showRedirectLoading();
                  router.replace('/');
                }
              }
            }
          }, 1500);
        }
      } catch (error) {
        console.error('登录失败:', error);
        this.$message.error('登录失败，请稍后再试');
      } finally {
        this.loginLoading = false;
      }
    },
    showRedirectLoading() {
      // 创建一个全局加载提示
      const loadingInstance = this.$loading({
        lock: true,
        text: '正在为您跳转页面，请稍候...',
        spinner: 'el-icon-loading',
        background: 'rgba(0, 0, 0, 0.7)',
        customClass: 'redirect-loading'
      });
      
      // 跳转完成后会自动销毁，但为了防止意外，设置一个超时关闭
      setTimeout(() => {
        loadingInstance.close();
      }, 500);
    },
    async getCaptcha() {
      this.captchaLoading = true;
      try {
        const response = await this.$axios.get('/image/code');
        
        if (response.data.status === 'success') {
          this.verifyImgUrl = response.data.image;
          this.captchaKey = response.data.code_key;
        } else {
          this.$message.error('获取验证码失败');
        }
      } catch (error) {
        console.error('获取验证码失败:', error);
        this.$message.error('获取验证码失败');
      } finally {
        this.captchaLoading = false;
      }
    },
    // 验证跳转路径是否合法（防止开放重定向）
    isValidRedirect(path) {
      // 路径必须是以/开头
      if (!path.startsWith('/')) {
        return false;
      }
      
      // 不能是登录页本身，避免循环跳转
      if (path.includes('/login')) {
        return false;
      }
      
      return true;
    }
  }
};
</script>

<style scoped>
* {
  margin: 0;
  box-sizing: border-box;
  list-style: none;
}

.background {
  background-image: url('@/assets/Login_1.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
}

.login-content {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.16);
  width: 480px;
  padding: 20px;
  border-radius: 8px;
  background-color: rgba(255, 255, 255, 0.9);
  position: relative;
  z-index: 1;
  transition: all 0.3s ease;
}

.login-content:hover {
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.2);
  transform: translateY(-2px);
}

.login-card {
  width: 100%;
}

.item {
  color: #1f8aee;
  text-align: center;
  padding-bottom: 20px;
  border-bottom: 1px solid #e0e0e0;
  margin-bottom: 20px;
  font-size: 24px;
  font-weight: 600;
  position: relative;
}

.item::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 60px;
  height: 3px;
  background: linear-gradient(90deg, #1f8aee, #3da8f5);
  border-radius: 2px;
}

.put {
  width: 100%;
  margin-bottom: 20px;
  transition: all 0.3s ease;
}

.put :deep(.el-input__inner) {
  height: 45px;
  border-radius: 6px;
  border: 1px solid #dcdfe6;
  transition: all 0.3s ease;
  font-size: 14px;
}

.put :deep(.el-input__inner):hover {
  border-color: #c0c4cc;
}

.input-focus :deep(.el-input__inner) {
  border-color: #1f8aee;
  box-shadow: 0 0 0 2px rgba(31, 138, 238, 0.2);
}

.captcha-container {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  align-items: center;
}

.captcha-input {
  flex: 1;
}

.captcha-input :deep(.el-input__inner) {
  height: 40px;
  border-radius: 6px;
  border: 1px solid #dcdfe6;
  transition: all 0.3s ease;
  font-size: 14px;
}

.input-focus.captcha-input :deep(.el-input__inner) {
  border-color: #1f8aee;
  box-shadow: 0 0 0 2px rgba(31, 138, 238, 0.2);
}

.captcha-img-wrapper {
  cursor: pointer;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid #dcdfe6;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  /* width: 150px; */
  height: 40px;
  background: #f5f5f5;
}

.captcha-img-wrapper:hover {
  border-color: #1f8aee;
  box-shadow: 0 2px 8px rgba(31, 138, 238, 0.1);
}

.captcha-img {
  height: 100%;
  width: auto;
  display: block;
}

.captcha-loading {
  font-size: 20px;
  color: #1f8aee;
  animation: spin 1s linear infinite;
}

.remember-password {
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  padding: 0 5px;
}

.checkbox-item {
  margin-right: 0;
}

.checkbox-item :deep(.el-checkbox__label) {
  font-size: 14px;
  color: #606266;
}

.checkbox-item :deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  background-color: #1f8aee;
  border-color: #1f8aee;
}

.login-tip {
  display: flex;
  align-items: center;
  font-size: 12px;
  color: #909399;
  background: #f5f7fa;
  padding: 8px 12px;
  border-radius: 6px;
  margin-bottom: 20px;
  border-left: 3px solid #1f8aee;
}

.tip-icon {
  margin-right: 6px;
  color: #1f8aee;
  font-size: 14px;
}

.login-button {
  width: 100%;
  margin-top: 10px;
}

.button {
  width: 100%;
  height: 45px;
  font-size: 16px;
  font-weight: 500;
  border-radius: 6px;
  background-color: #1f8aee;
  border-color: #1f8aee;
  transition: all 0.3s ease;
}

.button:hover {
  background-color: #0e7ae4;
  border-color: #0e7ae4;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(31, 138, 238, 0.3);
}

.button:active {
  transform: translateY(0);
  box-shadow: 0 2px 6px rgba(31, 138, 238, 0.2);
}

.button:disabled {
  background-color: #a0cfff;
  border-color: #a0cfff;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.button :deep(.el-loading-spinner .circular) {
  width: 20px;
  height: 20px;
}

.success-animation {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.95);
  z-index: 1000;
  animation: successFade 0.3s ease-out;
}

.success-icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: #1f8aee;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
  animation: scaleIn 0.5s ease-out, pulse 2s infinite;
}

.success-icon i {
  font-size: 40px;
  color: white;
}

.success-text {
  font-size: 20px;
  font-weight: 600;
  color: #1f8aee;
  text-align: center;
  animation: fadeInUp 0.5s ease-out 0.3s both;
}

/* 动画定义 */
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes successFade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes scaleIn {
  from {
    transform: scale(0);
  }
  to {
    transform: scale(1);
  }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pulse {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(31, 138, 238, 0.4);
  }
  50% {
    box-shadow: 0 0 0 20px rgba(31, 138, 238, 0);
  }
}

/* 加载动画样式优化 */
:deep(.redirect-loading .el-loading-spinner .circular) {
  width: 40px;
  height: 40px;
}

:deep(.redirect-loading .el-loading-text) {
  font-size: 16px;
  margin-top: 15px;
  color: #fff;
  font-weight: 500;
}

.success-fade-enter-active,
.success-fade-leave-active {
  transition: opacity 0.3s ease;
}

.success-fade-enter-from,
.success-fade-leave-to {
  opacity: 0;
}
</style>