<template>
  <div class="user-list-container">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2 class="page-title">用户管理</h2>
      <div class="header-actions">
        <el-button 
          v-if="currentUser.duty === 1 || currentUser.duty === 2" 
          type="primary" 
          icon="el-icon-plus" 
          @click="addUser"
        >
          添加用户
        </el-button>
        <el-button 
          v-if="currentUser.duty === 1 || currentUser.duty === 2" 
          type="success" 
          icon="el-icon-upload2" 
          @click="importUsers"
        >
          批量导入
        </el-button>
      </div>
    </div>
    
    <!-- 搜索和筛选区域 -->
    <div class="filter-section">
      <el-card shadow="hover">
        <div class="filter-content">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索姓名、账号或班级"
            prefix-icon="el-icon-search"
            clearable
            @clear="handleSearch"
            @keyup.enter.native="handleSearch"
            style="width: 300px; margin-right: 15px;"
          ></el-input>
          
          <el-select v-model="filterRole" placeholder="所有角色" clearable style="width: 120px; margin-right: 15px;">
            <el-option label="普通学生" :value="0"></el-option>
            <el-option v-if="currentUser.duty === 2" label="老师" :value="1"></el-option>
            <el-option v-if="currentUser.duty === 2" label="管理员" :value="2"></el-option>
          </el-select>
          
          <el-select v-model="filterGrade" placeholder="所有年级" clearable style="width: 120px; margin-right: 15px;">
            <el-option v-for="grade in gradeOptions" :key="grade" :label="grade" :value="grade"></el-option>
          </el-select>
          
          <el-button type="primary" icon="el-icon-search" @click="handleSearch">搜索</el-button>
          <el-button icon="el-icon-refresh" @click="resetFilters">重置</el-button>
        </div>
      </el-card>
    </div>
    
    <!-- 用户列表 -->
    <div class="user-list-section">
      <el-card shadow="hover">
        <el-table
          :data="filteredUsers"
          v-loading="loading"
          style="width: 100%"
          stripe
          :header-cell-style="{background: '#f5f7fa', color: '#606266'}"
        >
        <el-table-column type="index" width="70" label="序号" align="center"></el-table-column>
          <el-table-column label="用户信息" width="190">
            <template slot-scope="scope">
              <div class="user-info-cell">
                <div class="user-avatar">
                  <img v-if="scope.row.head_img" :src="scope.row.head_img" alt="头像">
                  <div v-else class="avatar-placeholder">
                    <i class="el-icon-user-solid"></i>
                  </div>
                </div>
                <div class="user-details">
                  <div class="username">{{ scope.row.username }}</div>
                  <div class="account">{{ scope.row.account }}</div>
                </div>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column prop="grade" label="年级" width="100"></el-table-column>
          
          <el-table-column prop="real_class" label="班级" width="180"></el-table-column>
          
          <!-- 修复的性别显示列 -->
          <el-table-column label="性别" width="80">
            <template slot-scope="scope">
              <el-tag 
                :type="getGenderTagType(scope.row.gender)" 
                size="small"
              >
                {{ getGenderDisplay(scope.row) }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column label="角色" width="120">
            <template slot-scope="scope">
              <el-tag :type="getRoleTagType(scope.row.duty)" size="small">
                {{ getRoleName(scope.row.duty) }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column prop="phone" label="联系电话" width="150"></el-table-column>
          
          <el-table-column prop="email" label="邮箱" width="200"></el-table-column>
          
          <el-table-column label="操作" :width="operate_width" fixed="right">
            <template slot-scope="scope">
              <el-button
                v-if="canResetPassword(scope.row)"
                type="success"
                icon="el-icon-refresh"
                size="mini"
                @click="resetUserPwd(scope.row)"
              >重置密码</el-button>
              
              <el-button
                v-if="canEditUser(scope.row)"
                type="primary"
                icon="el-icon-edit"
                size="mini"
                @click="editUser(scope.row)"
              >编辑</el-button>
              
              <el-button
                v-if="canDeleteUser(scope.row)"
                type="danger"
                icon="el-icon-delete"
                size="mini"
                @click="deleteUser(scope.row)"
              >删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        
        <!-- 分页组件 -->
        <div class="pagination-container">
          <el-pagination
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
            :current-page="currentPage"
            :page-sizes="[10, 20, 30, 50]"
            :page-size="pageSize"
            layout="total, sizes, prev, pager, next, jumper"
            :total="totalUsers"
          ></el-pagination>
        </div>
      </el-card>
    </div>
    
    <!-- 添加/编辑用户对话框 -->
    <el-dialog
      :title="dialogTitle"
      :visible.sync="dialogVisible"
      width="600px"
      :close-on-click-modal="false"
      @closed="handleDialogClosed"
    >
      <el-form 
        :model="userForm" 
        ref="userForm" 
        label-width="100px" 
        :rules="isAddMode ? formRules : editFormRules"
        :key="dialogKey"
      >
        <el-form-item label="姓名" prop="username">
          <el-input v-model="userForm.username" placeholder="请输入姓名"></el-input>
        </el-form-item>
        
        <el-form-item label="账号" prop="account">
          <el-input 
            v-model="userForm.account" 
            placeholder="请输入账号" 
            :disabled="!isAddMode"
          ></el-input>
        </el-form-item>
        
        <el-form-item v-if="isAddMode" label="密码" prop="password">
          <el-input 
            v-model="userForm.password" 
            type="password" 
            placeholder="请输入密码" 
            show-password
          ></el-input>
        </el-form-item>
        
        <el-form-item label="年级" prop="grade" v-if="userForm.duty == 0">
        <el-select 
          v-model="userForm.grade" 
          placeholder="请选择年级"
          clearable
        >
          <el-option label="未选择年级" value=""></el-option>
          <el-option 
            v-for="grade in gradeOptions" 
            :key="grade" 
            :label="grade" 
            :value="grade"
          >
            <span style="float: left">{{ grade }}</span>
            <span v-if="grade === '2026'" style="float: right; color: #8492a6; font-size: 13px">当前年级</span>
          </el-option>
        </el-select>
        </el-form-item>
        
        <el-form-item label="班级" prop="real_class">
          <el-input v-model="userForm.real_class" placeholder="请输入班级"></el-input>
        </el-form-item>
        
        <el-form-item label="性别" prop="gender">
          <el-radio-group v-model="userForm.gender">
            <el-radio :label="1">男</el-radio>
            <el-radio :label="2">女</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item 
          v-if="currentUser.duty === 2 || isAddMode" 
          label="角色" 
          prop="duty"
        >
          <el-select 
            v-model="userForm.duty" 
            placeholder="请选择角色" 
            :disabled="!isAddMode && currentUser.duty === 1"
          >
            <el-option label="普通学生" :value="0"></el-option>
            <el-option label="老师" :value="1"></el-option>
            <el-option v-if="currentUser.duty === 2" label="管理员" :value="2"></el-option>
          </el-select>
        </el-form-item>
        
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="userForm.phone" placeholder="请输入联系电话"></el-input>
        </el-form-item>
        
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="userForm.email" placeholder="请输入邮箱"></el-input>
        </el-form-item>
      </el-form>
      
      <span slot="footer" class="dialog-footer">
        <el-button @click="dialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitUserForm" :loading="submitting">确 定</el-button>
      </span>
    </el-dialog>
    
    <!-- 批量导入对话框 -->
    <el-dialog
      title="批量导入用户"
      :visible.sync="importDialogVisible"
      width="520px"
      :close-on-click-modal="false"
    >
      <div class="import-guide">
        <h4>导入说明：</h4>
        <p>1. 请下载Excel模板，按格式填写数据</p>
        <p>2. 文件应为.xlsx格式，最大5MB</p>
        <p>3. 必填字段：姓名、账号（学号）、年级（四位数）、班级、性别，请勿改变表头列</p>
        <p>4. 角色：学生、老师、管理员（老师只能导入学生）</p>
        <br>
        <p>导入成功之后密码默认为初始密码，格式：姓名首字母大写@账号</p>
        <p>例如：李四，学号123456，初始密码是LS@123456，后续可主动修改密码</p>
        
        <div class="template-download">
          <el-button type="text" @click="downloadTemplate">下载Excel模板</el-button>
        </div>
        
        <el-upload
          class="upload-demo"
          drag
          action="#"
          :auto-upload="false"
          :on-change="handleFileChange"
          :before-upload="beforeUpload"
          :show-file-list="false"
          :accept="'.xlsx,.xls'"
        >
          <i class="el-icon-upload"></i>
          <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
          <div class="el-upload__tip" slot="tip">只能上传Excel文件，且不超过5MB</div>
        </el-upload>
        
        <div v-if="uploadFile" class="upload-info">
          <p>已选择文件：{{ uploadFile.name }}</p>
          <p>文件大小：{{ (uploadFile.size / 1024).toFixed(2) }} KB</p>
        </div>

        <!-- 导入结果 -->
        <div v-if="importResult" class="import-result">
          <el-alert
            :type="importResult.failed_count > 0 ? 'warning' : 'success'"
            :closable="false"
            :title="`导入完成：成功 ${importResult.success_count} 个，失败 ${importResult.failed_count} 个`"
          />
          <ul v-if="importResult.failed_items && importResult.failed_items.length" class="import-failed-list">
            <li v-for="(item, index) in importResult.failed_items" :key="index">
              第 {{ item.row }} 行{{ item.account ? `（${item.account}）` : '' }}：{{ item.reason }}
            </li>
          </ul>
          <p v-if="importResult.has_more" class="import-failed-more">
            仅显示前 10 条失败记录
          </p>
        </div>
      </div>
      
      <span slot="footer" class="dialog-footer">
        <el-button @click="importDialogVisible = false">取 消</el-button>
        <el-button 
          type="primary" 
          @click="handleImport" 
          :disabled="!uploadFile"
          :loading="importing"
        >
          开始导入
        </el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import * as XLSX from 'xlsx';

export default {
  name: 'UserList',
  data() {
    return {
      loading: false,
      submitting: false,
      importing: false,
      currentUser: {
        uid: 0,
        duty: 0,
        username: ''
      },
      users: [],
      filteredUsers: [],
      searchKeyword: '',
      filterRole: null,
      filterGrade: null,
      gradeOptions: [],
      currentPage: 1,
      pageSize: 10,
      totalUsers: 0,
      
      // 对话框相关
      dialogVisible: false,
      isAddMode: true,
      dialogTitle: '添加用户',
      dialogKey: 0,
      userForm: {
        uid: null,
        username: '',
        account: '',
        password: '',
        grade: '',
        real_class: '',
        gender: 1,
        duty: 0,
        phone: '',
        email: ''
      },
      formRules: {
        username: [
          { required: true, message: '请输入姓名', trigger: 'blur' },
          { min: 2, max: 10, message: '长度在 2 到 10 个字符', trigger: 'blur' }
        ],
        account: [
          { required: true, message: '请输入账号', trigger: 'blur' },
          { min: 4, max: 12, message: '长度在 4 到 12 个字符', trigger: 'blur' }
        ],
        password: [
          { required: true, message: '请输入密码', trigger: 'blur' },
          { min: 6, max: 20, message: '长度在 6 到 20 个字符', trigger: 'blur' }
        ],
        grade: [
          { required: true, message: '请选择年级', trigger: 'change' }
        ],
        real_class: [
          { required: true, message: '请输入班级', trigger: 'blur' }
        ],
        gender: [
          { required: true, message: '请选择性别', trigger: 'change' }
        ],
        duty: [
          { required: true, message: '请选择角色', trigger: 'change' }
        ]
      },
      editFormRules: {
        username: [
          { required: true, message: '请输入姓名', trigger: 'blur' },
          { min: 2, max: 10, message: '长度在 2 到 10 个字符', trigger: 'blur' }
        ],
        grade: [
          { required: true, message: '请选择年级', trigger: 'change' }
        ],
        real_class: [
          { required: true, message: '请输入班级', trigger: 'blur' }
        ],
        gender: [
          { required: true, message: '请选择性别', trigger: 'change' }
        ]
      },
      
      // 批量导入相关
      importDialogVisible: false,
      uploadFile: null,
      importResult: null,
      operate_width: 210
    };
  },
  computed: {

  },
  async mounted() {
    this.gradeOptions = this.generateGradeOptions();
    await this.getCurrentUser();
    if (this.currentUser.duty === 2){
      this.operate_width = 290;
    } 
    await this.fetchUsers();
  },
  methods: {
    // 生成年级选项
    generateGradeOptions() {
      const currentYear = new Date().getFullYear(); // 获取当前年份
      const startYear = 2022; // 起始年份
      const grades = [];
      
      for (let year = currentYear; year >= startYear; year--) {
        grades.push(year.toString()); // 转换为字符串
      }
      
      return grades;
    },
    // 获取当前用户信息
    async getCurrentUser() {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          this.$message.error('请先登录');
          this.$router.push('/login');
          return;
        }
        
        const response = await this.$axios.get(`/user/getToken?token=${token}`);
        if (response.data) {
          this.currentUser = {
            uid: response.data.uid,
            duty: response.data.duty || 0,
            username: response.data.username || ''
          };
        }
      } catch (error) {
        console.error('获取用户信息失败:', error);
        this.$message.error('获取用户信息失败');
      }
    },
    
    // 获取用户列表
    async fetchUsers() {
      this.loading = true;
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          this.$message.error('请先登录');
          this.$router.push('/login');
          return;
        }
        
        const response = await this.$axios.get('/user/getAllUsers', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        this.users = response.data || [];
        
        // 初始显示
        this.filterUsers();
      } catch (error) {
        console.error('获取用户列表失败:', error);
        if (error.response?.status === 401) {
          this.$message.error('登录已过期，请重新登录');
          localStorage.removeItem('token');
          this.$router.push('/login');
        } else {
          this.$message.error('获取用户列表失败: ' + (error.message || '未知错误'));
        }
      } finally {
        this.loading = false;
      }
    },
    
    // 获取性别显示值
    getGenderDisplay(user) {
      if (user.gender_display) {
        return user.gender_display;
      }
      if (user.gender === 1) return '男';
      if (user.gender === 2) return '女';
      return '未知';
    },
    
    getGenderTagType(gender) {
      if (gender === 1) return 'primary';
      if (gender === 2) return 'danger';
      return 'info';
    },
    
    getRoleName(role) {
      const roles = {
        0: '普通学生',
        1: '老师',
        2: '管理员'
      };
      return roles[role] || '未知';
    },
    
    getRoleTagType(role) {
      const types = {
        0: 'info',
        1: 'success',
        2: 'warning'
      };
      return types[role] || 'info';
    },
    
    canResetPassword(user) {
      if (this.currentUser.duty === 2) {
        return true;
      } else if (this.currentUser.duty === 1) {
        return user.duty === 0;
      }
      return false;
    },
    
    canEditUser(user) {
      if (this.currentUser.duty === 2) {
        return true;
      } else if (this.currentUser.duty === 1) {
        return user.duty === 0;
      } else if (this.currentUser.duty === 0) {
        return this.currentUser.uid === user.uid;
      }
      return false;
    },
    
    canDeleteUser(user) {
      if (this.currentUser.duty === 2) {
        return this.currentUser.uid !== user.uid;
      }
      return false;
    },
    
    handleSearch() {
      this.currentPage = 1;
      this.filterUsers();
    },
    
    resetFilters() {
      this.searchKeyword = '';
      this.filterRole = null;
      this.filterGrade = null;
      this.currentPage = 1;
      this.filterUsers();
    },
    
    filterUsers() {
      let result = this.users;
      
      if (this.currentUser.duty === 1) {
        result = result.filter(user => user.duty === 0);
      }
      
      if (this.searchKeyword) {
        const keyword = this.searchKeyword.toLowerCase();
        result = result.filter(user => 
          (user.username && user.username.toLowerCase().includes(keyword)) ||
          (user.account && user.account.toLowerCase().includes(keyword)) ||
          (user.real_class && user.real_class.toLowerCase().includes(keyword))
        );
      }
      
      if (this.filterRole !== null) {
        result = result.filter(user => user.duty === this.filterRole);
      }
      
      if (this.filterGrade) {
        result = result.filter(user => user.grade === this.filterGrade);
      }
      
      this.totalUsers = result.length;
      this.updatePaginatedUsers(result);
    },
    
    updatePaginatedUsers(users) {
      const start = (this.currentPage - 1) * this.pageSize;
      const end = start + this.pageSize;
      this.filteredUsers = users.slice(start, end);
    },
    
    handleSizeChange(size) {
      this.pageSize = size;
      this.currentPage = 1;
      this.filterUsers();
    },
    
    handleCurrentChange(page) {
      this.currentPage = page;
      this.filterUsers();
    },
    
    // 添加用户
    addUser() {
      this.isAddMode = true;
      this.dialogTitle = this.currentUser.duty === 1 ? '添加学生' : '添加用户';
      
      this.userForm = {
        uid: null,
        username: '',
        account: '',
        password: '',
        grade: '',
        real_class: '',
        gender: 1,
        duty: this.currentUser.duty === 1 ? 0 : 0,
        phone: '',
        email: ''
      };
      
      this.dialogVisible = true;
      this.dialogKey += 1;
      
      this.$nextTick(() => {
        if (this.$refs.userForm) {
          this.$refs.userForm.clearValidate();
        }
      });
    },
    
    // 编辑用户
    editUser(user) {
      this.isAddMode = false;
      this.dialogTitle = '编辑用户';
      
      if (this.currentUser.duty === 1 && user.duty !== 0) {
        this.$message.warning('老师只能编辑学生信息');
        return;
      }
      
      this.userForm = {
        uid: user.uid,
        username: user.username || '',
        account: user.account || '',
        password: '',
        grade: user.grade || '',
        real_class: user.real_class || '',
        gender: user.gender || 1,
        duty: user.duty || 0,
        phone: user.phone || '',
        email: user.email || ''
      };
      
      this.dialogVisible = true;
      this.dialogKey += 1;
      
      this.$nextTick(() => {
        if (this.$refs.userForm) {
          this.$refs.userForm.clearValidate();
        }
      });
    },
    
    // 删除用户
    async deleteUser(user) {
      if (this.currentUser.uid === user.uid) {
        this.$message.warning('不能删除自己的账户');
        return;
      }
      
      try {
        await this.$confirm(`确定要删除用户 "${user.username}" 吗?`, '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        });
        
        const token = localStorage.getItem('token');
        const response = await this.$axios.delete(`/user/deleteUserById?uid=${user.uid}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.status === 200) {
          this.$message.success('用户删除成功');
          this.fetchUsers();
        }
      } catch (error) {
        if (error === 'cancel' || error.message === 'cancel') {
          this.$message.info('已取消删除');
        } else {
          console.error('删除失败:', error);
          if (error.response?.status === 403) {
            this.$message.error('权限不足，只有管理员可以删除用户');
          } else if (error.response?.status === 404) {
            this.$message.error('用户不存在');
          } else {
            this.$message.error('删除失败: ' + (error.response?.data?.error || error.message));
          }
        }
      }
    },
    
    // 重置用户密码
    async resetUserPwd(user) {
      try {
        await this.$confirm(`确定要重置用户 "${user.username}" 的密码吗?`, '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        });
        
        const token = localStorage.getItem('token');
        const response = await this.$axios.post(`/user/resetPassword?uid=${user.uid}`, {}, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.status === 200) {
          this.$message.success('密码重置成功，新密码为：用户名+账号的MD5值');
        }
      } catch (error) {
        if (error === 'cancel' || error.message === 'cancel') {
          this.$message.info('已取消操作');
        } else {
          console.error('重置密码失败:', error);
          if (error.response?.status === 403) {
            this.$message.error('权限不足，老师只能给学生重置密码');
          } else if (error.response?.status === 404) {
            this.$message.error('用户不存在');
          } else {
            this.$message.error('密码重置失败: ' + (error.response?.data?.error || error.message));
          }
        }
      }
    },
    
    // 提交用户表单（包含添加用户功能）
    submitUserForm() {
      this.$refs.userForm.validate(async (valid) => {
        if (!valid) {
          this.$message.warning('请填写完整的表单信息');
          return false;
        }
        
        this.submitting = true;
        
        try {
          const token = localStorage.getItem('token');
          if (!token) {
            this.$message.error('请先登录');
            this.$router.push('/login');
            return;
          }
          
          if (this.isAddMode) {
            // 添加用户
            const userData = {
              username: this.userForm.username,
              account: this.userForm.account,
              password: this.userForm.password,
              grade: this.userForm.grade,
              real_class: this.userForm.real_class,
              gender: this.userForm.gender.toString(),
              duty: this.userForm.duty,
              phone: this.userForm.phone || '',
              email: this.userForm.email || ''
            };
            
            const response = await this.$axios.post('/user/addUserInfo', userData, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });
            
            if (response.status === 201) {
              this.$message.success('用户添加成功');
              this.dialogVisible = false;
              await this.fetchUsers();
            }
          } else {
            // 编辑用户
            const updateData = {
              username: this.userForm.username,
              grade: this.userForm.grade,
              real_class: this.userForm.real_class,
              gender: this.userForm.gender.toString(),
              phone: this.userForm.phone || '',
              email: this.userForm.email || ''
            };
            
            if (this.currentUser.duty === 2) {
              updateData.duty = this.userForm.duty;
            }
            
            const response = await this.$axios.put(
              `/user/updateUserInfo?uid=${this.userForm.uid}`, 
              updateData, 
              {
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json'
                }
              }
            );
            
            if (response.status === 200) {
              this.$message.success('用户信息更新成功');
              this.dialogVisible = false;
              await this.fetchUsers();
            }
          }
        } catch (error) {
          console.error('保存用户失败:', error);
          this.handleUpdateError(error);
        } finally {
          this.submitting = false;
        }
      });
    },
    
    handleUpdateError(error) {
      if (error.response) {
        console.error('响应数据:', error.response.data);
        console.error('状态码:', error.response.status);
        
        if (error.response.status === 422) {
          this.$message.error(`参数验证失败: ${JSON.stringify(error.response.data.detail || error.response.data)}`);
        } else if (error.response.status === 403) {
          this.$message.error('权限不足: ' + (error.response.data?.error || ''));
        } else if (error.response.status === 400) {
          this.$message.error('请求参数错误: ' + (error.response.data?.error || ''));
        } else if (error.response.status === 404) {
          this.$message.error('用户不存在');
        } else {
          this.$message.error('保存失败: ' + (error.response.data?.message || error.message || '未知错误'));
        }
      } else if (error.request) {
        console.error('请求数据:', error.request);
        this.$message.error('网络请求失败，请检查网络连接');
      } else {
        this.$message.error('请求配置错误: ' + error.message);
      }
    },
    
    handleDialogClosed() {
      if (this.$refs.userForm) {
        this.$refs.userForm.resetFields();
      }
    },
    
    // 批量导入相关方法
    importUsers() {
      this.importDialogVisible = true;
      this.uploadFile = null;
      this.importResult = null;
    },
    
    downloadTemplate() {
      // 创建模板数据 (二维数组)
      const templateData = [
        ['姓名', '账号', '年级', '班级', '性别', '身份', '电话', '邮箱'], // 表头
        ['张三', '220808000', '2022', '物理学(公费师范)2201', '男', '学生', '13800138000', 'zhangsan@example.com'],
        ['李四', '230801001', '2023', '物理学2301', '女', '学生', '13800138001', 'lisi@example.com'],
        ['王老师', 'wangteacher', '', '', '男', '老师', '13800138002', 'wang@example.com']
      ];

      // 1. 创建一个新的工作簿
      const wb = XLSX.utils.book_new();

      // 2. 将二维数组转换为工作表 (Sheet) 对象
      //    从 templateData 的第一行创建列标题
      const ws = XLSX.utils.aoa_to_sheet(templateData);

      // 3. 将工作表添加到工作簿，并命名为 '用户模板'
      XLSX.utils.book_append_sheet(wb, ws, '用户模板');

      // 4. 将工作簿写入二进制数据
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });

      // 5. 创建Blob对象 (MIME类型应为Excel)
      const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

      // 6. 创建下载链接并触发下载
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      // 修改下载的文件名
      link.setAttribute('download', '用户导入模板.xlsx');
      document.body.appendChild(link);
      link.click();

      // 7. 清理
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      this.$message.success('模板下载成功');
    },
    
    handleFileChange(file, fileList) {
      this.uploadFile = file.raw;
    },
    
    beforeUpload(file) {
      const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
                     file.type === 'application/vnd.ms-excel';
      const isLt5M = file.size / 1024 / 1024 < 5;
      
      if (!isExcel) {
        this.$message.error('只能上传Excel文件!');
        return false;
      }
      if (!isLt5M) {
        this.$message.error('文件大小不能超过5MB!');
        return false;
      }
      return true;
    },
    
    async handleImport() {
      if (!this.uploadFile) {
        this.$message.warning('请先选择文件');
        return;
      }
      
      this.importing = true;
      
      try {
        const token = localStorage.getItem('token');
        const formData = new FormData();
        formData.append('file', this.uploadFile);
        
        // 调用后端导入接口
        const response = await this.$axios.post('/user/importUsers', formData, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });
        
        if (response.status === 200) {
          const data = response.data || {};
          this.importResult = {
            success_count: data.success_count || 0,
            failed_count: data.failed_count || 0,
            failed_items: data.failed_items || [],
            has_more: (data.failed_count || 0) > (data.failed_items || []).length
          };

          if (this.importResult.failed_count > 0) {
            this.$message.warning(
              `导入完成：成功 ${this.importResult.success_count} 个，失败 ${this.importResult.failed_count} 个`
            );
          } else {
            this.$message.success(`成功导入 ${this.importResult.success_count} 个用户`);
            this.importDialogVisible = false;
          }

          await this.fetchUsers();
        }
      } catch (error) {
        console.error('导入失败:', error);
        if (error.response?.status === 400) {
          this.$message.error('导入失败: ' + (error.response.data?.error || ''));
        } else if (error.response?.status === 403) {
          this.$message.error('权限不足: ' + (error.response.data?.error || ''));
        } else {
          this.$message.error('导入失败: ' + (error.message || '未知错误'));
        }
      } finally {
        this.importing = false;
        this.uploadFile = null;
      }
    }
  },
};
</script>

<style scoped>
.user-list-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-title {
  color: #304156;
  font-size: 24px;
  font-weight: bold;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.filter-section {
  margin-bottom: 20px;
}

.filter-content {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.user-list-section {
  margin-bottom: 30px;
}

.user-info-cell {
  display: flex;
  align-items: center;
}

.user-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  overflow: hidden;
  margin-right: 15px;
  background-color: #f5f7fa;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-placeholder {
  font-size: 24px;
  color: #c0c4cc;
}

.user-details {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.username {
  font-weight: bold;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.account {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

/* 批量导入样式 */
.import-guide {
  padding: 10px 0;
}

.import-guide h4 {
  margin-bottom: 10px;
  color: #303133;
}

.import-guide p {
  margin: 5px 0;
  color: #606266;
  font-size: 14px;
}

.template-download {
  margin: 15px 0;
  padding: 10px 0;
  border-bottom: 1px solid #ebeef5;
}

.upload-info {
  margin-top: 15px;
  padding: 10px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.upload-info p {
  margin: 5px 0;
  font-size: 13px;
  color: #909399;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .filter-content {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-content .el-input,
  .filter-content .el-select,
  .filter-content .el-button {
    width: 100%;
    margin-right: 0;
    margin-bottom: 10px;
  }
  
  .header-actions {
    flex-direction: column;
    width: 100%;
  }
  
  .header-actions .el-button {
    width: 100%;
    margin-bottom: 10px;
  }
}
</style>