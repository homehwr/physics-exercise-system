<template>
  <div class="admin-profile-container">
    <!-- 页面标题区域 -->
    <div class="page-header">
      <h1 class="page-title">个人中心</h1>
      <p class="page-subtitle">管理您的账户信息和安全设置</p>
    </div>

    <!-- 主内容区域 -->
    <div class="profile-content">
      <!-- 左侧个人信息卡片 -->
      <div class="left-section">
        <el-card class="user-info-card" shadow="hover">
          <div slot="header" class="card-header">
            <i class="el-icon-user"></i>
            <span>个人信息</span>
          </div>
          
          <!-- 加载状态 -->
          <div v-if="loading" class="loading-container">
            <el-skeleton :rows="6" animated />
          </div>
          
          <!-- 用户信息表单 -->
          <div v-else>
            <!-- 头像区域 -->
            <div class="avatar-section">
              <div class="avatar-container">
                <el-avatar 
                  :size="120" 
                  :src="userInfo.head_img || defaultAvatar"
                  class="user-avatar"
                />
                <el-upload
                  class="avatar-uploader"
                  action="/api/upload"
                  :show-file-list="false"
                  :on-success="handleAvatarSuccess"
                  :before-upload="beforeAvatarUpload"
                  :on-error="handleAvatarError"
                  :headers="uploadHeaders"
                >
                  <el-button 
                    type="primary" 
                    size="small" 
                    icon="el-icon-camera"
                    class="avatar-upload-btn"
                  >
                    更换头像
                  </el-button>
                </el-upload>
                <p class="avatar-hint">支持JPG、PNG格式，小于5MB</p>
              </div>
            </div>
            
            <!-- 用户信息表单 -->
            <el-form 
              ref="userForm" 
              :model="userInfo" 
              :rules="userRules" 
              label-width="100px"
              label-position="left"
              class="user-form"
            >
              <el-form-item label="姓名" prop="username">
                <el-input 
                  v-model="userInfo.username" 
                  placeholder="请输入姓名"
                  :disabled="true"
                >
                  <template slot="prepend">
                    <i class="el-icon-user"></i>
                  </template>
                </el-input>
              </el-form-item>
              
              <el-form-item label="账户" prop="account">
                <el-input 
                  v-model="userInfo.account" 
                  placeholder="请输入账户名"
                  :disabled="true"
                >
                  <template slot="prepend">
                    <i class="el-icon-s-custom"></i>
                  </template>
                </el-input>
              </el-form-item>
              
              <el-form-item label="邮箱" prop="email">
                <el-input 
                  v-model="userInfo.email" 
                  placeholder="请输入邮箱地址"
                >
                  <template slot="prepend">
                    <i class="el-icon-message"></i>
                  </template>
                </el-input>
              </el-form-item>
              
              <el-form-item label="手机号" prop="phone">
                <el-input 
                  v-model="userInfo.phone" 
                  placeholder="请输入手机号"
                >
                  <template slot="prepend">
                    <i class="el-icon-phone"></i>
                  </template>
                </el-input>
              </el-form-item>
              
              <el-form-item label="性别" prop="gender">
                <el-radio-group v-model="userInfo.gender">
                  <el-radio label="男">男</el-radio>
                  <el-radio label="女">女</el-radio>
                </el-radio-group>
              </el-form-item>
              
              <el-form-item label="身份" prop="duty">
                <el-input 
                  v-model="userInfo.duty" 
                  placeholder="身份"
                  :disabled="true"
                >
                  <template slot="prepend">
                    <i class="el-icon-s-operation"></i>
                  </template>
                </el-input>
              </el-form-item>
              
              <el-form-item>
                <el-button 
                  type="primary" 
                  @click="saveUserInfo"
                  :loading="saving"
                  class="save-btn"
                >
                  保存个人信息
                </el-button>
              </el-form-item>
            </el-form>
          </div>
        </el-card>
      </div>
      
      <!-- 右侧安全设置卡片 -->
      <div class="right-section">
        <el-card class="security-card" shadow="hover">
          <div slot="header" class="card-header">
            <i class="el-icon-lock"></i>
            <span>安全设置</span>
          </div>
          
          <div class="security-content">
            <!-- 修改密码 -->
            <div class="password-change-section">
              <h3 class="section-title">
                <i class="el-icon-key"></i>
                修改密码
              </h3>
              
              <el-form 
                ref="passwordForm" 
                :model="passwordForm" 
                :rules="passwordRules" 
                label-width="120px"
                label-position="left"
              >
                <el-form-item label="当前密码" prop="oldPassword">
                  <el-input 
                    v-model="passwordForm.oldPassword" 
                    placeholder="请输入当前密码"
                    type="password"
                    show-password
                  >
                    <template slot="prepend">
                      <i class="el-icon-lock"></i>
                    </template>
                  </el-input>
                </el-form-item>
                
                <el-form-item label="新密码" prop="newPassword">
                  <el-input 
                    v-model="passwordForm.newPassword" 
                    placeholder="请输入新密码"
                    type="password"
                    show-password
                  >
                    <template slot="prepend">
                      <i class="el-icon-lock"></i>
                    </template>
                  </el-input>
                  <div class="password-tips">
                    <p>密码要求：</p>
                    <ul>
                      <li>长度在6-20个字符之间</li>
                      <li>必须包含字母和数字</li>
                      <li>可以使用特殊字符（如@、#、$等）</li>
                    </ul>
                  </div>
                </el-form-item>
                
                <el-form-item label="确认新密码" prop="confirmPassword">
                  <el-input 
                    v-model="passwordForm.confirmPassword" 
                    placeholder="请再次输入新密码"
                    type="password"
                    show-password
                  >
                    <template slot="prepend">
                      <i class="el-icon-lock"></i>
                    </template>
                  </el-input>
                </el-form-item>
                
                <!-- 密码强度指示器 -->
                <div class="password-strength">
                  <p>密码强度：</p>
                  <div class="strength-bar" :class="strengthClass"></div>
                  <span class="strength-text">{{ strengthText }}</span>
                </div>
                
                <el-form-item>
                  <el-button 
                    type="primary" 
                    @click="changePassword"
                    :loading="passwordChanging"
                    class="change-password-btn"
                  >
                    修改密码
                  </el-button>
                </el-form-item>
              </el-form>
            </div>
            
            <!-- 安全提示 -->
            <el-alert
              title="安全提示"
              type="warning"
              :closable="false"
              class="security-alert"
            >
              <ul>
                <li>请定期修改密码，确保账户安全</li>
                <li>不要使用过于简单的密码，如"123456"等</li>
                <li>建议使用包含字母、数字和特殊字符的复杂密码</li>
                <li>请勿在公共设备上保存密码</li>
              </ul>
            </el-alert>
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AdminProfile',
  data() {
    // 确认密码验证
    const validateConfirmPassword = (rule, value, callback) => {
      if (value === '') {
        callback(new Error('请再次输入密码'));
      } else if (value !== this.passwordForm.newPassword) {
        callback(new Error('两次输入密码不一致!'));
      } else {
        callback();
      }
    };
    
    // 密码强度验证
    const validatePassword = (rule, value, callback) => {
      if (value === '') {
        callback(new Error('请输入新密码'));
      } else if (value.length < 6 || value.length > 20) {
        callback(new Error('密码长度在6-20个字符之间'));
      } else if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
        callback(new Error('密码必须包含字母和数字'));
      } else {
        callback();
      }
    };
    
    return {
      loading: false,
      saving: false,
      passwordChanging: false,
      defaultAvatar: 'https://fanryes-00.oss-cn-shenzhen.aliyuncs.com/prod/SDB/UploadFiles/2025-04-11/20250411103839344.jpeg',
      uploadHeaders: {
        // 如果有token验证，这里可以添加
        // 'Authorization': 'Bearer ' + localStorage.getItem('token')
      },
      userInfo: {},
      passwordForm: {
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      },
      userRules: {
        email: [
          { required: true, message: '请输入邮箱地址', trigger: 'blur' },
          { type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] }
        ],
        phone: [
          { required: true, message: '请输入手机号', trigger: 'blur' },
          { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: ['blur', 'change'] }
        ]
      },
      passwordRules: {
        oldPassword: [
          { required: true, message: '请输入当前密码', trigger: 'blur' }
        ],
        newPassword: [
          { required: true, validator: validatePassword, trigger: 'blur' }
        ],
        confirmPassword: [
          { required: true, validator: validateConfirmPassword, trigger: 'blur' }
        ]
      }
    };
  },
  computed: {
    // 密码强度计算
    passwordStrength() {
      if (!this.passwordForm.newPassword) return 0;
      
      let strength = 0;
      const length = this.passwordForm.newPassword.length;
      
      // 长度评分
      if (length >= 8) strength += 1;
      if (length >= 12) strength += 1;
      
      // 包含数字
      if (/\d/.test(this.passwordForm.newPassword)) strength += 1;
      
      // 包含小写字母
      if (/[a-z]/.test(this.passwordForm.newPassword)) strength += 1;
      
      // 包含大写字母
      if (/[A-Z]/.test(this.passwordForm.newPassword)) strength += 1;
      
      // 包含特殊字符
      if (/[^a-zA-Z0-9]/.test(this.passwordForm.newPassword)) strength += 1;
      
      return strength;
    },
    
    // 密码强度文本
    strengthText() {
      const strength = this.passwordStrength;
      if (strength === 0) return '无';
      if (strength <= 2) return '弱';
      if (strength <= 4) return '中等';
      return '强';
    },
    
    // 密码强度样式
    strengthClass() {
      const strength = this.passwordStrength;
      if (strength === 0) return '';
      if (strength <= 2) return 'weak';
      if (strength <= 4) return 'medium';
      return 'strong';
    }
  },
  mounted() {
    this.loadUserInfo();
  },
  methods: {
    // 加载用户信息
    loadUserInfo() {
      this.loading = true;
      // 从Vuex获取用户信息
      const user = this.$store.state.User;
      this.userInfo = user;
      this.loading = false;
      if (this.userInfo.duty == '1'){
        this.userInfo.duty = "老师";
      } else {
        this.userInfo.duty = "学生";
      }
    },
    
    // 上传前验证
    beforeAvatarUpload(file) {
      const isImage = /^image\/(jpeg|png|gif|webp)$/.test(file.type);
      const isLt5M = file.size / 1024 / 1024 < 5;
      
      if (!isImage) {
        this.$message.error('只能上传图片文件!');
        return false;
      }
      if (!isLt5M) {
        this.$message.error('图片大小不能超过5MB!');
        return false;
      }
      return true;
    },
    
    // 上传成功
    handleAvatarSuccess(res, file) {
      if (res && res.url) {
        this.userInfo.head_img = res.url;
        this.$message.success('头像上传成功');
        
        // 更新Vuex中的用户头像
        if (this.$store && this.$store.commit) {
          this.$store.commit('UPDATE_USER_INFO', {
            head_img: res.url
          });
        }
        
        // 调用API更新用户头像URL
        this.updateAvatarUrl(res.url);
      } else {
        this.$message.error('头像上传失败，请重试');
      }
    },
    
    // 上传失败
    handleAvatarError(err) {
      console.error('头像上传失败:', err);
      this.$message.error('头像上传失败，请重试');
    },
    
    // 更新后端用户头像URL
    updateAvatarUrl(avatarUrl) {
      // 这里调用API更新用户头像
      // 示例：
      // this.$axios.put(`/user/updateAvatar?uid=${this.$store.state.User.uid}`, {
      //   head_img: avatarUrl
      // })
      // .then(() => {
      //   console.log('用户头像URL更新成功');
      // })
      // .catch(error => {
      //   console.error('更新头像URL失败:', error);
      // });
    },
    
    // 保存个人信息
    saveUserInfo() {
      this.$refs.userForm.validate((valid) => {
        if (valid) {
          this.saving = true;
          
          // 转换性别格式
          const genderValue = this.userInfo.gender === '男' ? '1' : '2';
          
          // 准备要保存的用户信息
          const userData = {
            gender: genderValue,
            email: this.userInfo.email,
            phone: this.userInfo.phone
          };
          // 实际API调用
          this.$axios.put(`/user/updateUserInfo?uid=${this.$store.state.User.uid}`, userData, {
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem("token")}`
            }
          })
            .then(() => {
              // 更新Vuex
              this.$store.commit('UPDATE_USER_INFO', {
                gender: this.userInfo.gender,
                email: this.userInfo.email,
                phone: this.userInfo.phone
              });
              this.saving = false;
            })
            .catch(err => {
              this.$message.error('更新失败: ' + (err.message || '未知错误'));
              this.saving = false;
            });
          
          // 模拟成功
          this.$message.success('个人信息更新成功');
          this.saving = false;
        } else {
          this.$message.warning('请填写正确的信息');
          return false;
        }
      });
    },
    
    // 修改密码
    changePassword() {
      this.$refs.passwordForm.validate((valid) => {
        if (valid) {
          this.passwordChanging = true;
          
          // 实际API调用
          this.$axios.post(`/user/setPassword?uid=${this.$store.state.User.uid}`, {
            oldPassword: this.passwordForm.oldPassword,
            newPassword: this.passwordForm.newPassword
          })
          .then(() => {
            this.$message.success('密码修改成功');
            this.resetPasswordForm();
            this.passwordChanging = false;
          })
          .catch(error => {
            this.$message.error('修改密码失败: ' + (error.response?.data?.message || '未知错误'));
            this.passwordChanging = false;
          });
        } else {
          this.$message.warning('请填写正确的密码信息');
          return false;
        }
      });
    },
    
    // 重置密码表单
    resetPasswordForm() {
      this.passwordForm = {
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      };
      this.$refs.passwordForm.clearValidate();
    }
  }
};
</script>

<style scoped>
.admin-profile-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #e4edf9 100%);
  padding: 20px;
}

/* 页面标题 */
.page-header {
  margin-bottom: 30px;
  padding: 20px 0;
}

.page-title {
  font-size: 28px;
  font-weight: 600;
  color: #2c3e50;
  margin: 0 0 8px 0;
}

.page-subtitle {
  font-size: 16px;
  color: #7f8c8d;
  margin: 0;
}

/* 主内容区域 */
.profile-content {
  display: flex;
  gap: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

.left-section {
  flex: 1;
  min-width: 0; /* 防止flex元素溢出 */
}

.right-section {
  flex: 1;
  min-width: 0; /* 防止flex元素溢出 */
}

/* 卡片样式 */
.user-info-card, .security-card {
  border-radius: 12px;
  border: none;
  transition: all 0.3s ease;
}

.user-info-card:hover, .security-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1) !important;
}

.card-header {
  display: flex;
  align-items: center;
  font-size: 18px;
  font-weight: 600;
  color: #2c3e50;
}

.card-header i {
  margin-right: 10px;
  font-size: 20px;
  color: #3498db;
}

/* 头像区域 */
.avatar-section {
  display: flex;
  justify-content: center;
  margin-bottom: 30px;
  padding: 20px 0;
  border-bottom: 1px solid #eee;
}

.avatar-container {
  text-align: center;
}

.user-avatar {
  border: 4px solid #e4edf9;
  box-shadow: 0 4px 15px rgba(52, 152, 219, 0.2);
  margin-bottom: 15px;
}

.avatar-upload-btn {
  margin-bottom: 8px;
  background: linear-gradient(135deg, #3498db, #2ecc71);
  border: none;
  border-radius: 20px;
  padding: 8px 20px;
}

.avatar-hint {
  font-size: 12px;
  color: #95a5a6;
  margin: 0;
}

/* 用户信息表单 */
.user-form {
  padding-top: 10px;
}

.save-btn {
  width: 100%;
  height: 45px;
  background: linear-gradient(135deg, #3498db, #2ecc71);
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  margin-top: 10px;
}

/* 安全设置 */
.security-content {
  padding: 10px 0;
}

.section-title {
  display: flex;
  align-items: center;
  font-size: 18px;
  color: #2c3e50;
  margin: 0 0 20px 0;
  padding-bottom: 10px;
  border-bottom: 1px solid #eee;
}

.section-title i {
  margin-right: 8px;
  color: #3498db;
}

.password-tips {
  background-color: #f8f9fa;
  border-radius: 6px;
  padding: 12px 15px;
  margin-top: 10px;
  font-size: 13px;
  color: #7f8c8d;
}

.password-tips p {
  font-weight: 600;
  margin: 0 0 5px 0;
  color: #5a6c7d;
}

.password-tips ul {
  margin: 0;
  padding-left: 20px;
}

/* 密码强度指示器 */
.password-strength {
  margin: 20px 0 25px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.password-strength p {
  font-weight: 600;
  margin: 0 0 10px 0;
  color: #5a6c7d;
}

.strength-bar {
  height: 8px;
  border-radius: 4px;
  background: #e0e0e0;
  margin-bottom: 8px;
  position: relative;
  overflow: hidden;
}

.strength-bar::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: 0;
  transition: width 0.5s ease, background-color 0.5s ease;
}

.strength-bar.weak::after {
  width: 30%;
  background: #e74c3c;
}

.strength-bar.medium::after {
  width: 60%;
  background: #f39c12;
}

.strength-bar.strong::after {
  width: 100%;
  background: #2ecc71;
}

.strength-text {
  font-size: 14px;
  font-weight: 600;
  display: block;
  text-align: right;
}

/* 修改密码按钮 */
.change-password-btn {
  width: 100%;
  height: 45px;
  background: linear-gradient(135deg, #e74c3c, #e67e22);
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  margin-top: 10px;
}

/* 安全提示 */
.security-alert {
  margin-top: 30px;
  border-radius: 8px;
}

.security-alert ul {
  margin: 8px 0 0 0;
  padding-left: 20px;
}

.security-alert li {
  margin-bottom: 5px;
  font-size: 13px;
}

/* 加载状态 */
.loading-container {
  padding: 20px 0;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .profile-content {
    flex-direction: column;
  }
  
  .left-section, .right-section {
    width: 100%;
  }
}

@media (max-width: 768px) {
  .admin-profile-container {
    padding: 15px;
  }
  
  .page-title {
    font-size: 24px;
  }
  
  .page-subtitle {
    font-size: 14px;
  }
}
</style>