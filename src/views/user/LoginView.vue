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
            ></el-input>
          </div>

          <div class="password">
            <el-input
              prefix-icon="el-icon-lock"
              placeholder="请输入密码"
              v-model="userInfo.password"
              show-password
              class="put"
            ></el-input>
          </div>

          <div class="captcha-container">
            <el-input
              prefix-icon="el-icon-user"
              placeholder="请输入验证码"
              v-model="userInfo.code"
              class="captcha-input"
            ></el-input>
            <img
              :src="verifyImgUrl"
              @click="getCaptcha"
              height="38px"
              class="captcha-img"
            />
          </div>

          <div class="remember-password">
            <el-checkbox v-model="rememberPwd">记住密码</el-checkbox>

            <el-checkbox v-model="remember" class="checked">下次自动登录</el-checkbox>
          </div>

          <div class="login-button">
            <el-button
              type="primary"
              class="button"
              @click="login"
              @keyup.enter="keyDown"
            >登录</el-button>
          </div>
        </div>
      </div>
    </div>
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
      captchaKey: ''
    };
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
              router.push('/manage');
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

          this.$message.success(`登录成功！欢迎 ${data.username}`);
          
          // 获取登录前的页面路径，从URL参数中获取
          const query = this.$route.query;
          let redirectPath = query.returnUrl || query.redirect;
          
          // 解码路径（在拦截器中用encodeURIComponent编码了）
          if (redirectPath) {
            try {
              redirectPath = decodeURIComponent(redirectPath);
            } catch (e) {
              console.error('路径解码失败:', e);
            }
          }
          
          // 如果没获取到跳转路径，根据用户权限跳转到不同页面
          if (!redirectPath) {
            if (data.duty == 1){
              router.push('/manage');
            } else if (data.duty == 0){
              router.push('/');
            }
          } else {
            // 安全检查：确保跳转路径是站内路径
            // 避免开放重定向风险
            if (this.isValidRedirect(redirectPath)) {
              router.push(redirectPath);
            } else {
              // 如果路径不合法，跳转到默认页面
              if (data.duty == 1){
                router.push('/manage');
              } else if (data.duty == 0){
                router.push('/');
              }
            }
          }
        }
      } catch (error) {
        console.error('登录失败:', error);
        this.$message.error('登录失败，请稍后再试');
      }
    },
    async getCaptcha() {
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
  },
  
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
}

.login-content {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.16);
  width: 480px;
  padding: 20px;
  border-radius: 8px;
  background-color: rgba(255, 255, 255, 0.9);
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
}

.put {
  width: 100%;
  margin-bottom: 15px;
}

.captcha-container {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.captcha-input {
  flex: 1;
}

.captcha-img {
  cursor: pointer;
  border-radius: 4px;
}

.remember-password {
  margin-bottom: 20px;
}

.login-button {
  width: 100%;
}

.button {
  width: 100%;
  height: 40px;
  font-size: 16px;
}

.checked {
  margin: 0 66px;
}
</style>