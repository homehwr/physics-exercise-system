<template>
  <div class="random-question-container">
    <!-- 头部操作区域 -->
    <div class="header-container">
      <div class="header-left">
        <h2 class="page-title">随机参数题目管理</h2>
        <p class="page-description">管理已创建的随机参数填空题模板，支持查看、搜索、删除等操作</p>
      </div>
      
      <div class="header-right">
        <el-button 
          type="primary" 
          icon="el-icon-circle-plus-outline" 
          @click="handleCreate"
          class="create-btn"
        >
          新建模板
        </el-button>
        
        <el-button 
          type="success" 
          icon="el-icon-refresh" 
          @click="fetchTemplates"
          :loading="loading"
        >
          刷新
        </el-button>
      </div>
    </div>
    
    <!-- 搜索和筛选区域 -->
    <div class="search-container">
      <el-card shadow="never" class="search-card">
        <div class="search-form">
          <el-row :gutter="20">
            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <div class="search-item">
                <label class="search-label">关键词搜索</label>
                <el-input
                  v-model="searchForm.keyword"
                  placeholder="请输入标题、内容或备注"
                  clearable
                  @clear="handleSearch"
                  @keyup.enter.native="handleSearch"
                  prefix-icon="el-icon-search"
                />
              </div>
            </el-col>
            
            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <div class="search-item">
                <label class="search-label">难度筛选</label>
                <el-select
                  v-model="searchForm.difficulty"
                  placeholder="全部难度"
                  clearable
                  @change="handleSearch"
                  style="width: 100%"
                >
                  <el-option
                    v-for="item in difficultyOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </div>
            </el-col>
            
            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <div class="search-item">
                <label class="search-label">创建者</label>
                <el-input :disabled="$store.state.User.duty != 2"
                  v-model="searchForm.createdBy"
                  placeholder="请输入用户姓名"
                  clearable
                  @clear="handleSearch"
                  @keyup.enter.native="handleSearch"
                />
              </div>
            </el-col>
            
            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <div class="search-item">
                <label class="search-label">&nbsp;</label>
                <div class="search-buttons">
                  <el-button type="primary" @click="handleSearch" :loading="loading">
                    搜索
                  </el-button>
                  <el-button @click="handleReset">
                    重置
                  </el-button>
                </div>
              </div>
            </el-col>
          </el-row>
        </div>
      </el-card>
    </div>
    
    <!-- 统计信息 -->
    <div class="statistics-container" v-if="statistics.total_count > 0">
      <el-row :gutter="20">
        <el-col :xs="12" :sm="4" v-for="(item, index) in statCards" :key="index">
          <el-card shadow="hover" class="stat-card" :class="`stat-card-${index}`">
            <div class="stat-content">
              <div class="stat-icon">
                <i :class="item.icon" :style="{color: item.color}"></i>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ item.value }}</div>
                <div class="stat-label">{{ item.label }}</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
    
    <!-- 数据表格区域 -->
    <div class="table-container">
      <el-card shadow="never" class="table-card">
        <div class="table-header">
          <div class="table-title">
            模板列表
            <el-tag v-if="pagination.total > 0" type="info" size="small">
              共 {{ pagination.total }} 条记录
            </el-tag>
          </div>
          
          <div class="table-actions">
            <el-button
              size="small"
              icon="el-icon-download"
              @click="exportData"
              :disabled="tableData.length === 0"
            >
              导出
            </el-button>
          </div>
        </div>
        
        <el-table
          v-loading="loading"
          :data="tableData"
          :header-cell-style="{background: '#f5f7fa', color: '#606266'}"
          stripe
          style="width: 100%"
          class="question-table"
        >
          <el-table-column
            prop="id"
            label="ID"
            width="80"
            align="center"
            sortable
          >
            <template slot-scope="scope">
              <span class="id-column">{{ scope.row.id }}</span>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="title"
            label="标题"
            min-width="180"
          >
            <template slot-scope="scope">
              <div class="title-cell">
                <div class="title-text" :title="scope.row.title">
                  {{ scope.row.title || '未命名模板' }}
                </div>
                <div class="content-preview" v-if="scope.row.template_content">
                  {{ getContentPreview(scope.row.template_content) }}
                </div>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="difficulty"
            label="难度"
            width="100"
            align="center"
          >
            <template slot-scope="scope">
              <el-tag
                :type="getDifficultyTagType(scope.row.difficulty)"
                size="small"
                effect="dark"
              >
                {{ scope.row.difficulty_display }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column
            label="参数/填空"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <div class="count-info">
                <span class="count-item">
                  <i class="el-icon-s-operation"></i>
                  {{ scope.row.parameter_count }}
                </span>
                <span class="count-divider">/</span>
                <span class="count-item">
                  <i class="el-icon-edit-outline"></i>
                  {{ scope.row.blank_count }}
                </span>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="knowledge_names"
            label="知识点"
            min-width="150"
          >
            <template slot-scope="scope">
              <div v-if="scope.row.knowledge_names">
                <el-tag
                  v-for="(name, index) in scope.row.knowledge_names.split(',')"
                  :key="index"
                  size="mini"
                  type="info"
                  class="knowledge-tag"
                >
                  {{ name }}
                </el-tag>
              </div>
              <span v-else class="empty-text">未设置</span>
            </template>
          </el-table-column>
          
          <el-table-column
            label="创建者"
            width="120"
            align="center"
          >
            <template slot-scope="scope">
              <div v-if="scope.row.created_by_username" class="creator-info">
                <el-avatar
                  :size="24"
                  :src="getAvatarUrl(scope.row)"
                  class="creator-avatar"
                >
                  {{ scope.row.created_by_username.charAt(0) }}
                </el-avatar>
                <span class="creator-name">{{ scope.row.created_by_username }}</span>
              </div>
              <span v-else class="empty-text">未知</span>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="created_at"
            label="创建时间"
            width="160"
            align="center"
            sortable
          >
            <template slot-scope="scope">
              <div class="time-cell">
                <div>{{ formatDate(scope.row.created_at, 'date') }}</div>
                <div class="time-sub">{{ formatDate(scope.row.created_at, 'time') }}</div>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column
            prop="usage_count"
            label="使用次数"
            width="100"
            align="center"
            sortable
          >
            <template slot-scope="scope">
              <el-tag
                :type="scope.row.usage_count > 0 ? 'success' : 'info'"
                size="small"
              >
                {{ scope.row.usage_count }}
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column
            label="操作"
            width="220"
            align="center"
            fixed="right"
          >
            <template slot-scope="scope">
              <div class="action-buttons">
                <el-button
                  type="text"
                  size="small"
                  icon="el-icon-view"
                  @click="handleView(scope.row)"
                >
                  查看
                </el-button>
                
                <el-button
                  type="text"
                  size="small"
                  style="color: #E6A23C;"
                  icon="el-icon-edit"
                  @click="handleEdit(scope.row)"
                >
                  编辑
                </el-button>
                
                <el-popconfirm
                  title="确定要删除这个模板吗？此操作不可恢复。"
                  @confirm="handleDelete(scope.row.id)"
                  confirm-button-text="确定"
                  cancel-button-text="取消"
                >
                  <el-button
                    slot="reference"
                    type="text"
                    size="small"
                    icon="el-icon-delete"
                    style="color: #f56c6c;"
                    :disabled="scope.row.created_by !== $store.state.User.uid"
                  >
                    删除
                  </el-button>
                </el-popconfirm>
              </div>
            </template>
          </el-table-column>
        </el-table>
        
        <!-- 分页组件 -->
        <div class="pagination-container" v-if="pagination.total > 0">
          <el-pagination
            background
            layout="total, sizes, prev, pager, next, jumper"
            :current-page="pagination.page"
            :page-sizes="[10, 20, 50, 100]"
            :page-size="pagination.pageSize"
            :total="pagination.total"
            @size-change="handleSizeChange"
            @current-change="handlePageChange"
          />
        </div>
      </el-card>
    </div>
    
    <!-- 查看模板详情对话框 -->
    <el-dialog
      title="模板详情"
      :visible.sync="detailDialogVisible"
      width="800px"
      :close-on-click-modal="false"
      class="detail-dialog"
    >
      <div v-loading="detailLoading" v-if="currentTemplate">
        <!-- 基本信息 -->
        <div class="detail-section">
          <h3 class="detail-section-title">
            <i class="el-icon-document"></i>
            基本信息
          </h3>
          <el-row :gutter="20" class="detail-row">
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">模板ID：</label>
                <span class="detail-value">{{ currentTemplate.id }}</span>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">标题：</label>
                <span class="detail-value">{{ currentTemplate.title || '未命名' }}</span>
              </div>
            </el-col>
          </el-row>
          
          <el-row :gutter="20" class="detail-row">
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">难度：</label>
                <span class="detail-value">
                  <el-tag :type="getDifficultyTagType(currentTemplate.difficulty)" size="small">
                    {{ currentTemplate.difficulty_display }}
                  </el-tag>
                </span>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">使用次数：</label>
                <span class="detail-value">{{ currentTemplate.usage_count }}</span>
              </div>
            </el-col>
          </el-row>
          
          <el-row :gutter="20" class="detail-row">
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">创建者：</label>
                <span class="detail-value">{{ currentTemplate.created_by_username || '未知' }}</span>
              </div>
            </el-col>
            <el-col :span="12">
              <div class="detail-item">
                <label class="detail-label">创建时间：</label>
                <span class="detail-value">{{ formatDate(currentTemplate.created_at) }}</span>
              </div>
            </el-col>
          </el-row>
          
          <div class="detail-item" v-if="currentTemplate.knowledge_names">
            <label class="detail-label">知识点：</label>
            <div class="detail-value">
              <el-tag
                v-for="(name, index) in currentTemplate.knowledge_names.split(',')"
                :key="index"
                size="small"
                type="info"
                style="margin-right: 5px; margin-bottom: 5px;"
              >
                {{ name }}
              </el-tag>
            </div>
          </div>
          
          <div class="detail-item" v-if="currentTemplate.remark">
            <label class="detail-label">备注：</label>
            <span class="detail-value">{{ currentTemplate.remark }}</span>
          </div>
        </div>
        
        <!-- 题目内容 -->
        <div class="detail-section">
          <h3 class="detail-section-title">
            <i class="el-icon-edit-outline"></i>
            题目内容
          </h3>
          <div class="template-content" v-html="currentTemplate.template_content"></div>
          <div class="content-summary">
            <el-tag size="small" type="info">包含 {{ currentTemplate.blank_count }} 个填空</el-tag>
          </div>
        </div>
        
        <!-- 参数规则 -->
        <div class="detail-section">
          <h3 class="detail-section-title">
            <i class="el-icon-s-operation"></i>
            参数规则 ({{ currentTemplate.parameter_rules.length }} 个参数)
          </h3>
          <el-table
            :data="currentTemplate.parameter_rules"
            border
            size="small"
            style="width: 100%"
          >
            <el-table-column prop="name" label="参数名" width="120" align="center" />
            <el-table-column label="取值范围" align="center">
              <template slot-scope="scope">
                {{ scope.row.min }} ~ {{ scope.row.max }}
              </template>
            </el-table-column>
            <el-table-column prop="step" label="步长" width="100" align="center" />
          </el-table>
        </div>
        
        <!-- 答案公式 -->
        <div class="detail-section">
          <h3 class="detail-section-title">
            <i class="el-icon-edit"></i>
            答案公式 ({{ currentTemplate.correct_answer_formula.length }} 个公式)
          </h3>
          <div class="formula-list">
            <div
              v-for="(formula, index) in currentTemplate.correct_answer_formula"
              :key="index"
              class="formula-item"
            >
              <div class="formula-index">填空 {{ index + 1 }}：</div>
              <div class="formula-content">
                <code>{{ formula }}</code>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div v-else class="empty-detail">
        <el-empty description="模板信息加载失败"></el-empty>
      </div>
      
      <span slot="footer" class="dialog-footer">
        <el-button @click="detailDialogVisible = false">关闭</el-button>
        <el-button
          type="primary"
          @click="handleEdit(currentTemplate)"
          v-if="currentTemplate"
        >
          编辑模板
        </el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>

export default {
  name: 'RandomQuestionList',
  
  data() {
    return {
      // 加载状态
      loading: false,
      detailLoading: false,
      
      // 表格数据
      tableData: [],
      
      // 分页信息
      pagination: {
        page: 1,
        pageSize: 20,
        total: 0
      },
      
      // 搜索表单
      searchForm: {
        keyword: '',
        difficulty: null,
        createdBy: null
      },
      
      // 难度选项
      difficultyOptions: [
        { value: 1, label: '简单' },
        { value: 2, label: '较易' },
        { value: 3, label: '中等' },
        { value: 4, label: '较难' },
        { value: 5, label: '困难' }
      ],
      
      // 统计信息
      statistics: {
        total_count: 0,
        difficulty_counts: {},
        creator_counts: {}
      },
      
      // 详情对话框
      detailDialogVisible: false,
      currentTemplate: null
    };
  },
  
  computed: {
    // 统计卡片数据
    statCards() {
      return [
        {
          label: '模板总数',
          value: this.statistics.total_count,
          icon: 'el-icon-document-copy',
          color: '#409EFF'  // 保持蓝色不变
        },
        {
          label: '简单',
          value: this.statistics.difficulty_counts['简单'] || 0,
          icon: 'el-icon-sunny',
          color: '#52C41A'  // 亮绿色
        },
        {
          label: '较易',
          value: this.statistics.difficulty_counts['较易'] || 0,
          icon: 'el-icon-partly-cloudy',
          color: '#73D13D'  // 浅绿色
        },
        {
          label: '中等',
          value: this.statistics.difficulty_counts['中等'] || 0,
          icon: 'el-icon-cloudy',
          color: '#FAAD14'  // 黄色
        },
        {
          label: '较难',
          value: this.statistics.difficulty_counts['较难'] || 0,
          icon: 'el-icon-light-rain',
          color: '#FF7A45'  // 橙红色
        },
        {
          label: '困难',
          value: this.statistics.difficulty_counts['困难'] || 0,
          icon: 'el-icon-lightning',
          color: '#F5222D'  // 红色
        }
      ];
    }
  },
  
  mounted() {
    this.fetchTemplates();
    this.fetchStatistics();
  },
  
  methods: {
    // 获取用户ID
    getUserId() {
      if (this.$store && this.$store.state.user && this.$store.state.user.uid) {
        return this.$store.state.user.uid;
      }
      
      if (localStorage.getItem('user_id')) {
        return localStorage.getItem('user_id');
      }
      
      if (sessionStorage.getItem('user_id')) {
        return sessionStorage.getItem('user_id');
      }
      
      return null;
    },
    
    // 获取模板列表
    async fetchTemplates() {
      this.loading = true;
      
      try {
        const userId = this.getUserId();
        const params = {
          page: this.pagination.page,
          page_size: this.pagination.pageSize,
          keyword: this.searchForm.keyword || undefined,
          difficulty: this.searchForm.difficulty || undefined,
          created_by_username: this.searchForm.createdBy || undefined
        };
        
        // 过滤掉undefined参数
        Object.keys(params).forEach(key => {
          if (params[key] === undefined) {
            delete params[key];
          }
        });
        
        const response = await this.$axios.get('/blank-random/list', {
          headers: {
            'X-User-ID': userId
          },
          params
        });
        
        this.tableData = response.data || [];
        this.pagination.total = response.headers['x-total-count'] || this.tableData.length;
        
      } catch (error) {
        console.error('获取模板列表失败:', error);
        this.$message.error('获取模板列表失败，请检查网络连接');
        this.tableData = [];
        this.pagination.total = 0;
      } finally {
        this.loading = false;
      }
    },
    
    // 获取统计信息
    async fetchStatistics() {
      try {
        const userId = this.getUserId();
        const response = await this.$axios.get('/blank-random/count', {
          headers: {
            'X-User-ID': userId
          }
        });
        
        this.statistics = response.data || {};
      } catch (error) {
        console.error('获取统计信息失败:', error);
      }
    },
    
    // 搜索处理
    handleSearch() {
      this.pagination.page = 1;
      this.fetchTemplates();
    },
    
    // 重置搜索
    handleReset() {
      this.searchForm = {
        keyword: '',
        difficulty: null,
        createdBy: null
      };
      this.pagination.page = 1;
      this.fetchTemplates();
    },
    
    // 分页大小变化
    handleSizeChange(size) {
      this.pagination.pageSize = size;
      this.fetchTemplates();
    },
    
    // 页码变化
    handlePageChange(page) {
      this.pagination.page = page;
      this.fetchTemplates();
    },
    
    // 查看详情
    async handleView(row) {
      this.detailDialogVisible = true;
      this.detailLoading = true;
      this.currentTemplate = null;
      
      try {
        const userId = this.getUserId();
        const response = await this.$axios.get(`/blank-random/detail/${row.id}`, {
          headers: {
            'X-User-ID': userId
          }
        });
        
        this.currentTemplate = response.data;
      } catch (error) {
        console.error('获取模板详情失败:', error);
        this.$message.error('获取模板详情失败');
      } finally {
        this.detailLoading = false;
      }
    },
    
    // 编辑模板
    handleEdit(row) {
      this.$router.push({
        path: '/manage/edit-blank-random',
        query: { id: row.id }
      });
    },
    
    // 新建模板
    handleCreate() {
      this.$router.push('/random-blank/create');
    },
    
    // 删除模板
    async handleDelete(id) {
      try {
        const userId = this.getUserId();
        
        await this.$axios.delete(`/blank-random/delete/${id}`, {
          headers: {
            'X-User-ID': userId
          }
        });
        
        this.$message.success('删除成功');
        this.fetchTemplates();
        this.fetchStatistics();
      } catch (error) {
        console.error('删除失败:', error);
        
        if (error.response) {
          const errorData = error.response.data;
          this.$message.error(`删除失败: ${errorData.detail || '未知错误'}`);
        } else {
          this.$message.error('删除失败，请检查网络连接');
        }
      }
    },
    
    // 导出数据
    exportData() {
      const dataStr = JSON.stringify(this.tableData, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `随机参数题目模板_${this.formatDate(new Date(), 'filename')}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      
      this.$message.success('数据导出成功');
    },
    
    // 获取内容预览
    getContentPreview(content) {
      if (!content) return '';
      
      // 去除HTML标签
      const text = content.replace(/<[^>]+>/g, '');
      
      // 截取前50个字符
      if (text.length > 50) {
        return text.substring(0, 50) + '...';
      }
      
      return text;
    },
    
    // 获取难度标签类型
    getDifficultyTagType(difficulty) {
      const typeMap = {
        1: 'success', // 简单
        2: 'info',    // 较易
        3: '',        // 中等
        4: 'warning', // 较难
        5: 'danger'   // 困难
      };
      
      return typeMap[difficulty] || '';
    },
    
    // 格式化日期
    formatDate(date, format = 'full') {
      if (!date) return '';
      
      const d = new Date(date);
      
      // 检查日期是否有效
      if (isNaN(d.getTime())) {
        return '无效日期';
      }
      
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      const seconds = String(d.getSeconds()).padStart(2, '0');
      
      switch (format) {
        case 'date':
          return `${year}-${month}-${day}`;
        case 'time':
          return `${hours}:${minutes}:${seconds}`;
        case 'filename':
          return `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
        case 'full':
        default:
          return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      }
    },
    
    // 获取头像URL
    getAvatarUrl(user) {
      if (user.created_by_head_img){
        return user.created_by_head_img
      }
      // 使用DiceBear头像服务
      return `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.created_by || 'user'}`;
    }
  }
};
</script>

<style lang="scss" scoped>
.random-question-container {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 60px);
  
  .header-container {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 20px;
    
    .header-left {
      .page-title {
        margin: 0 0 8px 0;
        color: #303133;
        font-size: 24px;
        font-weight: 600;
      }
      
      .page-description {
        margin: 0;
        color: #909399;
        font-size: 14px;
      }
    }
    
    .header-right {
      display: flex;
      gap: 10px;
      
      .create-btn {
        background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
        border: none;
        box-shadow: 0 2px 6px rgba(64, 158, 255, 0.3);
        
        &:hover {
          background: linear-gradient(135deg, #66b1ff 0%, #409EFF 100%);
          box-shadow: 0 4px 12px rgba(64, 158, 255, 0.4);
        }
      }
    }
  }
  
  .search-container {
    margin-bottom: 20px;
    
    .search-card {
      border-radius: 8px;
      border: 1px solid #e4e7ed;
      
      .search-form {
        .search-item {
          .search-label {
            display: block;
            margin-bottom: 8px;
            color: #606266;
            font-size: 14px;
            font-weight: 500;
          }
          
          .search-buttons {
            display: flex;
            gap: 10px;
            margin-top: 28px;
          }
        }
      }
    }
  }
  
  .statistics-container {
    margin-bottom: 20px;
    
    .stat-card {
      border-radius: 8px;
      transition: all 0.3s ease;
      
      &:hover {
        transform: translateY(-4px);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.1);
      }
      
      .stat-content {
        display: flex;
        align-items: center;
        
        .stat-icon {
          width: 50px;
          height: 50px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 15px;
          
          i {
            font-size: 24px;
          }
        }
        
        .stat-info {
          flex: 1;
          
          .stat-value {
            font-size: 24px;
            font-weight: bold;
            color: #303133;
            margin-bottom: 4px;
          }
          
          .stat-label {
            font-size: 14px;
            color: #909399;
          }
        }
      }
      
      &.stat-card-0 .stat-icon {
        background: rgba(64, 158, 255, 0.1);
      }
      
      &.stat-card-1 .stat-icon {
        background: rgba(103, 194, 58, 0.1);
      }
      
      &.stat-card-2 .stat-icon {
        background: rgba(230, 162, 60, 0.1);
      }
      
      &.stat-card-3 .stat-icon {
        background: rgba(245, 108, 108, 0.1);
      }
    }
  }
  
  .table-container {
    .table-card {
      border-radius: 8px;
      border: 1px solid #e4e7ed;
      
      .table-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
        
        .table-title {
          font-size: 18px;
          font-weight: 600;
          color: #303133;
          display: flex;
          align-items: center;
          gap: 10px;
        }
      }
      
      .question-table {
        .id-column {
          font-family: 'Courier New', monospace;
          color: #909399;
          font-weight: bold;
        }
        
        .title-cell {
          .title-text {
            font-weight: 500;
            color: #303133;
            margin-bottom: 4px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          
          .content-preview {
            font-size: 12px;
            color: #909399;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
        }
        
        .count-info {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          
          .count-item {
            display: flex;
            align-items: center;
            gap: 2px;
            color: #606266;
            font-size: 13px;
            
            i {
              font-size: 12px;
            }
          }
          
          .count-divider {
            color: #c0c4cc;
            margin: 0 2px;
          }
        }
        
        .knowledge-tag {
          margin-right: 5px;
          margin-bottom: 5px;
        }
        
        .empty-text {
          color: #c0c4cc;
          font-style: italic;
        }
        
        .creator-info {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          
          .creator-avatar {
            background: linear-gradient(135deg, #409EFF 0%, #66b1ff 100%);
            color: white;
            font-weight: bold;
          }
          
          .creator-name {
            font-size: 13px;
            color: #606266;
          }
        }
        
        .time-cell {
          .time-sub {
            font-size: 12px;
            color: #909399;
            margin-top: 2px;
          }
        }
        
        .action-buttons {
          display: flex;
          justify-content: center;
          gap: 8px;
        }
      }
      
      .pagination-container {
        margin-top: 20px;
        display: flex;
        justify-content: center;
      }
    }
  }
  
  .detail-dialog {
    .detail-section {
      margin-bottom: 24px;
      padding-bottom: 20px;
      border-bottom: 1px solid #e4e7ed;
      
      &:last-child {
        border-bottom: none;
        margin-bottom: 0;
        padding-bottom: 0;
      }
      
      .detail-section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0 0 16px 0;
        color: #303133;
        font-size: 16px;
        font-weight: 600;
        
        i {
          color: #409EFF;
        }
      }
      
      .detail-row {
        margin-bottom: 12px;
        
        &:last-child {
          margin-bottom: 0;
        }
      }
      
      .detail-item {
        margin-bottom: 12px;
        display: flex;
        
        &:last-child {
          margin-bottom: 0;
        }
        
        .detail-label {
          min-width: 80px;
          color: #606266;
          font-weight: 500;
        }
        
        .detail-value {
          color: #303133;
          flex: 1;
        }
      }
      
      .template-content {
        background: #f5f7fa;
        padding: 16px;
        border-radius: 6px;
        border: 1px solid #e4e7ed;
        margin-bottom: 12px;
        line-height: 1.6;
        color: #303133;
        
        ::v-deep span {
          color: #303133 !important;
        }
      }
      
      .content-summary {
        display: flex;
        justify-content: flex-end;
      }
      
      .formula-list {
        .formula-item {
          display: flex;
          margin-bottom: 12px;
          padding: 12px;
          background: #f5f7fa;
          border-radius: 6px;
          border: 1px solid #e4e7ed;
          
          &:last-child {
            margin-bottom: 0;
          }
          
          .formula-index {
            min-width: 80px;
            color: #409EFF;
            font-weight: 500;
          }
          
          .formula-content {
            flex: 1;
            font-family: 'Courier New', monospace;
            
            code {
              background: #ffffff;
              padding: 4px 8px;
              border-radius: 4px;
              border: 1px solid #dcdfe6;
              color: #e6a23c;
              font-size: 14px;
            }
          }
        }
      }
    }
    
    .empty-detail {
      padding: 40px 0;
    }
  }
}

// 响应式设计
@media (max-width: 768px) {
  .random-question-container {
    padding: 10px;
    
    .header-container {
      flex-direction: column;
      gap: 15px;
      
      .header-left {
        .page-title {
          font-size: 20px;
        }
      }
      
      .header-right {
        width: 100%;
        justify-content: flex-start;
      }
    }
    
    .search-container {
      .search-form {
        .search-item {
          .search-buttons {
            margin-top: 0;
          }
        }
      }
    }
    
    .statistics-container {
      .stat-card {
        .stat-content {
          .stat-icon {
            width: 40px;
            height: 40px;
            margin-right: 10px;
            
            i {
              font-size: 20px;
            }
          }
          
          .stat-info {
            .stat-value {
              font-size: 20px;
            }
          }
        }
      }
    }
    
    .question-table {
      ::v-deep .el-table__header-wrapper,
      ::v-deep .el-table__body-wrapper {
        overflow-x: auto;
      }
      
      ::v-deep .el-table__body-wrapper {
        min-height: 300px;
      }
    }
  }
}
</style>