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
                  :src="displayUserInfo.head_img || defaultAvatar"
                  class="user-avatar"
                />
                <el-upload
                  class="avatar-uploader"
                  :action="uploadAction"
                  :show-file-list="false"
                  :on-success="handleAvatarSuccess"
                  :before-upload="beforeAvatarUpload"
                  :on-error="handleAvatarError"
                  :headers="uploadHeaders"
                  :data="uploadData"
                >
                  <el-button 
                    type="primary" 
                    size="small" 
                    icon="el-icon-camera"
                    class="avatar-upload-btn"
                    :loading="uploading"
                  >
                    {{ uploading ? '上传中...' : '更换头像' }}
                  </el-button>
                </el-upload>
                <p class="avatar-hint">支持JPG、PNG、GIF、WEBP格式，小于5MB</p>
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
                  @blur="validateEmail"
                >
                  <template slot="prepend">
                    <i class="el-icon-message"></i>
                  </template>
                </el-input>
                <div v-if="emailError" class="field-error">{{ emailError }}</div>
              </el-form-item>
              
              <el-form-item label="手机号" prop="phone">
                <el-input 
                  v-model="userInfo.phone" 
                  placeholder="请输入手机号"
                  @blur="validatePhone"
                >
                  <template slot="prepend">
                    <i class="el-icon-phone"></i>
                  </template>
                </el-input>
                <div v-if="phoneError" class="field-error">{{ phoneError }}</div>
              </el-form-item>
              
              <el-form-item label="性别" prop="gender">
                <el-radio-group v-model="userInfo.gender">
                  <el-radio :label="1">男</el-radio>
                  <el-radio :label="2">女</el-radio>
                </el-radio-group>
              </el-form-item>
              
              <el-form-item label="身份" prop="duty">
                <el-input 
                  :value="displayRole" 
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
                    @input="checkPasswordStrength"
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
                <div class="password-strength" v-if="passwordForm.newPassword">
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
      } else {
        callback();
      }
    };
    
    return {
      loading: false,
      saving: false,
      passwordChanging: false,
      uploading: false,
      defaultAvatar: 'https://fanryes-00.oss-cn-shenzhen.aliyuncs.com/prod/SDB/UploadFiles/2025-04-11/20250411103839344.jpeg',
      // 头像上传相关
      uploadHeaders: {
        'Authorization': 'Bearer ' + (localStorage.getItem('token') || '')
      },
      uploadData: {},
      uploadAction: '',
      
      // 用户信息
      userInfo: {
        uid: 0,
        username: '',
        account: '',
        email: '',
        phone: '',
        gender: 1,
        duty: 0,
        head_img: ''
      },
      
      // 表单验证错误
      emailError: '',
      phoneError: '',
      
      passwordForm: {
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      },
      userRules: {
        email: [
          { required: true, message: '请输入邮箱地址', trigger: 'blur' }
        ],
        phone: [
          { required: true, message: '请输入手机号', trigger: 'blur' }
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
    // 计算属性：显示角色文字，但不修改原始数据
    displayRole() {
      const roles = {
        0: '普通学生',
        1: '老师', 
        2: '管理员'
      };
      return roles[this.userInfo.duty] || '未知';
    },
    
    // 计算属性：用于显示的性别文字
    displayGender() {
      return this.userInfo.gender === 1 ? '男' : '女';
    },
    
    // 计算属性：用于显示的用户信息（不修改原始数据）
    displayUserInfo() {
      return {
        ...this.userInfo,
        duty: this.displayRole,
        gender: this.displayGender
      };
    },
    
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
  created() {
    // 设置上传地址
    this.uploadAction = `${this.$webUrl || ''}/upload/image`;
  },
  mounted() {
    this.loadUserInfo();
  },
  methods: {
    // 加载用户信息
    loadUserInfo() {
      this.loading = true;
      
      // 从Vuex获取用户信息，但不直接修改store
      const user = this.$store.state.User;
      
      // 复制用户信息，避免直接修改store
      this.userInfo = {
        uid: user.uid || 0,
        username: user.username || '',
        account: user.account || '',
        email: user.email || '',
        phone: user.phone || '',
        gender: user.gender || 1, // 保持数字格式
        duty: user.duty || 0, // 保持数字格式
        head_img: user.head_img || ''
      };
      
      this.loading = false;
    },
    
    // 验证邮箱格式
    validateEmail() {
      const email = this.userInfo.email;
      if (email && !this.isValidEmail(email)) {
        this.emailError = '邮箱格式不正确';
        return false;
      }
      this.emailError = '';
      return true;
    },
    
    // 验证手机号格式
    validatePhone() {
      const phone = this.userInfo.phone;
      if (phone && !this.isValidPhone(phone)) {
        this.phoneError = '手机号格式不正确';
        return false;
      }
      this.phoneError = '';
      return true;
    },
    
    // 邮箱验证函数
    isValidEmail(email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(email);
    },
    
    // 手机号验证函数
    isValidPhone(phone) {
      const phoneRegex = /^1[3-9]\d{9}$/;
      return phoneRegex.test(phone);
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
      
      this.uploading = true;
      return true;
    },
    
    // 上传成功
    handleAvatarSuccess(res, file) {
      this.uploading = false;
      
      if (res && res.url) {
        const avatarUrl = res.url;
        
        // 更新本地状态
        this.userInfo.head_img = avatarUrl;
        
        this.$message.success('头像上传成功');
        
        // 调用API更新用户头像URL
        this.updateAvatarUrl(avatarUrl);
      } else {
        this.$message.error('头像上传失败，请重试');
      }
    },
    
    // 上传失败
    handleAvatarError(err) {
      this.uploading = false;
      console.error('头像上传失败:', err);
      this.$message.error('头像上传失败，请重试');
    },
    
    // 更新后端用户头像URL
    async updateAvatarUrl(avatarUrl) {
      try {
        const token = localStorage.getItem('token');
        await this.$axios.put(`/user/updateAvatar?uid=${this.userInfo.uid}`, {
          head_img: avatarUrl
        }, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        // 更新Vuex中的用户头像（但不修改duty）
        this.$store.commit('UPDATE_USER_INFO', {
          head_img: avatarUrl
        });
        
        this.$message.success('头像更新成功');
      } catch (error) {
        console.error('更新头像URL失败:', error);
        this.$message.error('头像保存失败，请重试');
      }
    },
    
    // 保存个人信息
    async saveUserInfo() {
      // 验证表单
      if (!this.validateEmail() || !this.validatePhone()) {
        this.$message.warning('请检查填写的信息');
        return;
      }
      
      this.saving = true;
      
      try {
        const token = localStorage.getItem('token');
        
        // 准备要保存的用户信息
        const userData = {
          gender: this.userInfo.gender.toString(),
          email: this.userInfo.email || '',
          phone: this.userInfo.phone || ''
        };
        
        // 根据当前用户的角色选择接口
        let updateUrl = `/user/updateUserInfo?uid=${this.userInfo.uid}`;
        
        const response = await this.$axios.put(updateUrl, userData, {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.status === 200) {
          // 更新Vuex（不修改duty字段）
          this.$store.commit('UPDATE_USER_INFO', {
            gender: this.userInfo.gender,
            email: this.userInfo.email,
            phone: this.userInfo.phone
          });
          
          this.$message.success('个人信息更新成功');
        }
      } catch (error) {
        console.error('更新失败:', error);
        if (error.response?.status === 403) {
          this.$message.error('权限不足: ' + (error.response.data?.error || ''));
        } else if (error.response?.status === 400) {
          this.$message.error('请求参数错误: ' + (error.response.data?.error || ''));
        } else if (error.response?.status === 404) {
          this.$message.error('用户不存在');
        } else {
          this.$message.error('更新失败: ' + (error.message || '未知错误'));
        }
      } finally {
        this.saving = false;
      }
    },
    
    // 修改密码
    async changePassword() {
      try {
        await this.$refs.passwordForm.validate();
        
        this.passwordChanging = true;
        
        const token = localStorage.getItem('token');
        
        // 准备密码数据
        const passwordData = {
          oldPassword: this.passwordForm.oldPassword,
          newPassword: this.passwordForm.newPassword
        };
        
        // 使用setPassword接口
        const response = await this.$axios.post(`/user/setPassword?uid=${this.userInfo.uid}`, passwordData, {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.status === 200) {
          this.$message.success('密码修改成功');
          this.resetPasswordForm();
          
          // 提示重新登录
          this.$confirm('密码修改成功，建议重新登录以生效', '提示', {
            confirmButtonText: '重新登录',
            cancelButtonText: '稍后',
            type: 'warning'
          }).then(() => {
            localStorage.removeItem('token');
            this.$router.push('/login');
          }).catch(() => {
            // 用户选择稍后
          });
        }
      } catch (error) {
        console.error('修改密码失败:', error);
        
        if (error.message === '取消') {
          return;
        }
        
        if (error.response?.status === 400) {
          this.$message.error('修改失败: ' + (error.response.data?.message || '原密码错误'));
        } else if (error.response?.status === 401) {
          this.$message.error('认证失败，请重新登录');
        } else {
          this.$message.error('修改密码失败: ' + (error.message || '未知错误'));
        }
      } finally {
        this.passwordChanging = false;
      }
    },
    
    // 检查密码强度
    checkPasswordStrength() {
      // 这个函数会在密码输入时被调用
      // 我们已经在计算属性中实时计算强度
    },
    
    // 重置密码表单
    resetPasswordForm() {
      this.passwordForm = {
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      };
      if (this.$refs.passwordForm) {
        this.$refs.passwordForm.clearValidate();
      }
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
  min-width: 0;
}

.right-section {
  flex: 1;
  min-width: 0;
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

/* 表单错误提示 */
.field-error {
  color: #f56c6c;
  font-size: 12px;
  margin-top: 5px;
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